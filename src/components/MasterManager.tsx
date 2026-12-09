"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmDialog, Modal } from "./Modal";
import { useToast } from "./Toast";
import { saveBusinessUnit, saveDriver, setMasterStatus } from "@/app/actions/master";
import { dateTimeID } from "@/lib/format";
import type { RowStatus } from "@/lib/types";

export interface MasterRow { id: string; code: string; name: string; status: RowStatus; created_at: string; updated_at: string }
export type MasterKind = "driver" | "bu";

const COPY = {
  driver: { noun: "driver", codeLabel: "Kode driver", nameLabel: "Nama driver", add: "Tambah driver", linkLabel: "Lihat riwayat perjalanan", link: (id: string) => `/riwayat-driver?driver=${id}` },
  bu: { noun: "Business Unit", codeLabel: "Kode Business Unit", nameLabel: "Nama PT", add: "Tambah Business Unit", linkLabel: "Lihat transaksi PT ini", link: (id: string) => `/rekapan?bu=${id}` },
} as const;

export function MasterManager({ kind, rows, canManage }: { kind: MasterKind; rows: MasterRow[]; canManage: boolean }) {
  const c = COPY[kind];
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<MasterRow | "new" | null>(null);
  const [detail, setDetail] = useState<MasterRow | null>(null);
  const [toggle, setToggle] = useState<MasterRow | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  function openForm(r: MasterRow | "new") {
    setEditing(r); setErrors({});
    setCode(r === "new" ? "" : r.code); setName(r === "new" ? "" : r.name);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({});
    const id = editing === "new" || !editing ? null : editing.id;
    const res = kind === "driver"
      ? await saveDriver(id, { driver_code: code, driver_name: name })
      : await saveBusinessUnit(id, { code, name });
    setBusy(false);
    if (!res.ok) {
      const fe = res.fieldErrors ?? {};
      setErrors({ code: fe.driver_code ?? fe.code ?? "", name: fe.driver_name ?? fe.name ?? "" });
      return toast("error", res.error);
    }
    toast("success", res.message ?? "Tersimpan");
    setEditing(null);
    router.refresh();
  }

  async function doToggle() {
    if (!toggle) return;
    setBusy(true);
    const res = await setMasterStatus(kind, toggle.id, toggle.status === "active" ? "inactive" : "active");
    setBusy(false);
    if (!res.ok) return toast("error", res.error);
    toast("success", res.message ?? "Status diubah");
    setToggle(null);
    router.refresh();
  }

  return (
    <>
      {canManage && (
        <div className="mb-3 flex justify-end">
          <button className="btn btn-primary" onClick={() => openForm("new")}>{c.add}</button>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          <thead><tr>
            <th className="th">{c.codeLabel}</th><th className="th">{c.nameLabel}</th><th className="th">Status</th><th className="th">Diperbarui</th><th className="th">Aksi</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-paper">
                <td className="td font-medium">{r.code}</td>
                <td className="td">{r.name}</td>
                <td className="td">
                  <span className={`badge ${r.status === "active" ? "bg-brand-soft text-brand-dark" : "bg-slate-200 text-slate-700"}`}>
                    {r.status === "active" ? "Aktif" : "Nonaktif"}
                  </span>
                </td>
                <td className="td text-slate-600">{dateTimeID(r.updated_at)}</td>
                <td className="td">
                  <div className="flex flex-wrap gap-1">
                    <button className="btn btn-sm" onClick={() => setDetail(r)}>Detail</button>
                    {canManage && <button className="btn btn-sm" onClick={() => openForm(r)}>Edit</button>}
                    {canManage && (
                      <button className="btn btn-sm" onClick={() => setToggle(r)}>
                        {r.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="px-4 py-12 text-center">
            <p className="font-medium">Belum ada data {c.noun}</p>
            <p className="mt-1 text-sm text-slate-600">{canManage ? `Tambahkan ${c.noun} pertama dengan tombol di atas.` : "Hubungi Admin GA untuk menambahkan data."}</p>
          </div>
        )}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? c.add : `Edit ${c.noun}`}
        footer={<>
          <button className="btn" type="button" onClick={() => setEditing(null)} disabled={busy}>Batal</button>
          <button className="btn btn-primary" form="master-form" disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
        </>}>
        <form id="master-form" onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="m-code">{c.codeLabel} *</label>
            <input id="m-code" className={`input ${errors.code ? "border-danger" : ""}`} value={code} onChange={(e) => setCode(e.target.value)} />
            {errors.code && <p className="mt-1 text-xs text-danger">{errors.code}</p>}
          </div>
          <div>
            <label className="label" htmlFor="m-name">{c.nameLabel} *</label>
            <input id="m-name" className={`input ${errors.name ? "border-danger" : ""}`} value={name} onChange={(e) => setName(e.target.value)} />
            {errors.name && <p className="mt-1 text-xs text-danger">{errors.name}</p>}
          </div>
          {editing !== "new" && (
            <p className="text-xs text-slate-600">Mengubah nama tidak mengubah riwayat transaksi lama; riwayat menyimpan nama saat transaksi dibuat.</p>
          )}
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Detail ${c.noun}`}
        footer={<>
          {detail && <Link className="btn" href={c.link(detail.id)}>{c.linkLabel}</Link>}
          <button className="btn" onClick={() => setDetail(null)}>Tutup</button>
        </>}>
        {detail && (
          <dl className="grid grid-cols-[9rem_1fr] gap-y-2 text-sm">
            <dt className="text-slate-600">{c.codeLabel}</dt><dd>{detail.code}</dd>
            <dt className="text-slate-600">{c.nameLabel}</dt><dd>{detail.name}</dd>
            <dt className="text-slate-600">Status</dt><dd>{detail.status === "active" ? "Aktif" : "Nonaktif"}</dd>
            <dt className="text-slate-600">Dibuat</dt><dd>{dateTimeID(detail.created_at)}</dd>
            <dt className="text-slate-600">Diperbarui</dt><dd>{dateTimeID(detail.updated_at)}</dd>
            <dt className="text-slate-600">ID</dt><dd className="break-all text-xs">{detail.id}</dd>
          </dl>
        )}
      </Modal>

      <ConfirmDialog open={!!toggle} onClose={() => setToggle(null)} onConfirm={doToggle} busy={busy}
        title={toggle?.status === "active" ? `Nonaktifkan ${c.noun}?` : `Aktifkan ${c.noun}?`}
        confirmLabel={toggle?.status === "active" ? "Nonaktifkan" : "Aktifkan"} danger={toggle?.status === "active"}>
        {toggle?.status === "active"
          ? <p className="text-sm"><b>{toggle.name}</b> tidak akan muncul di pilihan transaksi baru. Riwayat transaksi sebelumnya tetap tersedia.</p>
          : <p className="text-sm"><b>{toggle?.name}</b> akan muncul kembali di pilihan transaksi baru.</p>}
      </ConfirmDialog>
    </>
  );
}
