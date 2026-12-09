import type { SupabaseClient } from "@supabase/supabase-js";
import type { Filters } from "./period";
import type { Summary, Transaction } from "./types";

export const PAGE_SIZE = 20;
export const EXPORT_BATCH = 1000;
export const EXPORT_MAX = 50000;

export const SORTABLE: Record<string, string> = {
  tanggal: "transaction_date",
  pt: "business_unit_name_snapshot",
  pemesan: "requester",
  driver: "driver_name_snapshot",
  nopol: "plate_number",
  km: "km_difference",
  biaya: "total_cost",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyFilters(query: any, f: Filters) {
  if (f.from) query = query.gte("transaction_date", f.from);
  if (f.to) query = query.lte("transaction_date", f.to);
  if (f.driver) query = query.eq("driver_id", f.driver);
  if (f.bu) query = query.eq("business_unit_id", f.bu);
  if (f.q) {
    const t = `*${f.q}*`;
    query = query.or(
      [
        `driver_name_snapshot.ilike.${t}`,
        `requester.ilike.${t}`,
        `business_unit_name_snapshot.ilike.${t}`,
        `plate_number.ilike.${t}`,
        `destination_purpose.ilike.${t}`,
      ].join(",")
    );
  }
  return query;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applySort(query: any, f: Filters) {
  const col = SORTABLE[f.sort] ?? "transaction_date";
  query = query.order(col, { ascending: f.dir === "asc", nullsFirst: false });
  if (col !== "transaction_date") query = query.order("transaction_date", { ascending: false });
  return query.order("created_at", { ascending: false });
}

export async function listTransactions(sb: SupabaseClient, f: Filters, page = f.page, pageSize = PAGE_SIZE) {
  let q = sb.from("vehicle_transactions").select("*", { count: "exact" });
  q = applySort(applyFilters(q, f), f).range((page - 1) * pageSize, page * pageSize - 1);
  const { data, count, error } = await q;
  if (error) throw new Error(error.message);
  return { rows: (data ?? []) as Transaction[], total: count ?? 0 };
}

/** Untuk export: diambil bertahap (batch) agar tidak membebani satu query. */
export async function fetchForExport(sb: SupabaseClient, f: Filters) {
  const all: Transaction[] = [];
  for (let from = 0; from < EXPORT_MAX; from += EXPORT_BATCH) {
    let q = sb.from("vehicle_transactions").select("*");
    q = applySort(applyFilters(q, f), f).range(from, from + EXPORT_BATCH - 1);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    all.push(...((data ?? []) as Transaction[]));
    if (!data || data.length < EXPORT_BATCH) break;
  }
  return all;
}

export async function getSummary(sb: SupabaseClient, f: Pick<Filters, "from" | "to" | "driver" | "bu" | "q">): Promise<Summary> {
  const { data, error } = await sb.rpc("transaction_summary", {
    p_from: f.from, p_to: f.to,
    p_driver: f.driver || null, p_bu: f.bu || null, p_search: f.q || null,
  });
  if (error) throw new Error(error.message);
  const r = Array.isArray(data) ? data[0] : data;
  return {
    total_trips: Number(r?.total_trips ?? 0),
    total_km: Number(r?.total_km ?? 0),
    total_cost: Number(r?.total_cost ?? 0),
    fuel: Number(r?.fuel ?? 0),
    toll: Number(r?.toll ?? 0),
    meal: Number(r?.meal ?? 0),
    parking: Number(r?.parking ?? 0),
    other: Number(r?.other ?? 0),
  };
}

export async function countTransactions(sb: SupabaseClient, f: Pick<Filters, "from" | "to" | "driver" | "bu" | "q">) {
  let q = sb.from("vehicle_transactions").select("id", { count: "exact", head: true });
  q = applyFilters(q, f as Filters);
  const { count, error } = await q;
  if (error) throw new Error(error.message);
  return count ?? 0;
}
