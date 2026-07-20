export function MapErrorState({
  title,
  detail,
  compact = false,
}: {
  title: string;
  detail: string;
  compact?: boolean;
}) {
  return (
    <div
      role="status"
      className={
        compact
          ? "mb-3 rounded-xl border border-[var(--line)] bg-[var(--amber-soft)] px-4 py-3 text-xs text-amber-950"
          : "grid min-h-[24rem] place-items-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center"
      }
    >
      <div>
        <p className="font-black">{title}</p>
        <p className="mt-1 leading-5 text-[var(--ink-soft)]">{detail}</p>
      </div>
    </div>
  );
}
