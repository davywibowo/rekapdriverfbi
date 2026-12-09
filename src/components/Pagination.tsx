import Link from "next/link";

export function Pagination({
  page, total, pageSize, basePath, query,
}: { page: number; total: number; pageSize: number; basePath: string; query: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const href = (p: number) => `${basePath}?${query(p)}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-sm">
      <span className="text-slate-600">Menampilkan {from}–{to} dari {total.toLocaleString("id-ID")}</span>
      <div className="flex items-center gap-1">
        {page > 1 ? <Link className="btn btn-sm" href={href(page - 1)}>Sebelumnya</Link> : <span className="btn btn-sm opacity-50">Sebelumnya</span>}
        <span className="px-2">Halaman {page} / {pages}</span>
        {page < pages ? <Link className="btn btn-sm" href={href(page + 1)}>Berikutnya</Link> : <span className="btn btn-sm opacity-50">Berikutnya</span>}
      </div>
    </div>
  );
}
