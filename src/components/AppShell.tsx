"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "@/app/actions/auth";

export interface NavItem { href: string; label: string }

export function AppShell({
  items, name, email, roleLabel, children,
}: { items: NavItem[]; name: string; email: string; roleLabel: string; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3" aria-label="Menu utama">
      {items.map((i) => (
        <Link key={i.href} href={i.href} onClick={() => setOpen(false)}
          className={`rounded px-3 py-2 text-sm ${active(i.href) ? "bg-white/35 text-white font-medium" : "text-white/150 hover:bg-white/10 hover:text-white"}`}
          aria-current={active(i.href) ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 bg-brand-dark text-white lg:block">
        <div className="border-b border-white/15 px-4 py-4">
          <div className="text-sm font-semibold leading-tight">Rekapan Kendaraan Operasional</div>
          <div className="text-xs text-white/70">General Affair</div>
        </div>
        {nav}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="absolute inset-0 bg-ink/40" />
          <aside className="relative h-full w-72 max-w-[85vw] overflow-y-auto bg-brand-dark text-white">
            <div className="flex items-center justify-between border-b border-white/15 px-4 py-4">
              <span className="text-sm font-semibold">Menu</span>
              <button className="text-2xl leading-none" onClick={() => setOpen(false)} aria-label="Tutup menu">×</button>
            </div>
            {nav}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-2.5">
          <button className="btn btn-sm lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">☰ Menu</button>
          <div className="hidden text-sm text-slate-600 lg:block">Sistem Rekapan Pemakaian Kendaraan Operasional</div>
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium">{name || email}</div>
              <div className="text-xs text-slate-600">{roleLabel}</div>
            </div>
            <form action={signOut}><button className="btn btn-sm" type="submit">Keluar</button></form>
          </div>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
