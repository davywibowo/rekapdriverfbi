import { notFound } from "next/navigation";
import { requirePage } from "@/lib/auth";
import { buOptions, driverOptions, loadMasters } from "@/lib/options";
import { PageHeader } from "@/components/PageHeader";
import { TransactionForm } from "@/components/TransactionForm";
import type { Transaction } from "@/lib/types";

export default async function EditTransactionPage({ params }: { params: { id: string } }) {
  const { supabase } = await requirePage((p) => p.canManage);
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const { data } = await supabase.from("vehicle_transactions").select("*").eq("id", params.id).maybeSingle();
  if (!data) notFound();
  const tx = data as Transaction;
  const m = await loadMasters(supabase);
  return (
    <>
      <PageHeader title="Edit transaksi" subtitle="Nama PT dan driver pada riwayat tetap sesuai saat transaksi dibuat, kecuali Anda mengganti pilihannya." />
      <TransactionForm initial={tx} drivers={driverOptions(m.drivers, true, tx.driver_id)} businessUnits={buOptions(m.businessUnits, true, tx.business_unit_id)} />
    </>
  );
}
