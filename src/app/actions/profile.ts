"use server";
import { fail, requireAction } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

export async function updateOwnName(name: string): Promise<ActionResult> {
  const s = await requireAction();
  if ("error" in s) return fail(s.error);
  const n = name.trim();
  if (!n || n.length > 120) return fail("Nama wajib diisi (maks. 120 karakter).");
  // RLS profiles_update hanya untuk Super Admin, jadi nama sendiri diubah lewat fungsi sempit di database.
  const { error } = await s.supabase.rpc("update_own_full_name", { p_name: n });
  if (error) return fail(error.message);
  return { ok: true, message: "Nama diperbarui" };
}

export async function changeOwnPassword(password: string): Promise<ActionResult> {
  const s = await requireAction();
  if ("error" in s) return fail(s.error);
  if (password.length < 8) return fail("Kata sandi minimal 8 karakter.");
  const { error } = await s.supabase.auth.updateUser({ password });
  if (error) return fail(error.message);
  return { ok: true, message: "Kata sandi diubah" };
}
