import { jsPDF } from "jspdf";
import autoTable, { type CellDef } from "jspdf-autotable";
import { dateID, num, rupiah, timeHM } from "../format";
import type { Transaction } from "../types";
import type { ExportMeta } from "./excel";

export function buildPdf(rows: Transaction[], meta: ExportMeta, generatedBy: string): Buffer {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const M = 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("REKAPAN PEMAKAIAN KENDARAAN OPERATIONAL", pageW / 2, 12, { align: "center" });
  doc.setFontSize(10);
  doc.text("GENERAL AFFAIR", pageW / 2, 17, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`PT / Business Unit : ${meta.buLabel}`, M, 24);
  doc.text(`Periode : ${meta.periodLabel}`, M, 28);
  if (meta.driverLabel) doc.text(`Driver : ${meta.driverLabel}`, M, 32);

  const sum = (f: (t: Transaction) => number) => rows.reduce((a, t) => a + Number(f(t) ?? 0), 0);
  const head: CellDef[][] = [
    [
      ...["Tanggal", "PT", "Pemesan", "Driver", "No. Pol", "Jam\nBerangkat", "Jam\nKembali", "Bensin\nBerangkat", "Bensin\nKembali", "KM\nBerangkat", "KM\nKembali", "Selisih\nKM", "Tujuan & Keperluan"]
        .map((c) => ({ content: c, rowSpan: 2 } as CellDef)),
      { content: "ITEM (Rp)", colSpan: 5, styles: { halign: "center" } } as CellDef,
      { content: "Total Biaya", rowSpan: 2 } as CellDef,
    ],
    ["Bensin", "Tol", "U. Makan", "Parkir", "Lain-lain"].map((c) => ({ content: c } as CellDef)),
  ];

  const body = rows.map((t) => [
    dateID(t.transaction_date), t.business_unit_code_snapshot, t.requester ?? "-", t.driver_name_snapshot, t.plate_number,
    timeHM(t.departure_time), timeHM(t.return_time), t.fuel_departure ?? "-", t.fuel_return ?? "-",
    num(t.km_departure), num(t.km_return), num(t.km_difference), t.destination_purpose,
    rupiah(t.fuel_cost), rupiah(t.toll_cost), rupiah(t.meal_cost), rupiah(t.parking_cost), rupiah(t.other_cost),
    rupiah(t.total_cost),
  ]);

  const foot: CellDef[][] = [[
    { content: `TOTAL (${rows.length} perjalanan)`, colSpan: 11, styles: { halign: "right" } },
    { content: num(sum((t) => t.km_difference ?? 0)), styles: { halign: "center" } },
    { content: "" },
    rupiah(sum((t) => t.fuel_cost)), rupiah(sum((t) => t.toll_cost)), rupiah(sum((t) => t.meal_cost)),
    rupiah(sum((t) => t.parking_cost)), rupiah(sum((t) => t.other_cost)), rupiah(sum((t) => t.total_cost)),
  ].map((c) => (typeof c === "string" ? ({ content: c, styles: { halign: "right" } } as CellDef) : (c as CellDef)))];

  autoTable(doc, {
    head, body, foot,
    startY: meta.driverLabel ? 35 : 31,
    margin: { top: 12, left: M, right: M, bottom: 12 },
    theme: "grid",
    showHead: "everyPage",
    showFoot: "lastPage",
    rowPageBreak: "avoid",
    styles: { font: "helvetica", fontSize: 6.5, cellPadding: 1.2, lineColor: [60, 60, 60], lineWidth: 0.1, valign: "middle", overflow: "linebreak" },
    headStyles: { fillColor: [217, 230, 228], textColor: 20, halign: "center", fontStyle: "bold", cellPadding: 0.8 },
    footStyles: { fillColor: [241, 245, 244], textColor: 20, fontStyle: "bold", fontSize: 6, cellPadding: 0.8 },
    columnStyles: {
      0: { cellWidth: 17, halign: "center" }, 1: { cellWidth: 10, halign: "center" },
      2: { cellWidth: 15 }, 3: { cellWidth: 15 }, 4: { cellWidth: 16, halign: "center" },
      5: { cellWidth: 14, halign: "center" }, 6: { cellWidth: 11, halign: "center" },
      7: { cellWidth: 14, halign: "center" }, 8: { cellWidth: 11, halign: "center" },
      9: { cellWidth: 14, halign: "right" }, 10: { cellWidth: 11, halign: "right" }, 11: { cellWidth: 10, halign: "right" },
      12: { cellWidth: "auto" },
      13: { cellWidth: 16, halign: "right" }, 14: { cellWidth: 16, halign: "right" }, 15: { cellWidth: 16, halign: "right" },
      16: { cellWidth: 15, halign: "right" }, 17: { cellWidth: 15, halign: "right" }, 18: { cellWidth: 19, halign: "right", fontStyle: "bold" },
    },
  });

  const total = doc.getNumberOfPages();
  const stamp = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date());
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(`Dicetak ${stamp} oleh ${generatedBy}`, M, pageH - 5);
    doc.text(`Halaman ${i} dari ${total}`, pageW - M, pageH - 5, { align: "right" });
  }
  return Buffer.from(doc.output("arraybuffer"));
}
