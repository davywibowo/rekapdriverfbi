"use server";
import { fail, pgMessage, requireAction } from "@/lib/auth";
import { buSchema, driverSchema, zodFieldErrors } from "@/lib/validation";
import type { ActionResult, RowStatus } from "@/lib/types";

export async function saveDriver(id: string | null, input: unknown): Promise<ActionResult> {
  const s = await requireAction((p) => p.canManage);
  if ("error" in s) return fail(s.error);
  const parsed = driverSchema.safeParse(input);
  if (!parsed.success) return fail("Periksa kembali isian Anda.", zodFieldErrors(parsed.error));
  const q = id
    ? s.supabase.from("drivers").update(parsed.data).eq("id", id)
    : s.supabase.from("drivers").insert(parsed.data);
  const { error } = await q;
  if (error) return fail(pgMessage(error), error.code === "23505" ? { driver_code: "Kode sudah digunakan" } : undefined);
  return { ok: true, message: id ? "Driver diperbarui" : "Driver ditambahkan" };
}

export async function saveBusinessUnit(id: string | null, input: unknown): Promise<ActionResult> {
  const s = await requireAction((p) => p.canManage);
  if ("error" in s) return fail(s.error);
  const parsed = buSchema.safeParse(input);
  if (!parsed.success) return fail("Periksa kembali isian Anda.", zodFieldErrors(parsed.error));
  const q = id
    ? s.supabase.from("business_units").update(parsed.data).eq("id", id)
    : s.supabase.from("business_units").insert(parsed.data);
  const { error } = await q;
  if (error) return fail(pgMessage(error), error.code === "23505" ? { code: "Kode sudah digunakan" } : undefined);
  return { ok: true, message: id ? "Business Unit diperbarui" : "Business Unit ditambahkan" };
}

export async function setMasterStatus(kind: "driver" | "bu", id: string, status: RowStatus): Promise<ActionResult> {
  const s = await requireAction((p) => p.canManage);
  if ("error" in s) return fail(s.error);
  if (!["active", "inactive"].includes(status)) return fail("Status tidak valid.");
  const { error } = await s.supabase.from(kind === "driver" ? "drivers" : "business_units").update({ status }).eq("id", id);
  if (error) return fail(pgMessage(error));
  return { ok: true, message: status === "active" ? "Diaktifkan" : "Dinonaktifkan" };
}
