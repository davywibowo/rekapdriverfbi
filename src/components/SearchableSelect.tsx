"use client";
import { useEffect, useMemo, useRef, useState } from "react";

export interface Option { value: string; label: string; hint?: string }

export function SearchableSelect({
  options, value, onChange, placeholder = "Pilih…", name, disabled, emptyLabel, invalid, id,
}: {
  options: Option[]; value: string; onChange: (v: string) => void; placeholder?: string;
  name?: string; disabled?: boolean; emptyLabel?: string; invalid?: boolean; id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => (o.label + " " + (o.hint ?? "")).toLowerCase().includes(s)) : options;
  }, [q, options]);

  const pick = (v: string) => { onChange(v); setOpen(false); setQ(""); };

  return (
    <div ref={ref} className="relative">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button" id={id} disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`input flex items-center justify-between text-left ${invalid ? "border-danger" : ""}`}
      >
        <span className={selected ? "truncate" : "truncate text-slate-400"}>{selected ? selected.label : (emptyLabel && !value ? emptyLabel : placeholder)}</span>
        <span aria-hidden className="ml-2 text-xs text-slate-500">▾</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full rounded border border-line bg-white shadow-lg">
          <div className="border-b border-line p-2">
            <input autoFocus className="input py-1" placeholder="Ketik untuk mencari…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto py-1 text-sm">
            {emptyLabel && (
              <li><button type="button" className="w-full px-3 py-1.5 text-left text-slate-500 hover:bg-paper" onClick={() => pick("")}>{emptyLabel}</button></li>
            )}
            {list.length === 0 && <li className="px-3 py-2 text-slate-500">Tidak ada hasil</li>}
            {list.map((o) => (
              <li key={o.value}>
                <button type="button" role="option" aria-selected={o.value === value}
                  className={`w-full px-3 py-1.5 text-left hover:bg-brand-soft ${o.value === value ? "bg-brand-soft font-medium" : ""}`}
                  onClick={() => pick(o.value)}>
                  {o.label}{o.hint && <span className="ml-2 text-xs text-slate-500">{o.hint}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
