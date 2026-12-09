export function ExportButtons({ query, disabled }: { query: string; disabled?: boolean }) {
  return (
    <div className="flex gap-2">
      <a className={`btn ${disabled ? "pointer-events-none opacity-50" : ""}`} href={`/api/export/excel?${query}`}>Export Excel</a>
      <a className={`btn ${disabled ? "pointer-events-none opacity-50" : ""}`} href={`/api/export/pdf?${query}`}>Export PDF</a>
    </div>
  );
}
