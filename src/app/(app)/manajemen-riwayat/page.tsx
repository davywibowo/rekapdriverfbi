import { requirePage } from "@/lib/auth";
import { parseFilters, filtersToQuery, type SP } from "@/lib/period";
import { countTransactions, listTransactions, PAGE_SIZE } from "@/lib/queries";
import { buOptions, driverOptions, loadMasters } from "@/lib/options";
import { FilterBar } from "@/components/FilterBar";
import { CleanupClient } from "@/components/CleanupClient";
import { Pagination } from "@/components/Pagination";
import { PageHeader } from "@/components/PageHeader";

export default async function CleanupPage({ searchParams }: { searchParams: SP }) {
  const { supabase } = await requirePage((p) => p.canDelete);
  const f = { ...parseFilters(searchParams), q: "" };
  const filterActive = !!(f.driver || f.bu || f.from || f.to);
  const none = { from: null, to: null, driver: "", bu: "", q: "" };

  const [m, list, allTotal] = await Promise.all([
    loadMasters(supabase), listTransactions(supabase, f), countTransactions(supabase, none),
  ]);

  return (
    <>
      <PageHeader title="Manajemen riwayat / database cleanup"
        subtitle="Penghapusan bersifat permanen (hard delete). Tidak ada data yang dihapus otomatis." />
      <FilterBar values={f} drivers={driverOptions(m.drivers)} businessUnits={buOptions(m.businessUnits)} showSearch={false} />
      <CleanupClient
        rows={list.rows}
        criteria={{ driver: f.driver || undefined, bu: f.bu || undefined, from: f.from, to: f.to }}
        filterActive={filterActive} filterTotal={list.total} allTotal={allTotal}
        filterLabel={f.periodLabel} exportQuery={filtersToQuery(f)} />
      <div className="card mt-3">
        <Pagination page={f.page} total={list.total} pageSize={PAGE_SIZE} basePath="/manajemen-riwayat" query={(p) => filtersToQuery(f, { page: p })} />
      </div>
    </>
  );
}
