import { requirePage } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { SettingsForms } from "@/components/SettingsForms";

const ROLE = { super_admin: "Super Admin", admin_ga: "Admin GA", viewer: "Viewer" } as const;

export default async function SettingsPage() {
  const { profile, perms, email } = await requirePage();

  return (
    <>
      <PageHeader title="Pengaturan" subtitle="Informasi dan keamanan akun Anda." />
      <section className="card mb-4 p-4">
        <h2 className="mb-3 font-semibold">Akun</h2>
        <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
          <dt className="text-slate-600">Email</dt><dd>{email}</dd>
          <dt className="text-slate-600">Role</dt><dd>{ROLE[profile.role]}</dd>
          <dt className="text-slate-600">Kelola data</dt><dd>{perms.canManage ? "Ya" : "Tidak (hanya melihat)"}</dd>
          <dt className="text-slate-600">Export laporan</dt><dd>{perms.canExport ? "Ya" : "Tidak"}</dd>
          <dt className="text-slate-600">Hapus permanen</dt><dd>{perms.canDelete ? "Ya" : "Tidak"}</dd>
        </dl>
      </section>
      <SettingsForms name={profile.full_name} />
    </>
  );
}
