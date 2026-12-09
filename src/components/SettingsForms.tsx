"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./Toast";
import { changeOwnPassword, updateOwnName } from "@/app/actions/profile";

export function SettingsForms({ name }: { name: string }) {
  const toast = useToast();
  const router = useRouter();
  const [n, setN] = useState(name);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState<"n" | "p" | null>(null);

  async function saveName() {
    setBusy("n");
    const r = await updateOwnName(n);
    setBusy(null);
    if (!r.ok) return toast("error", r.error);
    toast("success", r.message ?? "Tersimpan");
    router.refresh();
  }
  async function savePw() {
    if (pw !== pw2) return toast("error", "Konfirmasi kata sandi tidak sama.");
    setBusy("p");
    const r = await changeOwnPassword(pw);
    setBusy(null);
    if (!r.ok) return toast("error", r.error);
    toast("success", r.message ?? "Tersimpan");
    setPw(""); setPw2("");
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">Nama tampilan</h2>
        <div><label className="label" htmlFor="s-name">Nama lengkap</label>
          <input id="s-name" className="input" value={n} onChange={(e) => setN(e.target.value)} /></div>
        <button className="btn btn-primary" onClick={saveName} disabled={busy === "n"}>{busy === "n" ? "Menyimpan…" : "Simpan nama"}</button>
      </section>
      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">Ganti kata sandi</h2>
        <div><label className="label" htmlFor="s-pw">Kata sandi baru</label>
          <input id="s-pw" type="password" autoComplete="new-password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div><label className="label" htmlFor="s-pw2">Ulangi kata sandi baru</label>
          <input id="s-pw2" type="password" autoComplete="new-password" className="input" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        <button className="btn btn-primary" onClick={savePw} disabled={busy === "p" || !pw}>{busy === "p" ? "Menyimpan…" : "Ubah kata sandi"}</button>
      </section>
    </div>
  );
}
