import { NextResponse, type NextRequest } from "next/server";
import { buildPdf } from "@/lib/export/pdf";
import { fileStamp, prepareExport } from "../lib";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const r = await prepareExport(req);
    if ("error" in r) return r.error;
    const buf = buildPdf(r.rows, r.meta, r.s.profile.full_name || r.s.email);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="rekapan-kendaraan_${fileStamp(r.f)}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
