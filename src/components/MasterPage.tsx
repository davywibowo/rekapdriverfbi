import { requirePage } from "@/lib/auth";
import { sanitizeSearch, type SP } from "@/lib/period";
import { MasterManager, type MasterKind, type MasterRow } from "./MasterManager";
import { PageHeader } from "./PageHeader";
import { Pagination } from "./Pagination";

const SIZE = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function MasterPage({ kind, searchParams, basePath }: { kind: MasterKind; searchParams: SP; basePath: string }) {
  const { supabase, perms } = await requirePage((p) => p.canManage);
  const q = sanitizeSearch(one(searchParams.q));
  const page = Math.max(1, parseInt(one(searchParams.page) || "1", 10) || 1);

  const table = kind === "driver" ? "drivers" : "business_units";
  const codeCol = kind === "driver" ? "driver_code" : "code";
  const nameCol = kind === "driver" ? "driver_name" : "name";

  let query = supabase.from(table).select("*", { count: "exact" }).order(nameCol).range((page - 1) * SIZE, page * SIZE - 1);
  if (q) query = query.or(`${codeCol}.ilike.*${q}*,${nameCol}.ilike.*${q}*`);
  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const rows: MasterRow[] = (data ?? []).map((r: Record<string, string>) => ({
    id: r.id, code: r[codeCol], name: r[nameCol], status: r.status as MasterRow["status"],
    created_at: r.created_at, updated_at: r.updated_at,
  }));

  const title = kind === "driver" ? "Master driver" : "Master Business Unit";
  return (
    <>
      <PageHeader title={title}
        subtitle={kind === "driver" ? "Driver nonaktif tidak muncul di transaksi baru; riwayatnya tetap tersimpan." : "PT pada rekapan adalah Business Unit yang sama."} />
      <form method="get" className="mb-3 flex gap-2">
        <input name="q" defaultValue={q} className="input max-w-sm" placeholder={kind === "driver" ? "Cari kode atau nama driver" : "Cari kode atau nama PT"} aria-label="Cari" />
        <button className="btn" type="submit">Cari</button>
        {q && <a className="btn" href={basePath}>Atur ulang</a>}
      </form>
      <MasterManager kind={kind} rows={rows} canManage={perms.canManage} />
      <div className="card mt-3">
        <Pagination page={page} total={count ?? 0} pageSize={SIZE} basePath={basePath}
          query={(p) => new URLSearchParams({ ...(q ? { q } : {}), page: String(p) }).toString()} />
      </div>
    </>
  );
}
