"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SearchableSelect, type Option } from "./SearchableSelect";
import { RupiahInput } from "./RupiahInput";
import { TimeInput } from "./TimeInput";
import { useToast } from "./Toast";
import { saveTransaction } from "@/app/actions/transactions";
import { num, rupiah, timeHM, todayISO } from "@/lib/format";
import type { Transaction } from "@/lib/types";

const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export function TransactionForm({ initial, drivers, businessUnits }: { initial: Transaction | null; drivers: Option[]; businessUnits: Option[] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    transaction_date: initial?.transaction_date ?? todayISO(),
    business_unit_id: initial?.business_unit_id ?? "",
    driver_id: initial?.driver_id ?? "",
    requester: s(initial?.requester),
    plate_number: s(initial?.plate_number),
    departure_time: initial?.departure_time ? timeHM(initial.departure_time) : "",
    return_time: initial?.return_time ? timeHM(initial.return_time) : "",
    fuel_departure: s(initial?.fuel_departure),
    fuel_return: s(initial?.fuel_return),
    km_departure: s(initial?.km_departure),
    km_return: s(initial?.km_return),
    destination_purpose: s(initial?.destination_purpose),
    fuel_cost: s(initial?.fuel_cost ?? ""),
    toll_cost: s(initial?.toll_cost ?? ""),
    meal_cost: s(initial?.meal_cost ?? ""),
    parking_cost: s(initial?.parking_cost ?? ""),
    other_cost: s(initial?.other_cost ?? ""),
  });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const text = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => set(k)(e.target.value) });

  const diff = useMemo(() => {
    if (f.km_departure === "" || f.km_return === "") return null;
    const d = Number(f.km_return) - Number(f.km_departure);
    return Number.isFinite(d) ? d : null;
  }, [f.km_departure, f.km_return]);
  const kmInvalid = diff !== null && diff < 0;
  const total = ["fuel_cost", "toll_cost", "meal_cost", "parking_cost", "other_cost"].reduce((a, k) => a + Number(f[k as keyof typeof f] || 0), 0);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (kmInvalid) { setErrors({ km_return: "KM kembali tidak boleh lebih kecil dari KM berangkat" }); return; }
    setBusy(true); setErrors({});
    const r = await saveTransaction(initial?.id ?? null, f);
    setBusy(false);
    if (!r.ok) {
      setErrors(r.fieldErrors ?? {});
      toast("error", r.error);
      return;
    }
    toast("success", r.message ?? "Tersimpan");
    router.push("/rekapan");
    router.refresh();
  }

  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="mt-1 text-xs text-danger">{errors[k]}</p> : null);
  const kmProps = (k: "km_departure" | "km_return") => ({
    inputMode: "numeric" as const,
    value: f[k],
    onChange: (e: { target: { value: string } }) => set(k)(e.target.value.replace(/\D/g, "").slice(0, 8)),
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Informasi perjalanan</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label" htmlFor="tgl">Tanggal perjalanan *</label>
            <input id="tgl" type="date" className={`input ${errors.transaction_date ? "border-danger" : ""}`} {...text("transaction_date")} />
            <Err k="transaction_date" />
          </div>
          <div>
            <span className="label">PT / Business Unit *</span>
            <SearchableSelect options={businessUnits} value={f.business_unit_id} onChange={set("business_unit_id")} placeholder="Pilih PT" invalid={!!errors.business_unit_id} />
            <Err k="business_unit_id" />
          </div>
          <div>
            <label className="label" htmlFor="pemesan">Pemesan</label>
            <input id="pemesan" className="input" {...text("requester")} />
          </div>
          <div>
            <span className="label">Driver *</span>
            <SearchableSelect options={drivers} value={f.driver_id} onChange={set("driver_id")} placeholder="Pilih driver" invalid={!!errors.driver_id} />
            <Err k="driver_id" />
          </div>
          <div>
            <label className="label" htmlFor="nopol">No. Pol *</label>
            <input id="nopol" className={`input uppercase ${errors.plate_number ? "border-danger" : ""}`} placeholder="B 1234 ABC" {...text("plate_number")} />
            <Err k="plate_number" />
          </div>
          <div className="hidden lg:block" />
          <div>
            <label className="label" htmlFor="jb">Jam berangkat</label>
            <TimeInput id="jb" value={f.departure_time} onChange={set("departure_time")} />
            <Err k="departure_time" />
          </div>
          <div>
            <label className="label" htmlFor="jk">Jam kembali</label>
            <TimeInput id="jk" value={f.return_time} onChange={set("return_time")} />
            <Err k="return_time" />
          </div>
          <div className="hidden lg:block" />
          <div>
            <label className="label" htmlFor="bb">Bensin berangkat</label>
            <input id="bb" className="input" placeholder="mis. 8 bar" {...text("fuel_departure")} />
          </div>
          <div>
            <label className="label" htmlFor="bk">Bensin kembali</label>
            <input id="bk" className="input" placeholder="mis. 6 bar" {...text("fuel_return")} />
          </div>
          <div className="hidden lg:block" />
          <div>
            <label className="label" htmlFor="kmb">KM berangkat</label>
            <input id="kmb" className={`input ${errors.km_departure ? "border-danger" : ""}`} {...kmProps("km_departure")} />
            <Err k="km_departure" />
          </div>
          <div>
            <label className="label" htmlFor="kmk">KM kembali</label>
            <input id="kmk" className={`input ${errors.km_return || kmInvalid ? "border-danger" : ""}`} {...kmProps("km_return")} />
            {kmInvalid && !errors.km_return && <p className="mt-1 text-xs text-danger">KM kembali tidak boleh lebih kecil dari KM berangkat</p>}
            <Err k="km_return" />
          </div>
          <div>
            <label className="label" htmlFor="selisih">Selisih KM (otomatis)</label>
            <input id="selisih" className="input" readOnly disabled value={diff === null || kmInvalid ? "" : num(diff)} placeholder="Dihitung otomatis" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="label" htmlFor="tujuan">Tujuan &amp; keperluan *</label>
            <textarea id="tujuan" rows={2} className={`input ${errors.destination_purpose ? "border-danger" : ""}`} {...text("destination_purpose")} />
            <Err k="destination_purpose" />
          </div>
        </div>
      </section>

      <section className="card p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">Biaya operasional</h2>
          <span className="text-sm text-slate-600">Kosong dihitung Rp 0</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {([["fuel_cost", "Bensin"], ["toll_cost", "Tol"], ["meal_cost", "U. Makan"], ["parking_cost", "Parkir"], ["other_cost", "Lain-lain"]] as const).map(([k, label]) => (
            <div key={k}>
              <label className="label" htmlFor={k}>{label}</label>
              <RupiahInput id={k} value={f[k]} onChange={set(k)} invalid={!!errors[k]} />
              <Err k={k} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded bg-brand-soft px-4 py-3">
          <span className="font-medium">Total biaya</span>
          <span className="text-lg font-semibold tabular-nums">{rupiah(total)}</span>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <button type="button" className="btn" onClick={() => router.push("/rekapan")} disabled={busy}>Batal</button>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Menyimpan…" : initial ? "Simpan perubahan" : "Simpan transaksi"}</button>
      </div>
    </form>
  );
}
