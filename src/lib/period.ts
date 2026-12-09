import { MONTHS_ID, todayISO, dateID } from "./format";

export type PeriodMode = "semua" | "hari" | "bulan" | "tahun" | "rentang";
export type SP = Record<string, string | string[] | undefined>;

export interface Filters {
  mode: PeriodMode;
  tanggal: string;
  bulan: string;
  tahun: string;
  dari: string;
  sampai: string;
  driver: string;
  bu: string;
  q: string;
  sort: string;
  dir: "asc" | "desc";
  page: number;
  from: string | null; // hasil resolusi periode
  to: string | null;
  periodLabel: string;
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const isMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const isYear = (s: string) => /^\d{4}$/.test(s);
const isUUID = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

function lastDay(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function parseFilters(sp: SP, defaultMode: PeriodMode = "semua"): Filters {
  const today = todayISO();
  const rawMode = one(sp.mode) as PeriodMode;
  const mode: PeriodMode = ["semua", "hari", "bulan", "tahun", "rentang"].includes(rawMode) ? rawMode : defaultMode;

  const tanggal = isDate(one(sp.tanggal)) ? one(sp.tanggal) : today;
  const bulan = isMonth(one(sp.bulan)) ? one(sp.bulan) : today.slice(0, 7);
  const tahun = isYear(one(sp.tahun)) ? one(sp.tahun) : today.slice(0, 4);
  const dari = isDate(one(sp.dari)) ? one(sp.dari) : "";
  const sampai = isDate(one(sp.sampai)) ? one(sp.sampai) : "";

  let from: string | null = null;
  let to: string | null = null;
  let periodLabel = "Semua periode";

  if (mode === "hari") {
    from = to = tanggal;
    periodLabel = dateID(tanggal);
  } else if (mode === "bulan") {
    const [y, m] = bulan.split("-").map(Number);
    from = `${bulan}-01`;
    to = `${bulan}-${String(lastDay(y, m)).padStart(2, "0")}`;
    periodLabel = `${MONTHS_ID[m - 1]} ${y}`;
  } else if (mode === "tahun") {
    from = `${tahun}-01-01`;
    to = `${tahun}-12-31`;
    periodLabel = `Tahun ${tahun}`;
  } else if (mode === "rentang") {
    from = dari || null;
    to = sampai || null;
    periodLabel =
      from && to ? `${dateID(from)} s/d ${dateID(to)}`
      : from ? `Mulai ${dateID(from)}`
      : to ? `Sampai ${dateID(to)}` : "Semua periode";
  }

  const page = Math.max(1, parseInt(one(sp.page) || "1", 10) || 1);
  const dir = one(sp.dir) === "asc" ? "asc" : "desc";
  const driver = isUUID(one(sp.driver)) ? one(sp.driver) : "";
  const bu = isUUID(one(sp.bu)) ? one(sp.bu) : "";

  return {
    mode, tanggal, bulan, tahun, dari, sampai, driver, bu,
    q: sanitizeSearch(one(sp.q)),
    sort: one(sp.sort) || "tanggal", dir, page, from, to, periodLabel,
  };
}

/** Buang karakter yang merusak sintaks filter PostgREST. */
export function sanitizeSearch(s: string): string {
  return s.replace(/[,()*\\%_]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

/** Query string untuk link export / paginasi, mempertahankan filter aktif. */
export function filtersToQuery(f: Filters, extra: Record<string, string | number | undefined> = {}) {
  const p = new URLSearchParams();
  p.set("mode", f.mode);
  if (f.mode === "hari") p.set("tanggal", f.tanggal);
  if (f.mode === "bulan") p.set("bulan", f.bulan);
  if (f.mode === "tahun") p.set("tahun", f.tahun);
  if (f.mode === "rentang") {
    if (f.dari) p.set("dari", f.dari);
    if (f.sampai) p.set("sampai", f.sampai);
  }
  if (f.driver) p.set("driver", f.driver);
  if (f.bu) p.set("bu", f.bu);
  if (f.q) p.set("q", f.q);
  if (f.sort) p.set("sort", f.sort);
  if (f.dir) p.set("dir", f.dir);
  Object.entries(extra).forEach(([k, v]) => { if (v !== undefined && v !== "") p.set(k, String(v)); });
  return p.toString();
}
