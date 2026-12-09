"use client";
import { useEffect, type ReactNode } from "react";

export function Modal({
  open, onClose, title, children, footer, wide,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`card w-full ${wide ? "max-w-2xl" : "max-w-md"} shadow-lg`}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button className="rounded px-2 text-xl leading-none text-slate-500 hover:text-ink" onClick={onClose} aria-label="Tutup">×</button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-4 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, children, confirmLabel = "Ya, lanjutkan", danger, busy, disabled,
}: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; children: ReactNode;
  confirmLabel?: string; danger?: boolean; busy?: boolean; disabled?: boolean;
}) {
  return (
    <Modal
      open={open} onClose={busy ? () => {} : onClose} title={title}
      footer={
        <>
          <button className="btn" onClick={onClose} disabled={busy}>Batal</button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={busy || disabled}>
            {busy ? "Memproses…" : confirmLabel}
          </button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
