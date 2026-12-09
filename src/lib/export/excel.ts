import ExcelJS from "exceljs";
import { timeExcel } from "../format";
import type { Transaction } from "../types";

export interface ExportMeta {
  periodLabel: string;
  buLabel: string;
  driverLabel: string;
  sheetName: string;
}

const RP_FMT = '_([$Rp-421]* #,##0_);_([$Rp-421]* \\(#,##0\\);_([$Rp-421]* "-"_);_(@_)';
const thin = { style: "thin", color: { argb: "FF000000" } } as const;
const BORDER: Partial<ExcelJS.Borders> = { top: thin, left: thin, bottom: thin, right: thin };
const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD9E6E4" } };
const TOTAL_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F4" } };

// Struktur kolom mengikuti contoh.xlsx (A..R)
const COLS: { header: string; width: number }[] = [
  { header: "PT", width: 10 },
  { header: "TANGGAL PERJALANAN", width: 15.6 },
  { header: "PEMESAN", width: 14 },
  { header: "DRIVER", width: 14 },
  { header: "NO.POL", width: 14 },
  { header: "JAM BERANGKAT", width: 14 },
  { header: "JAM KEMBALI", width: 13 },
  { header: "BENSIN BERANGKAT", width: 15 },
  { header: "BENSIN KEMBALI", width: 14 },
  { header: "KM BERANGKAT", width: 14 },
  { header: "KM KEMBALI", width: 13 },
  { header: "SELISIH KM", width: 13 },
  { header: "TUJUAN  &  KEPERLUAN", width: 60 },
  { header: "BENSIN", width: 16 },
  { header: "TOL", width: 16 },
  { header: "U. MAKAN", width: 16 },
  { header: "PARKIR", width: 16 },
  { header: "LAIN-LAIN", width: 16 },
];
const COST_START = 14; // kolom N

