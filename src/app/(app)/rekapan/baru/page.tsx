import { requirePage } from "@/lib/auth";
import { buOptions, driverOptions, loadMasters } from "@/lib/options";
import { PageHeader } from "@/components/PageHeader";
import { TransactionForm } from "@/components/TransactionForm";

export default async function NewTransactionPage() {
  const { supabase } = await requirePage((p) => p.canManage);
  const m = await loadMasters(supabase);
  return (
    <>
      <PageHeader title="Tambah transaksi" subtitle="Catat pemakaian kendaraan operasional." />
      <TransactionForm initial={null} drivers={driverOptions(m.drivers, true)} businessUnits={buOptions(m.businessUnits, true)} />
    </>
  );
}
