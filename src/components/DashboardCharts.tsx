"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MONTHS_ID } from "@/lib/format";

export interface ChartData {
  monthly: { bulan: string; trips: number; cost: number }[];
  by_driver: { name: string; trips: number; km: number }[];
  by_bu: { name: string; trips: number; cost: number }[];
  categories: { name: string; value: number }[];
}

const BRAND = "#3D7C80";
const SOFT = "#9CC8C3";
const idr = (v: number) => "Rp " + new Intl.NumberFormat("id-ID").format(v);
const short = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(v % 1e6 ? 1 : 0)} jt` : v >= 1e3 ? `${Math.round(v / 1e3)} rb` : String(v));

function Panel({ title, empty, children }: { title: string; empty: boolean; children: React.ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {empty ? <p className="py-16 text-center text-sm text-slate-600">Belum ada data pada periode ini.</p> : <div className="h-64">{children}</div>}
    </section>
  );
}

export function DashboardCharts({ data }: { data: ChartData }) {
  const monthly = data.monthly.map((m) => {
    const [y, mo] = m.bulan.split("-").map(Number);
    return { ...m, label: `${MONTHS_ID[mo - 1].slice(0, 3)} ${String(y).slice(2)}` };
  });
  const axis = { fontSize: 11, fill: "#475569" } as const;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Jumlah transaksi per bulan" empty={monthly.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthly} margin={{ left: -10, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#D5E2E0" vertical={false} />
            <XAxis dataKey="label" tick={axis} /><YAxis allowDecimals={false} tick={axis} />
            <Tooltip formatter={(v: number) => [v, "Transaksi"]} />
            <Bar dataKey="trips" fill={BRAND} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Penggunaan kendaraan per driver (10 teratas)" empty={data.by_driver.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.by_driver} layout="vertical" margin={{ left: 10, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#D5E2E0" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={axis} />
            <YAxis type="category" dataKey="name" width={90} tick={axis} />
            <Tooltip formatter={(v: number, n) => [n === "trips" ? v : `${v} km`, n === "trips" ? "Perjalanan" : "Kilometer"]} />
            <Bar dataKey="trips" name="trips" fill={BRAND} radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Biaya operasional per kategori" empty={data.categories.every((c) => c.value === 0)}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.categories} margin={{ left: 0, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#D5E2E0" vertical={false} />
            <XAxis dataKey="name" tick={axis} /><YAxis tickFormatter={short} tick={axis} width={50} />
            <Tooltip formatter={(v: number) => [idr(v), "Biaya"]} />
            <Bar dataKey="value" fill={SOFT} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="Transaksi per Business Unit (10 teratas)" empty={data.by_bu.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.by_bu} layout="vertical" margin={{ left: 10, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#D5E2E0" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={axis} />
            <YAxis type="category" dataKey="name" width={110} tick={axis} />
            <Tooltip formatter={(v: number, n) => (n === "trips" ? [v, "Transaksi"] : [idr(v), "Biaya"])} />
            <Bar dataKey="trips" name="trips" fill={BRAND} radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  );
}
