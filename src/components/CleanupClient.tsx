"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./Modal";
import { useToast } from "./Toast";
import { DeleteTransactionButton } from "./DeleteTransactionButton";
import { Empty } from "./PageHeader";
import { countForDelete, deleteTransactions, type DeleteCriteria } from "@/app/actions/transactions";
import { dateID, num, rupiah } from "@/lib/format";
import type { Transaction } from "@/lib/types";

type Plan = { kind: "selected" | "filter" | "all"; title: string; criteria: DeleteCriteria; count: number; phrase: string };

export function CleanupClient({
  rows, criteria, filterActive, filterTotal, allTotal, filterLabel, exportQuery,
}: {
  rows: Transaction[]; criteria: DeleteCriteria; filterActive: boolean; filterTotal: number; allTotal: number;
  filterLabel: string; exportQuery: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [plan, setPlan] = useState<Plan | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const allOnPage = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const toggleAll = () => setSel(allOnPage ? new Set() : new Set(rows.map((r) => r.id)));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  async function start(kind: Plan["kind"]) {
    const crit: DeleteCriteria = kind === "selected" ? { ids: [...sel] } : kind === "all" ? { all: true } : criteria;
    setBusy(true);
    const r = await countForDelete(kind === "all" ? { all: true } : crit);
    setBusy(false);
    if (!r.ok || !r.data) return toast("error", r.ok ? "Gagal menghitung data." : r.error);
    const title = kind === "selected" ? "Hapus transaksi terpilih" : kind === "filter" ? "Hapus semua hasil filter" : "Hapus seluruh riwayat";
    setTyped("");
    setPlan({ kind, title, criteria: crit, count: r.data.count, phrase: kind === "all" ? "HAPUS SEMUA" : "HAPUS" });
  }

  async function run() {
    if (!plan) return;
    setBusy(true);
    const r = await deleteTransactions(plan.criteria);
    setBusy(false);
    if (!r.ok) return toast("error", r.error);
    toast("success", r.message ?? "Data dihapus");
    setPlan(null); setSel(new Set());
    router.refresh();
  }

  return (
    <>
      <div className="card mb-4 grid gap-3 p-4 md:grid-cols-3">
        <div>
          <div className="text-sm font-medium">Transaksi terpilih</div>
          <p className="mb-2 text-sm text-slate-600">Centang baris pada halaman ini.</p>
          <button className="btn btn-danger" disabled={sel.size === 0 || busy} onClick={() => start("selected")}>Hapus {sel.size} terpilih</button>
        </div>
        <div>
          <div className="text-sm font-medium">Semua hasil filter</div>
          <p className="mb-2 text-sm text-slate-600">{filterActive ? `${num(filterTotal)} transaksi · ${filterLabel}` : "Pilih driver, PT, atau periode di filter."}</p>
          <button className="btn btn-danger" disabled={!filterActive || filterTotal === 0 || busy} onClick={() => start("filter")}>Hapus hasil filter</button>
        </div>
        <div>
          <div className="text-sm font-medium">Seluruh riwayat</div>
          <p className="mb-2 text-sm text-slate-600">{num(allTotal)} transaksi di database. Master driver dan Business Unit tidak ikut terhapus.</p>
          <button className="btn btn-danger" disabled={allTotal === 0 || busy} onClick={() => start("all")}>Hapus seluruh riwayat</button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-collapse">
            <thead><tr>
              <th className="th w-10"><input type="checkbox" aria-label="Pilih semua di halaman ini" checked={allOnPage} onChange={toggleAll} /></th>
              <th className="th">Tanggal</th><th className="th">PT</th><th className="th">Driver</th><th className="th">No. Pol</th>
              <th className="th min-w-[220px]">Tujuan &amp; keperluan</th><th className="th text-right">Selisih KM</th><th className="th text-right">Total biaya</th><th className="th">Aksi</th>
            </tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className={sel.has(t.id) ? "bg-danger-soft" : "hover:bg-paper"}>
                  <td className="td"><input type="checkbox" aria-label={`Pilih transaksi ${dateID(t.transaction_date)} ${t.driver_name_snapshot}`} checked={sel.has(t.id)} onChange={() => toggle(t.id)} /></td>
                  <td className="td whitespace-nowrap">{dateID(t.transaction_date)}</td>
                  <td className="td">{t.business_unit_code_snapshot}</td>
                  <td className="td">{t.driver_name_snapshot}</td>
                  <td className="td whitespace-nowrap">{t.plate_number}</td>
                  <td className="td">{t.destination_purpose}</td>
                  <td className="td text-right tabular-nums">{num(t.km_difference)}</td>
                  <td className="td text-right tabular-nums">{rupiah(t.total_cost)}</td>
                  <td className="td"><DeleteTransactionButton tx={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <Empty title="Tidak ada transaksi" hint="Tidak ada data yang cocok dengan filter ini." />}
      </div>

      <ConfirmDialog open={!!plan} onClose={() => setPlan(null)} onConfirm={run} busy={busy} danger
        title={plan?.title ?? ""} confirmLabel={`Hapus ${plan ? num(plan.count) : ""} transaksi`} disabled={typed !== plan?.phrase || plan?.count === 0}>
        {plan && (
          <div className="space-y-3 text-sm">
            <p className="text-base">Akan dihapus: <b>{num(plan.count)} transaksi</b>.</p>
            <p className="rounded border border-danger bg-danger-soft px-3 py-2 text-danger">
              Data yang dihapus permanen tidak dapat dikembalikan. Master driver dan Business Unit tetap aman.
            </p>
            <div>
              <p className="mb-1 font-medium">Cadangkan dulu (disarankan)</p>
              <div className="flex gap-2">
                <a className="btn btn-sm" href={`/api/export/excel?${exportQuery}`}>Export Excel (sesuai filter aktif)</a>
              </div>
              {plan.kind === "all" && <p className="mt-1 text-xs text-slate-600">Untuk backup seluruh riwayat, kosongkan semua filter sebelum export.</p>}
            </div>
            <div>
              <label className="label" htmlFor="confirm-phrase">Ketik <b>{plan.phrase}</b> untuk melanjutkan</label>
              <input id="confirm-phrase" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </div>
          </div>
        )}
      </ConfirmDialog>
    </>
  );
}
