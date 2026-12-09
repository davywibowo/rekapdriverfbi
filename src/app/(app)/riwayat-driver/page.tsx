import { requirePage } from "@/lib/auth";
import { parseFilters, filtersToQuery, type SP } from "@/lib/period";
import { getSummary, listTransactions } from "@/lib/queries";
import { driverOptions, loadMasters } from "@/lib/options";
import { FilterBar } from "@/components/FilterBar";
import { SummaryCards } from "@/components/SummaryCards";
import { TransactionTable } from "@/components/TransactionTable";
import { ExportButtons } from "@/components/ExportButtons";
import { Empty, PageHeader } from "@/components/PageHeader";

export default async function DriverHistoryPage({ searchParams }: { searchParams: SP }) {
  const { supabase, perms } = await requirePage();
  const f = parseFilters(searchParams);
  const m = await loadMasters(supabase);
  const driver = m.drivers.find((d) => d.id === f.driver);

  const [list, summary] = driver
    ? await Promise.all([listTransactions(supabase, f), getSummary(supabase, f)])
    : [null, null];

  return (
    <>
      <PageHeader title="Riwayat driver"
        subtitle={driver ? `${driver.driver_name} (${driver.driver_code}) · ${f.periodLabel}` : "Pilih driver untuk melihat riwayat perjalanannya."}
        actions={driver && perms.canExport ? <ExportButtons query={filtersToQuery(f)} disabled={!list || list.total === 0} /> : undefined} />
      <FilterBar values={f} drivers={driverOptions(m.drivers)} showBu={false} />
      {!driver || !list || !summary ? (
        <div className="card"><Empty title="Belum ada driver yang dipilih" hint="Pilih driver pada filter di atas, lalu tekan Terapkan." /></div>
      ) : (
        <>
          <SummaryCards s={summary} />
          <TransactionTable rows={list.rows} total={list.total} f={f} basePath="/riwayat-driver" perms={perms} />
        </>
      )}
    </>
  );
}
