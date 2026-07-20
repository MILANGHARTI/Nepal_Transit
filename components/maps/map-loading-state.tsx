export function MapLoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="grid min-h-[24rem] place-items-center rounded-2xl border border-[var(--line)] bg-[#eeeae0] p-8 text-center"
    >
      <div>
        <span className="mx-auto block size-8 animate-pulse rounded-full bg-[var(--crimson)] motion-reduce:animate-none" />
        <p className="mt-4 font-black">Loading route map…</p>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Ordered route points remain available as text below the map.
        </p>
      </div>
    </div>
  );
}
