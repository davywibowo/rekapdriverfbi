import { num, rupiah } from "@/lib/format";
import type { Summary } from "@/lib/types";

export function SummaryCards({ s }: { s: Summary }) {
  const main = [
    { label: "Total perjalanan", value: num(s.total_trips) },
    { label: "Total kilometer", value: `${num(s.total_km)} km` },
    { label: "Total biaya operasional", value: rupiah(s.total_cost) },
  ];
  const cats = [
    { label: "Bensin", value: s.fuel }, { label: "Tol", value: s.toll },
    { label: "Uang makan", value: s.meal }, { label: "Parkir", value: s.parking }, { label: "Lain-lain", value: s.other },
  ];
  return (
    <div className="mb-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {main.map((m, i) => (
          <div key={m.label} className={`card p-4 ${i === 2 ? "border-brand bg-brand-soft" : ""}`}>
            <div className="text-sm text-slate-600">{m.label}</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{m.value}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cats.map((c) => (
          <div key={c.label} className="card px-3 py-2">
            <div className="text-xs text-slate-600">{c.label}</div>
            <div className="text-sm font-semibold tabular-nums">{rupiah(c.value)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
