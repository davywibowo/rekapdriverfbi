"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./Modal";
import { useToast } from "./Toast";
import { deleteTransactions } from "@/app/actions/transactions";
import { dateID, rupiah } from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function DeleteTransactionButton({
  tx, redirectTo, label = "Hapus", className = "btn btn-sm text-danger",
}: { tx: Transaction; redirectTo?: string; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function run() {
    setBusy(true);
    const r = await deleteTransactions({ ids: [tx.id] });
    setBusy(false);
    if (!r.ok) return toast("error", r.error);
    toast("success", r.message ?? "Transaksi dihapus");
    setOpen(false);
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>{label}</button>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={run} busy={busy} danger
        title="Hapus transaksi secara permanen?" confirmLabel="Hapus permanen">
        <dl className="mb-3 grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-slate-600">Tanggal</dt><dd>{dateID(tx.transaction_date)}</dd>
          <dt className="text-slate-600">PT</dt><dd>{tx.business_unit_name_snapshot}</dd>
          <dt className="text-slate-600">Driver</dt><dd>{tx.driver_name_snapshot}</dd>
          <dt className="text-slate-600">No. Pol</dt><dd>{tx.plate_number}</dd>
          <dt className="text-slate-600">Tujuan</dt><dd>{tx.destination_purpose}</dd>
          <dt className="text-slate-600">Total biaya</dt><dd>{rupiah(tx.total_cost)}</dd>
        </dl>
        <p className="rounded border border-danger bg-danger-soft px-3 py-2 text-sm text-danger">
          Data yang dihapus permanen tidak dapat dikembalikan.
        </p>
      </ConfirmDialog>
    </>
  );
}
