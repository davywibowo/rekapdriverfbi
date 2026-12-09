"use server";
import { fail, pgMessage, requireAction } from "@/lib/auth";
import { transactionSchema, zodFieldErrors } from "@/lib/validation";
import { countTransactions } from "@/lib/queries";
import type { ActionResult } from "@/lib/types";
import type { Filters } from "@/lib/period";

export async function saveTransaction(id: string | null, input: unknown): Promise<ActionResult<{ id: string }>> {
  const s = await requireAction((p) => p.canManage);
  if ("error" in s) return fail(s.error);
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return fail("Periksa kembali isian Anda.", zodFieldErrors(parsed.error));

  // km_difference, snapshot nama, dan kolom audit diisi trigger database - tidak dikirim dari sini.
  const payload = parsed.data;
  if (id) {
    const { data, error } = await s.supabase.from("vehicle_transactions").update(payload).eq("id", id).select("id").single();
    if (error) return fail(pgMessage(error));
    return { ok: true, data: { id: data.id }, message: "Transaksi diperbarui" };
  }
  const { data, error } = await s.supabase.from("vehicle_transactions").insert(payload).select("id").single();
  if (error) return fail(pgMessage(error));
  return { ok: true, data: { id: data.id }, message: "Transaksi disimpan" };
}

const UUID = /^[0-9a-f-]{36}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface DeleteCriteria {
  ids?: string[];
  driver?: string;
  bu?: string;
  from?: string | null;
  to?: string | null;
  all?: boolean;
}

function cleanCriteria(c: DeleteCriteria) {
  const ids = c.ids?.filter((i) => UUID.test(i));
  return {
    ids: ids && ids.length ? ids : null,
    driver: c.driver && UUID.test(c.driver) ? c.driver : null,
    bu: c.bu && UUID.test(c.bu) ? c.bu : null,
    from: c.from && DATE.test(c.from) ? c.from : null,
    to: c.to && DATE.test(c.to) ? c.to : null,
    all: !!c.all,
  };
}

/** Jumlah baris yang akan terhapus untuk kriteria tertentu (ditampilkan sebelum konfirmasi). */
export async function countForDelete(c: DeleteCriteria): Promise<ActionResult<{ count: number }>> {
  const s = await requireAction((p) => p.canDelete);
  if ("error" in s) return fail(s.error);
  const k = cleanCriteria(c);
  try {
    if (k.ids) return { ok: true, data: { count: k.ids.length } };
    const count = await countTransactions(s.supabase, { from: k.from, to: k.to, driver: k.driver ?? "", bu: k.bu ?? "", q: "" });
    return { ok: true, data: { count } };
  } catch (e) {
    return fail((e as Error).message);
  }
}

export async function deleteTransactions(c: DeleteCriteria): Promise<ActionResult<{ count: number }>> {
  const s = await requireAction((p) => p.canDelete);
  if ("error" in s) return fail(s.error);
  const k = cleanCriteria(c);
  if (!k.all && !k.ids && !k.driver && !k.bu && !k.from && !k.to) return fail("Tentukan minimal satu kriteria penghapusan.");

  const { data, error } = await s.supabase.rpc("bulk_delete_transactions", {
    p_ids: k.ids, p_driver_id: k.driver, p_bu_id: k.bu, p_date_from: k.from, p_date_to: k.to, p_delete_all: k.all,
  });
  if (error) return fail(pgMessage(error));
  return { ok: true, data: { count: Number(data ?? 0) }, message: `${Number(data ?? 0)} transaksi dihapus permanen` };
}

export type { Filters };
