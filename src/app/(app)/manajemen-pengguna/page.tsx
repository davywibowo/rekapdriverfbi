import { requirePage } from "@/lib/auth";
import { createAdmin } from "@/lib/supabase/server";
import { PageHeader } from "@/components/PageHeader";
import { UsersManager, type UserRow } from "@/components/UsersManager";
import type { Profile } from "@/lib/types";

export default async function UsersPage() {
  const { supabase, user } = await requirePage((p) => p.isSuper);
  const { data: profiles, error } = await supabase.from("profiles").select("*").order("created_at");
  if (error) throw new Error(error.message);

  let emails = new Map<string, { email: string; last: string | null }>();
  let adminError = "";
  try {
    const { data } = await createAdmin().auth.admin.listUsers({ page: 1, perPage: 1000 });
    emails = new Map(data.users.map((u) => [u.id, { email: u.email ?? "", last: u.last_sign_in_at ?? null }]));
  } catch (e) {
    adminError = (e as Error).message;
  }

  const rows: UserRow[] = (profiles as Profile[]).map((p) => ({
    id: p.id, email: emails.get(p.id)?.email ?? "-", full_name: p.full_name, role: p.role,
    can_export: p.can_export, can_permanent_delete: p.can_permanent_delete, is_active: p.is_active,
    created_at: p.created_at, last_sign_in_at: emails.get(p.id)?.last ?? null,
  }));

  return (
    <>
      <PageHeader title="Manajemen pengguna" subtitle="Buat akun, atur role dan izin khusus." />
      {adminError && (
        <div role="alert" className="mb-3 rounded border border-warn bg-amber-50 px-3 py-2 text-sm text-warn">
          {adminError} Email dan pembuatan akun tidak akan berfungsi sebelum variabel ini diisi.
        </div>
      )}
      <UsersManager users={rows} meId={user.id} />
    </>
  );
}
