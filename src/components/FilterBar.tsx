"use client";
import { useState } from "react";
import { SearchableSelect, type Option } from "./SearchableSelect";
import type { PeriodMode } from "@/lib/period";

export interface FilterValues {
  mode: PeriodMode; tanggal: string; bulan: string; tahun: string; dari: string; sampai: string;
  driver: string; bu: string; q: string; sort: string; dir: string;
}

export function FilterBar({
  values, drivers, businessUnits, showDriver = true, showBu = true, showSearch = true, hidden = {},
}: {
  values: FilterValues; drivers?: Option[]; businessUnits?: Option[];
  showDriver?: boolean; showBu?: boolean; showSearch?: boolean; hidden?: Record<string, string>;
}) {
  const [mode, setMode] = useState<PeriodMode>(values.mode);
  const [driver, setDriver] = useState(values.driver);
  const [bu, setBu] = useState(values.bu);

  return (
    <form method="get" className="card mb-4 grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input type="hidden" name="sort" value={values.sort} />
      <input type="hidden" name="dir" value={values.dir} />

      <div>
        <label className="label" htmlFor="f-mode">Periode</label>
        <select id="f-mode" name="mode" className="input" value={mode} onChange={(e) => setMode(e.target.value as PeriodMode)}>
          <option value="semua">Semua periode</option>
          <option value="hari">Harian</option>
          <option value="bulan">Bulanan</option>
          <option value="tahun">Tahunan</option>
          <option value="rentang">Rentang tanggal</option>
        </select>
      </div>

      {mode === "hari" && (
        <div><label className="label" htmlFor="f-tgl">Tanggal</label>
          <input id="f-tgl" type="date" name="tanggal" className="input" defaultValue={values.tanggal} /></div>
      )}
      {mode === "bulan" && (
        <div><label className="label" htmlFor="f-bln">Bulan</label>
          <input id="f-bln" type="month" name="bulan" className="input" defaultValue={values.bulan} /></div>
      )}
      {mode === "tahun" && (
        <div><label className="label" htmlFor="f-thn">Tahun</label>
          <input id="f-thn" type="number" min={2000} max={2100} name="tahun" className="input" defaultValue={values.tahun} /></div>
      )}
      {mode === "rentang" && (
        <>
          <div><label className="label" htmlFor="f-dari">Dari tanggal</label>
            <input id="f-dari" type="date" name="dari" className="input" defaultValue={values.dari} /></div>
          <div><label className="label" htmlFor="f-sampai">Sampai tanggal</label>
            <input id="f-sampai" type="date" name="sampai" className="input" defaultValue={values.sampai} /></div>
        </>
      )}

      {showDriver && drivers && (
        <div><span className="label">Driver</span>
          <SearchableSelect name="driver" options={drivers} value={driver} onChange={setDriver} emptyLabel="Semua driver" placeholder="Semua driver" /></div>
      )}
      {showBu && businessUnits && (
        <div><span className="label">PT / Business Unit</span>
          <SearchableSelect name="bu" options={businessUnits} value={bu} onChange={setBu} emptyLabel="Semua PT" placeholder="Semua PT" /></div>
      )}
      {showSearch && (
        <div className="sm:col-span-2">
          <label className="label" htmlFor="f-q">Cari</label>
          <input id="f-q" name="q" className="input" defaultValue={values.q} placeholder="Driver, pemesan, PT, no. pol, atau tujuan" />
        </div>
      )}

      <div className="flex items-end gap-2">
        <button className="btn btn-primary" type="submit">Terapkan</button>
        <a className="btn" href={hidden && Object.keys(hidden).length ? `?${new URLSearchParams(hidden).toString()}` : "?"}>Atur ulang</a>
      </div>
    </form>
  );
}
