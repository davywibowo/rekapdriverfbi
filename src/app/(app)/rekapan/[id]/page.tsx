import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { DeleteTransactionButton } from "@/components/DeleteTransactionButton";
import { dateID, dateTimeID, num, rupiah, timeHM } from "@/lib/format";
import type { Transaction } from "@/lib/types";

export default async function TransactionDetailPage({ params }: { params: { id: string } }) {
  const { supabase, perms } = await requirePage();
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const { data } = await supabase.from("vehicle_transactions").select("*").eq("id", params.id).maybeSingle();
  if (!data) notFound();
  const t = data as Transaction;

  const ids = [t.created_by, t.updated_by].filter(Boolean) as string[];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
  const nameOf = (id: string | null) => (people ?? []).find((p) => p.id === id)?.full_name || "-";

  const rows: [string, string][] = [
    ["Tanggal perjalanan", dateID(t.transaction_date)],
    ["PT / Business Unit", `${t.business_unit_code_snapshot} – ${t.business_unit_name_snapshot}`],
    ["Pemesan", t.requester || "-"],
    ["Driver", t.driver_name_snapshot],
    ["No. Pol", t.plate_number],
    ["Jam berangkat", timeHM(t.departure_time)],
    ["Jam kembali", timeHM(t.return_time)],
    ["Bensin berangkat", t.fuel_departure || "-"],
    ["Bensin kembali", t.fuel_return || "-"],
    ["KM berangkat", num(t.km_departure)],
    ["KM kembali", num(t.km_return)],
    ["Selisih KM", t.km_difference === null ? "-" : `${num(t.km_difference)} km`],
    ["Tujuan & keperluan", t.destination_purpose],
  ];
  const costs: [string, number][] = [
    ["Bensin", t.fuel_cost], ["Tol", t.toll_cost], ["U. Makan", t.meal_cost], ["Parkir", t.parking_cost], ["Lain-lain", t.other_cost],
  ];

  return (
    <>
      <PageHeader title="Detail transaksi"
        actions={
          <div className="flex gap-2">
            <Link href="/rekapan" className="btn">Kembali</Link>
            {perms.canManage && <Link href={`/rekapan/${t.id}/edit`} className="btn btn-primary">Edit</Link>}
            {perms.canDelete && <DeleteTransactionButton tx={t} redirectTo="/rekapan" className="btn text-danger" />}
          </div>
        } />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Informasi perjalanan</h2>
          <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
            {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-slate-600">{k}</dt><dd>{v}</dd></div>))}
          </dl>
        </section>
        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="mb-3 font-semibold">Biaya operasional</h2>
            <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
              {costs.map(([k, v]) => (<div key={k} className="contents"><dt className="text-slate-600">{k}</dt><dd className="tabular-nums">{rupiah(v)}</dd></div>))}
              <dt className="border-t border-line pt-2 font-semibold">Total biaya</dt>
              <dd className="border-t border-line pt-2 font-semibold tabular-nums">{rupiah(t.total_cost)}</dd>
            </dl>
          </section>
          <section className="card p-4">
            <h2 className="mb-3 font-semibold">Jejak data</h2>
            <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
              <dt className="text-slate-600">Dibuat</dt><dd>{dateTimeID(t.created_at)} oleh {nameOf(t.created_by)}</dd>
              <dt className="text-slate-600">Terakhir diubah</dt><dd>{dateTimeID(t.updated_at)} oleh {nameOf(t.updated_by)}</dd>
              <dt className="text-slate-600">ID</dt><dd className="break-all text-xs">{t.id}</dd>
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
