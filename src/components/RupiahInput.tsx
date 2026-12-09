"use client";

export function RupiahInput({
  value, onChange, id, invalid,
}: { value: string; onChange: (digits: string) => void; id?: string; invalid?: boolean }) {
  const shown = value ? new Intl.NumberFormat("id-ID").format(Number(value)) : "";
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">Rp</span>
      <input
        id={id} inputMode="numeric" placeholder="0" value={shown}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12))}
        className={`input pl-9 text-right ${invalid ? "border-danger" : ""}`}
      />
    </div>
  );
}