function letter(n: number): string {
  let s = "";
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function toDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export async function buildExcel(rows: Transaction[], meta: ExportMeta): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Sistem Rekapan Kendaraan Operasional";
  wb.created = new Date();
  const ws = wb.addWorksheet(meta.sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31), {
    views: [{ state: "frozen", ySplit: 6, xSplit: 0 }],
    pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "4:6" },
  });
  COLS.forEach((c, i) => (ws.getColumn(i + 1).width = c.width));

  const base = { name: "Arial", size: 10 };

  // Informasi filter (area kosong di sisi kiri judul)
  ws.getCell("A2").value = `Periode: ${meta.periodLabel}`;
  ws.getCell("A3").value = `PT: ${meta.buLabel}${meta.driverLabel ? "  |  Driver: " + meta.driverLabel : ""}`;
  ["A2", "A3"].forEach((a) => (ws.getCell(a).font = { name: "Arial", size: 9, italic: true }));

  // Judul
  ws.mergeCells("E2:M2");
  ws.mergeCells("E3:M3");
  ws.getCell("E2").value = "REKAPAN PEMAKAIAN KENDARAAN OPERATIONAL";
  ws.getCell("E3").value = "GENERAL AFFAIR";
  ["E2", "E3"].forEach((a) => {
    ws.getCell(a).font = { name: "Arial", size: 12, bold: true };
    ws.getCell(a).alignment = { horizontal: "center", vertical: "middle" };
  });
  ws.getRow(2).height = 15.75;
  ws.getRow(3).height = 15.75;

  // Header: kolom tunggal digabung baris 4-6
  for (let c = 1; c < COST_START; c++) {
    ws.mergeCells(4, c, 6, c);
    ws.getCell(4, c).value = COLS[c - 1].header;
  }
  // Kelompok ITEM + subkolom biaya
  ws.mergeCells(4, COST_START, 4, COST_START + 4);
  ws.getCell(4, COST_START).value = "ITEM";
  for (let c = COST_START; c < COST_START + 5; c++) {
    ws.mergeCells(5, c, 6, c);
    ws.getCell(5, c).value = COLS[c - 1].header;
  }
  ws.getRow(4).height = 15;
  ws.getRow(5).height = 34.5;
  ws.getRow(6).height = 4.5;
  for (let r = 4; r <= 6; r++) {
    for (let c = 1; c <= COLS.length; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: "Arial", size: 11, bold: true };
      cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      cell.fill = HEADER_FILL;
      cell.border = BORDER;
    }
  }

  // Data mulai baris 7
  const first = 7;
  rows.forEach((t, i) => {
    const r = first + i;
    const vals: (string | number | Date | null)[] = [
      t.business_unit_code_snapshot,
      toDate(t.transaction_date),
      t.requester ?? "",
      t.driver_name_snapshot,
      t.plate_number,
      timeExcel(t.departure_time),
      timeExcel(t.return_time),
      t.fuel_departure ?? "",
      t.fuel_return ?? "",
      t.km_departure,
      t.km_return,
      t.km_difference,
      t.destination_purpose,
      Number(t.fuel_cost), Number(t.toll_cost), Number(t.meal_cost), Number(t.parking_cost), Number(t.other_cost),
    ];
    vals.forEach((v, idx) => {
      const c = ws.getCell(r, idx + 1);
      c.value = v;
      c.font = base;
      c.border = BORDER;
      c.alignment = { vertical: "middle", horizontal: idx === 12 ? "left" : "center", wrapText: idx === 12 };
    });
    ws.getCell(r, 2).numFmt = "d-mmm-yy";
    ws.getCell(r, 10).numFmt = "#,##0";
    ws.getCell(r, 11).numFmt = "#,##0";
    ws.getCell(r, 12).numFmt = "#,##0";
    for (let c = COST_START; c < COST_START + 5; c++) {
      ws.getCell(r, c).numFmt = RP_FMT;
      ws.getCell(r, c).alignment = { vertical: "middle", horizontal: "right" };
    }
    ws.getRow(r).height = 19.5;
  });

  const last = first + rows.length - 1;
  const sum = (colIdx: number, result: number) =>
    rows.length ? { formula: `SUM(${letter(colIdx)}${first}:${letter(colIdx)}${last})`, result } : 0;
  const total = (pick: (t: Transaction) => number) => rows.reduce((a, t) => a + Number(pick(t) ?? 0), 0);

  // Baris total per kategori
  const tr = rows.length ? last + 1 : first;
  ws.mergeCells(tr, 1, tr, 11);
  ws.getCell(tr, 1).value = `TOTAL  (${rows.length} perjalanan)`;
  ws.getCell(tr, 12).value = sum(12, total((t) => t.km_difference ?? 0));
  ws.getCell(tr, 12).numFmt = "#,##0";
  ws.getCell(tr, 13).value = "Total kilometer (SELISIH KM)";
  const costPick: ((t: Transaction) => number)[] = [
    (t) => t.fuel_cost, (t) => t.toll_cost, (t) => t.meal_cost, (t) => t.parking_cost, (t) => t.other_cost,
  ];
  costPick.forEach((p, i) => {
    const c = ws.getCell(tr, COST_START + i);
    c.value = sum(COST_START + i, total(p));
    c.numFmt = RP_FMT;
  });
  for (let c = 1; c <= COLS.length; c++) {
    const cell = ws.getCell(tr, c);
    cell.font = { name: "Arial", size: 10, bold: true };
    cell.fill = TOTAL_FILL;
    cell.border = BORDER;
    if (c === 1) cell.alignment = { horizontal: "right", vertical: "middle" };
    else if (c === 13) { cell.alignment = { horizontal: "left", vertical: "middle" }; cell.font = { name: "Arial", size: 9, italic: true }; }
    else if (c >= COST_START) cell.alignment = { horizontal: "right", vertical: "middle" };
    else cell.alignment = { horizontal: "center", vertical: "middle" };
  }
  ws.getRow(tr).height = 20;

  // Total keseluruhan biaya
  const gr = tr + 1;
  ws.mergeCells(gr, 1, gr, COST_START - 1);
  ws.getCell(gr, 1).value = "TOTAL KESELURUHAN BIAYA OPERASIONAL";
  ws.mergeCells(gr, COST_START, gr, COST_START + 4);
  ws.getCell(gr, COST_START).value = rows.length
    ? { formula: `SUM(${letter(COST_START)}${tr}:${letter(COST_START + 4)}${tr})`, result: total((t) => t.total_cost) }
    : 0;
  ws.getCell(gr, COST_START).numFmt = RP_FMT;
  for (let c = 1; c <= COLS.length; c++) {
    const cell = ws.getCell(gr, c);
    cell.font = { name: "Arial", size: 11, bold: true };
    cell.fill = HEADER_FILL;
    cell.border = BORDER;
  }
  ws.getCell(gr, 1).alignment = { horizontal: "right", vertical: "middle" };
  ws.getCell(gr, COST_START).alignment = { horizontal: "right", vertical: "middle" };
  ws.getRow(gr).height = 22;

  if (!rows.length) {
    ws.getCell(first, 13).value = "Tidak ada data pada filter ini";
    ws.getCell(first, 13).font = { name: "Arial", size: 10, italic: true };
  }

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf as ArrayBuffer);
}
