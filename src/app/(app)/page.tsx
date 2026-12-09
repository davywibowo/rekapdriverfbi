import { requirePage } from "@/lib/auth";
import { parseFilters, type SP } from "@/lib/period";
import { getSummary } from "@/lib/queries";
import { FilterBar } from "@/components/FilterBar";
import { SummaryCards } from "@/components/SummaryCards";
import { DashboardCharts, type ChartData } from "@/components/DashboardCharts";
import { PageHeader } from "@/components/PageHeader";

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const { supabase } = await requirePage();
  const f = parseFilters(searchParams, "tahun");
  const range = { from: f.from, to: f.to, driver: "", bu: "", q: "" };

  const [summary, charts] = await Promise.all([
    getSummary(supabase, range),
    supabase.rpc("dashboard_charts", { p_from: f.from, p_to: f.to }),
  ]);
  if (charts.error) throw new Error(charts.error.message);
  const c = charts.data as Omit<ChartData, "categories">;

  const data: ChartData = {
    monthly: (c.monthly ?? []).map((m) => ({ ...m, cost: Number(m.cost) })),
    by_driver: (c.by_driver ?? []).map((d) => ({ ...d, km: Number(d.km) })),
    by_bu: (c.by_bu ?? []).map((b) => ({ ...b, cost: Number(b.cost) })),
    categories: [
      { name: "Bensin", value: summary.fuel }, { name: "Tol", value: summary.toll },
      { name: "U. Makan", value: summary.meal }, { name: "Parkir", value: summary.parking }, { name: "Lain-lain", value: summary.other },
    ],
  };

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Periode: ${f.periodLabel}`} />
      <FilterBar values={f} showDriver={false} showBu={false} showSearch={false} />
      <SummaryCards s={summary} />
      <DashboardCharts data={data} />
    </>
  );
}
