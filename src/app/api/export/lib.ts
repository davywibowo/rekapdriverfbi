import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { parseFilters, type Filters } from "@/lib/period";
import { fetchForExport } from "@/lib/queries";
import { MONTHS_ID } from "@/lib/format";
import type { ExportMeta } from "@/lib/export/excel";

export async function prepareExport(req: NextRequest) {
  const s = await getSession();
  if (!s) return { error: NextResponse.json({ error: "Belum masuk" }, { status: 401 }) };
  if (!s.perms.canExport) return { error: NextResponse.json({ error: "Anda tidak memiliki izin export" }, { status: 403 }) };

  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const f = parseFilters(sp);
  const rows = await fetchForExport(s.supabase, f);

  const [bu, drv] = await Promise.all([
    f.bu ? s.supabase.from("business_units").select("name").eq("id", f.bu).single() : null,
    f.driver ? s.supabase.from("drivers").select("driver_name").eq("id", f.driver).single() : null,
  ]);
  const meta: ExportMeta = {
    periodLabel: f.periodLabel,
    buLabel: bu?.data?.name ?? "Semua Business Unit",
    driverLabel: drv?.data?.driver_name ?? "",
    sheetName: sheetName(f),
  };
  return { s, f, rows, meta };
}

function sheetName(f: Filters): string {
  if (f.mode === "bulan") {
    const [y, m] = f.bulan.split("-").map(Number);
    return `${MONTHS_ID[m - 1].toUpperCase()} ${y}`;
  }
  if (f.mode === "tahun") return `TAHUN ${f.tahun}`;
  return "REKAPAN";
}

export function fileStamp(f: Filters) {
  return (f.from ?? "semua") + (f.to && f.to !== f.from ? `_${f.to}` : "");
}
