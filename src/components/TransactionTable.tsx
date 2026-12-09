import Link from "next/link";
import { Empty } from "./PageHeader";
import { Pagination } from "./Pagination";
import { SortHeader } from "./SortHeader";
import { DeleteTransactionButton } from "./DeleteTransactionButton";
import { dateID, num, rupiah, timeHM } from "@/lib/format";
import { filtersToQuery, type Filters } from "@/lib/period";
import { PAGE_SIZE } from "@/lib/queries";
import type { Perms } from "@/lib/auth";
import type { Transaction } from "@/lib/types";

export function TransactionTable({
  rows, total, f, basePath, perms,
}: { rows: Transaction[]; total: number; f: Filters; basePath: string; perms: Perms }) {
  const sortQ = (sort: string, dir: string) => filtersToQuery({ ...f, sort, dir: dir as "asc" | "desc" });
  const sh = (label: string, key: string, className = "") => (
    <SortHeader label={label} sortKey={key} current={f.sort} dir={f.dir} basePath={basePath} query={sortQ} className={className} />
  );
  const num_ = "tabular-nums text-right";

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1500px] border-collapse">
          <thead>
            <tr>
              {sh("Tanggal", "tanggal")}{sh("PT", "pt")}{sh("Pemesan", "pemesan")}{sh("Driver", "driver")}{sh("No. Pol", "nopol")}
              <th className="th">Jam berangkat</th><th className="th">Jam kembali</th>
              <th className="th">Bensin berangkat</th><th className="th">Bensin kembali</th>
              <th className="th text-right">KM berangkat</th><th className="th text-right">KM kembali</th>
              {sh("Selisih KM", "km", "text-right")}
              <th className="th min-w-[240px]">Tujuan &amp; keperluan</th>
              <th className="th text-right">Bensin</th><th className="th text-right">Tol</th><th className="th text-right">U. Makan</th>
              <th className="th text-right">Parkir</th><th className="th text-right">Lain-lain</th>
              {sh("Total biaya", "biaya", "text-right")}
              <th className="th">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="hover:bg-paper">
                <td className="td whitespace-nowrap">{dateID(t.transaction_date)}</td>
                <td className="td whitespace-nowrap" title={t.business_unit_name_snapshot}>{t.business_unit_code_snapshot}</td>
                <td className="td">{t.requester || "-"}</td>
                <td className="td whitespace-nowrap">{t.driver_name_snapshot}</td>
                <td className="td whitespace-nowrap">{t.plate_number}</td>
                <td className="td">{timeHM(t.departure_time)}</td>
                <td className="td">{timeHM(t.return_time)}</td>
                <td className="td">{t.fuel_departure || "-"}</td>
                <td className="td">{t.fuel_return || "-"}</td>
                <td className={`td ${num_}`}>{num(t.km_departure)}</td>
                <td className={`td ${num_}`}>{num(t.km_return)}</td>
                <td className={`td ${num_} font-medium`}>{num(t.km_difference)}</td>
                <td className="td">{t.destination_purpose}</td>
                <td className={`td ${num_}`}>{rupiah(t.fuel_cost)}</td>
                <td className={`td ${num_}`}>{rupiah(t.toll_cost)}</td>
                <td className={`td ${num_}`}>{rupiah(t.meal_cost)}</td>
                <td className={`td ${num_}`}>{rupiah(t.parking_cost)}</td>
                <td className={`td ${num_}`}>{rupiah(t.other_cost)}</td>
                <td className={`td ${num_} font-semibold`}>{rupiah(t.total_cost)}</td>
                <td className="td whitespace-nowrap">
                  <div className="flex gap-1">
                    <Link className="btn btn-sm" href={`/rekapan/${t.id}`}>Detail</Link>
                    {perms.canManage && <Link className="btn btn-sm" href={`/rekapan/${t.id}/edit`}>Edit</Link>}
                    {perms.canDelete && <DeleteTransactionButton tx={t} />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <Empty title="Belum ada transaksi yang cocok" hint="Ubah filter atau tambahkan transaksi baru." />}
      <Pagination page={f.page} total={total} pageSize={PAGE_SIZE} basePath={basePath} query={(p) => filtersToQuery(f, { page: p })} />
    </div>
  );
}
