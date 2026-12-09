import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { ActionResult, Profile, Role } from "./types";

export interface Perms {
  isSuper: boolean;
  canManage: boolean;   // master data + transaksi (tambah/ubah)
  canExport: boolean;
  canDelete: boolean;   // permanent delete
}

export function permsOf(p: Pick<Profile, "role" | "can_export" | "can_permanent_delete">): Perms {
  const isSuper = p.role === "super_admin";
  const isAdmin = p.role === "admin_ga";
  return {
    isSuper,
    canManage: isSuper || isAdmin,
    canExport: isSuper || isAdmin || p.can_export,
    canDelete: isSuper || (isAdmin && p.can_permanent_delete),
  };
}

export async function getSession() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || !profile.is_active) return null;
  return { supabase, user, profile: profile as Profile, perms: permsOf(profile as Profile), email: user.email ?? "" };
}

/** Untuk halaman (Server Component): redirect bila tidak berhak. */
export async function requirePage(check?: (p: Perms, role: Role) => boolean) {
  const s = await getSession();
  if (!s) redirect("/login?error=nonaktif");
  if (check && !check(s.perms, s.profile.role)) redirect("/?error=akses");
  return s;
}

/** Untuk Server Action: kembalikan hasil gagal, bukan redirect. */
export async function requireAction(check?: (p: Perms, role: Role) => boolean) {
  const s = await getSession();
  if (!s) return { error: "Sesi berakhir. Silakan masuk kembali." } as const;
  if (check && !check(s.perms, s.profile.role)) return { error: "Anda tidak memiliki izin untuk tindakan ini." } as const;
  return s;
}

export function fail(error: string, fieldErrors?: Record<string, string>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

export function pgMessage(e: { code?: string; message: string }): string {
  switch (e.code) {
    case "23505": return "Data dengan kode yang sama sudah ada.";
    case "23503": return "Data masih digunakan oleh transaksi lain.";
    case "42501": return "Anda tidak memiliki izin untuk tindakan ini.";
    case "23514": return e.message.includes("violates check constraint")
      ? "Data tidak memenuhi aturan validasi (periksa KM dan biaya)."
      : e.message;
    default: return e.message;
  }
}
