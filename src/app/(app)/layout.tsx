import type { ReactNode } from "react";
import { requirePage } from "@/lib/auth";
import { AppShell, type NavItem } from "@/components/AppShell";

export const dynamic = "force-dynamic";

const ROLE_LABEL = { super_admin: "Super Admin", admin_ga: "Admin GA", viewer: "Viewer" } as const;

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { profile, perms, email } = await requirePage();

  const items: NavItem[] = [
    { href: "/", label: "Dashboard" },
    { href: "/rekapan", label: "Rekapan Transaksi" },
    { href: "/riwayat-driver", label: "Riwayat Driver" },
    ...(perms.canManage ? [
      { href: "/master-driver", label: "Master Driver" },
      { href: "/master-business-unit", label: "Master Business Unit" },
    ] : []),
    ...(perms.canDelete ? [{ href: "/manajemen-riwayat", label: "Manajemen Riwayat / Database Cleanup" }] : []),
    ...(perms.isSuper ? [{ href: "/manajemen-pengguna", label: "Manajemen Pengguna" }] : []),
    { href: "/pengaturan", label: "Pengaturan" },
  ];

  return (
    <AppShell items={items} name={profile.full_name} email={email} roleLabel={ROLE_LABEL[profile.role]}>
      {children}
    </AppShell>
  );
}
