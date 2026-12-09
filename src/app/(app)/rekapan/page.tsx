import Link from "next/link";
import { requirePage } from "@/lib/auth";
import { parseFilters, filtersToQuery, type SP } from "@/lib/period";
import { getSummary, listTransactions } from "@/lib/queries";
import { buOptions, driverOptions, loadMasters } from "@/lib/options";
import { FilterBar } from "@/components/FilterBar";
import { SummaryCards } from "@/components/SummaryCards";
import { TransactionTable } from "@/components/TransactionTable";
import { ExportButtons } from "@/components/ExportButtons";
import { PageHeader } from "@/components/PageHeader";

export default async function RekapanPage({ searchParams }: { searchParams: SP }) {
  const { supabase, perms } = await requirePage();
  const f = parseFilters(searchParams);
  const [m, list, summary] = await Promise.all([
    loadMasters(supabase), listTransactions(supabase, f), getSummary(supabase, f),
  ]);

  return (
    <>
      <PageHeader title="Rekapan transaksi" subtitle={`Periode: ${f.periodLabel}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {perms.canExport && <ExportButtons query={filtersToQuery(f)} disabled={list.total === 0} />}
            {perms.canManage && <Link href="/rekapan/baru" className="btn btn-primary">Tambah transaksi</Link>}
          </div>
        } />
      <FilterBar values={f} drivers={driverOptions(m.drivers)} businessUnits={buOptions(m.businessUnits)} />
      <SummaryCards s={summary} />
      <TransactionTable rows={list.rows} total={list.total} f={f} basePath="/rekapan" perms={perms} />
    </>
  );
}
