export function WaypointGuidanceEditor({
  pointNumber,
  value,
  onChange,
}: {
  pointNumber: number;
  value: string | null;
  onChange(value: string): void;
}) {
  return (
    <label className="basis-full text-[0.65rem] font-black tracking-[0.06em] text-[var(--ink-soft)] uppercase">
      Waypoint guidance <span className="font-normal">(optional)</span>
      <textarea
        aria-label={`Point ${pointNumber} waypoint guidance`}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={300}
        rows={2}
        placeholder="Local instruction, useful turn, boarding place, or arrival detail"
        className="mt-1 min-h-20 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-medium tracking-normal text-[var(--ink)] normal-case"
      />
      <span className="mt-1 block font-normal tracking-normal normal-case">
        Contributor note for this point · {(value ?? "").length}/300
      </span>
    </label>
  );
}
