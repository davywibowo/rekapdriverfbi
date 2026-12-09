import Link from "next/link";

export function SortHeader({
  label, sortKey, current, dir, basePath, query, className = "",
}: { label: string; sortKey: string; current: string; dir: string; basePath: string; query: (sort: string, dir: string) => string; className?: string }) {
  const active = current === sortKey;
  const nextDir = active && dir === "asc" ? "desc" : "asc";
  return (
    <th className={`th ${className}`} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
      <Link href={`${basePath}?${query(sortKey, nextDir)}`} className="inline-flex items-center gap-1 hover:text-brand">
        {label}<span aria-hidden className={active ? "text-brand" : "text-slate-300"}>{active ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
      </Link>
    </th>
  );
}
