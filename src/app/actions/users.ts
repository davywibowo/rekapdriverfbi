"use server";
import { fail, requireAction } from "@/lib/auth";
import { createAdmin } from "@/lib/supabase/server";
import { userCreateSchema, zodFieldErrors } from "@/lib/validation";
import type { ActionResult, Role } from "@/lib/types";

export async function createUser(input: unknown): Promise<ActionResult> {
  const s = await requireAction((p) => p.isSuper);
  if ("error" in s) return fail(s.error);
  const parsed = userCreateSchema.safeParse(input);
  if (!parsed.success) return fail("Periksa kembali isian Anda.", zodFieldErrors(parsed.error));
  const v = parsed.data;

  const admin = createAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: v.email, password: v.password, email_confirm: true, user_metadata: { full_name: v.full_name },
  });
  if (error || !data.user) return fail(error?.message.includes("already") ? "Email sudah terdaftar." : error?.message ?? "Gagal membuat akun.");

  // profil dibuat otomatis oleh trigger (role viewer); sesuaikan role & izin
  const { error: pErr } = await admin.from("profiles").update({
    full_name: v.full_name, role: v.role,
    can_export: v.can_export, can_permanent_delete: v.can_permanent_delete,
  }).eq("id", data.user.id);
  if (pErr) return fail(pErr.message);
  return { ok: true, message: "Akun dibuat" };
}

export async function updateUser(id: string, input: {
  full_name: string; role: Role; can_export: boolean; can_permanent_delete: boolean; is_active: boolean;
}): Promise<ActionResult> {
  const s = await requireAction((p) => p.isSuper);
  if ("error" in s) return fail(s.error);
  if (!["super_admin", "admin_ga", "viewer"].includes(input.role)) return fail("Role tidak valid.");
  if (!input.full_name.trim()) return fail("Nama wajib diisi.");
  if (id === s.user.id && (input.role !== "super_admin" || !input.is_active)) {
    return fail("Anda tidak dapat menurunkan role atau menonaktifkan akun Anda sendiri.");
  }
  // RLS: hanya Super Admin yang boleh update profiles
  const { error } = await s.supabase.from("profiles").update({
    full_name: input.full_name.trim(), role: input.role,
    can_export: input.can_export, can_permanent_delete: input.can_permanent_delete, is_active: input.is_active,
  }).eq("id", id);
  if (error) return fail(error.message);
  return { ok: true, message: "Pengguna diperbarui" };
}

export async function resetPassword(id: string, password: string): Promise<ActionResult> {
  const s = await requireAction((p) => p.isSuper);
  if ("error" in s) return fail(s.error);
  if (password.length < 8) return fail("Kata sandi minimal 8 karakter.");
  const { error } = await createAdmin().auth.admin.updateUserById(id, { password });
  if (error) return fail(error.message);
  return { ok: true, message: "Kata sandi diatur ulang" };
}
