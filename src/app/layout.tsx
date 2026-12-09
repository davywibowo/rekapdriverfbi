import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";

export const metadata: Metadata = {
  title: "Rekapan Kendaraan Operasional – General Affair",
  description: "Sistem rekapan pemakaian kendaraan operasional",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
