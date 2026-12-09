"use client";
const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));

/** Input jam 24 jam (HH:mm). Tidak bergantung locale browser, jadi tidak muncul AM/PM. */
export function TimeInput({ id, value, onChange }: { id?: string; value: string; onChange: (v: string) => void }) {
  const [h, m] = value && /^\d{2}:\d{2}$/.test(value) ? value.split(":") : ["", ""];
  const update = (nh: string, nm: string) => {
    if (!nh && !nm) return onChange("");
    onChange(`${nh || "00"}:${nm || "00"}`);
  };
  return (
    <div className="flex items-center gap-2">
      <select id={id} className="input" aria-label="Jam" value={h} onChange={(e) => update(e.target.value, m)}>
        <option value="">--</option>
        {HOURS.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <span aria-hidden>:</span>
      <select className="input" aria-label="Menit" value={m} onChange={(e) => update(h, e.target.value)}>
        <option value="">--</option>
        {MINUTES.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      {value && <button type="button" className="btn btn-sm" onClick={() => onChange("")} aria-label="Kosongkan jam">×</button>}
    </div>
  );
}
