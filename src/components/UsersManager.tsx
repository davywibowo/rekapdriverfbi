"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";
import { useToast } from "./Toast";
import { createUser, resetPassword, updateUser } from "@/app/actions/users";
import { dateTimeID } from "@/lib/format";
import type { Role } from "@/lib/types";

export interface UserRow {
  id: string; email: string; full_name: string; role: Role; can_export: boolean; can_permanent_delete: boolean;
  is_active: boolean; created_at: string; last_sign_in_at: string | null;
}
const ROLE: Record<Role, string> = { super_admin: "Super Admin", admin_ga: "Admin GA", viewer: "Viewer" };

export function UsersManager({ users, meId }: { users: UserRow[]; meId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<"new" | "edit" | "pw" | null>(null);
  const [target, setTarget] = useState<UserRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ email: "", password: "", full_name: "", role: "viewer" as Role, can_export: false, can_permanent_delete: false, is_active: true });

  function open(m: "new" | "edit" | "pw", u?: UserRow) {
    setMode(m); setTarget(u ?? null); setErrors({});
    setForm({
      email: u?.email ?? "", password: "", full_name: u?.full_name ?? "", role: u?.role ?? "viewer",
      can_export: u?.can_export ?? false, can_permanent_delete: u?.can_permanent_delete ?? false, is_active: u?.is_active ?? true,
    });
  }

  async function save() {
    setBusy(true); setErrors({});
    const r = mode === "new"
      ? await createUser(form)
      : mode === "edit" && target
        ? await updateUser(target.id, form)
        : target ? await resetPassword(target.id, form.password) : null;
    setBusy(false);
    if (!r) return;
    if (!r.ok) { setErrors(r.fieldErrors ?? {}); return toast("error", r.error); }
    toast("success", r.message ?? "Tersimpan");
    setMode(null);
    router.refresh();
  }

  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="mt-1 text-xs text-danger">{errors[k]}</p> : null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <>
      <div className="mb-3 flex justify-end"><button className="btn btn-primary" onClick={() => open("new")}>Tambah pengguna</button></div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse">
          <thead><tr>
            <th className="th">Nama</th><th className="th">Email</th><th className="th">Role</th><th className="th">Izin khusus</th>
            <th className="th">Status</th><th className="th">Login terakhir</th><th className="th">Aksi</th>
          </tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-paper">
                <td className="td font-medium">{u.full_name || "-"}{u.id === meId && <span className="ml-2 text-xs text-slate-500">(Anda)</span>}</td>
                <td className="td">{u.email}</td>
                <td className="td">{ROLE[u.role]}</td>
                <td className="td text-sm">
                  {u.role === "super_admin" ? "Semua" : [u.can_export && u.role === "viewer" ? "Export" : "", u.can_permanent_delete && u.role === "admin_ga" ? "Hapus permanen" : ""].filter(Boolean).join(", ") || "-"}
                </td>
                <td className="td"><span className={`badge ${u.is_active ? "bg-brand-soft text-brand-dark" : "bg-slate-200 text-slate-700"}`}>{u.is_active ? "Aktif" : "Nonaktif"}</span></td>
                <td className="td text-slate-600">{u.last_sign_in_at ? dateTimeID(u.last_sign_in_at) : "Belum pernah"}</td>
                <td className="td"><div className="flex gap-1">
                  <button className="btn btn-sm" onClick={() => open("edit", u)}>Edit</button>
                  <button className="btn btn-sm" onClick={() => open("pw", u)}>Atur ulang sandi</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={mode !== null} onClose={() => setMode(null)}
        title={mode === "new" ? "Tambah pengguna" : mode === "edit" ? "Edit pengguna" : "Atur ulang kata sandi"}
        footer={<>
          <button className="btn" onClick={() => setMode(null)} disabled={busy}>Batal</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button>
        </>}>
        <div className="space-y-4">
          {mode === "pw" ? (
            <div>
              <p className="mb-3 text-sm text-slate-600">Kata sandi baru untuk <b>{target?.email}</b>.</p>
              <label className="label" htmlFor="u-pw">Kata sandi baru</label>
              <input id="u-pw" type="password" autoComplete="new-password" className="input" value={form.password} onChange={(e) => set("password", e.target.value)} />
            </div>
          ) : (
            <>
              {mode === "new" && (
                <>
                  <div><label className="label" htmlFor="u-email">Email *</label>
                    <input id="u-email" type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} /><Err k="email" /></div>
                  <div><label className="label" htmlFor="u-pass">Kata sandi awal * (min. 8 karakter)</label>
                    <input id="u-pass" type="password" autoComplete="new-password" className="input" value={form.password} onChange={(e) => set("password", e.target.value)} /><Err k="password" /></div>
                </>
              )}
              <div><label className="label" htmlFor="u-name">Nama lengkap *</label>
                <input id="u-name" className="input" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} /><Err k="full_name" /></div>
              <div><label className="label" htmlFor="u-role">Role</label>
                <select id="u-role" className="input" value={form.role} onChange={(e) => set("role", e.target.value as Role)}>
                  <option value="viewer">Viewer – hanya melihat</option>
                  <option value="admin_ga">Admin GA – kelola master dan transaksi</option>
                  <option value="super_admin">Super Admin – akses penuh</option>
                </select></div>
              {form.role === "viewer" && (
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.can_export} onChange={(e) => set("can_export", e.target.checked)} /> Boleh export Excel dan PDF</label>
              )}
              {form.role === "admin_ga" && (
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.can_permanent_delete} onChange={(e) => set("can_permanent_delete", e.target.checked)} /> Boleh menghapus transaksi secara permanen</label>
              )}
              {mode === "edit" && (
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => set("is_active", e.target.checked)} disabled={target?.id === meId} /> Akun aktif</label>
              )}
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
