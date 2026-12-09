import { NextResponse, type NextRequest } from "next/server";
import { buildExcel } from "@/lib/export/excel";
import { fileStamp, prepareExport } from "../lib";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const r = await prepareExport(req);
    if ("error" in r) return r.error;
    const buf = await buildExcel(r.rows, r.meta);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="rekapan-kendaraan_${fileStamp(r.f)}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
