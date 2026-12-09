import type { SupabaseClient } from "@supabase/supabase-js";
import type { Option } from "@/components/SearchableSelect";
import type { BusinessUnit, Driver } from "./types";

export async function loadMasters(sb: SupabaseClient) {
  const [d, b] = await Promise.all([
    sb.from("drivers").select("*").order("driver_name"),
    sb.from("business_units").select("*").order("name"),
  ]);
  return { drivers: (d.data ?? []) as Driver[], businessUnits: (b.data ?? []) as BusinessUnit[] };
}

/** activeOnly: untuk form transaksi (master nonaktif tidak muncul, kecuali yang sedang dipakai saat edit). */
export function driverOptions(list: Driver[], activeOnly = false, keepId?: string): Option[] {
  return list
    .filter((d) => !activeOnly || d.status === "active" || d.id === keepId)
    .map((d) => ({ value: d.id, label: d.driver_name + (d.status === "inactive" ? " (nonaktif)" : ""), hint: d.driver_code }));
}

export function buOptions(list: BusinessUnit[], activeOnly = false, keepId?: string): Option[] {
  return list
    .filter((b) => !activeOnly || b.status === "active" || b.id === keepId)
    .map((b) => ({ value: b.id, label: `${b.code} – ${b.name}` + (b.status === "inactive" ? " (nonaktif)" : "") }));
}
