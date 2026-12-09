const nf = new Intl.NumberFormat("id-ID");

export const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function rupiah(n: number | null | undefined): string {
  return "Rp " + nf.format(Number(n ?? 0));
}

export function num(n: number | null | undefined): string {
  return n === null || n === undefined ? "-" : nf.format(Number(n));
}

/** "2026-01-05" -> "05 Jan 2026" (tanpa konversi zona waktu) */
export function dateID(d: string | null | undefined): string {
  if (!d) return "-";
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return `${String(day).padStart(2, "0")} ${MONTHS_ID[m - 1].slice(0, 3)} ${y}`;
}

/** ISO -> "09 Des 2026 20:00" (WIB, 24 jam, tanpa AM/PM) */
export function dateTimeID(iso: string | null | undefined): string {
  if (!iso) return "-";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      day: "2-digit", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
      hourCycle: "h23", timeZone: "Asia/Jakarta",
    }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return `${p.day} ${MONTHS_ID[Number(p.month) - 1].slice(0, 3)} ${p.year} ${p.hour}:${p.minute}`;
}

/** "12:00:00" -> "12:00" */
export function timeHM(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : "-";
}

/** Gaya Excel asli: "12'00" */
export function timeExcel(t: string | null | undefined): string {
  return t ? t.slice(0, 5).replace(":", "'") : "";
}

export const todayISO = () => {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
