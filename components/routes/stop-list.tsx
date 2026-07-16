import type { Stop } from "@/features/routes/schema";

type StopListProps = {
  stops: Stop[];
  color: string;
};

export function StopList({ stops, color }: StopListProps) {
  return (
    <ol className="relative grid gap-0" aria-label="Ordered route stops">
      {stops.map((stop, index) => (
        <li
          key={stop.id}
          className="relative flex min-h-16 gap-4 pb-5 last:pb-0"
        >
          {index < stops.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute top-7 left-[0.82rem] h-[calc(100%-0.25rem)] w-0.5 opacity-35"
              style={{ backgroundColor: color }}
            />
          ) : null}
          <span
            className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-[3px] border-white text-[0.65rem] font-black text-white shadow-sm"
            style={{ backgroundColor: color }}
          >
            {stop.order}
          </span>
          <div className="pt-0.5">
            <p className="text-sm font-black">{stop.name}</p>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Demo stop · {stop.coordinates[1].toFixed(4)},{" "}
              {stop.coordinates[0].toFixed(4)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
