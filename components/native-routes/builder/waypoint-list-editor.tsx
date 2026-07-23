import type { NativeRoutePoint } from "@/features/native-routes/schema";

import { WaypointGuidanceEditor } from "./waypoint-guidance-editor";

export function WaypointListEditor({
  points,
  onRename,
  onChange,
}: {
  points: NativeRoutePoint[];
  onRename(
    pointId: string,
    label: string,
    endpoint: "origin" | "destination" | null,
  ): void;
  onChange(points: NativeRoutePoint[]): void;
}) {
  return (
    <ol className="mt-5 grid gap-2" aria-label="Ordered Native Route points">
      {points.map((routePoint, index) => {
        const endpoint = index === 0 || index === points.length - 1;
        return (
          <li
            key={routePoint.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--canvas)] p-3"
          >
            <span className="grid size-7 place-items-center rounded-full bg-[var(--crimson)] text-xs font-black text-white">
              {index + 1}
            </span>
            <div className="min-w-[12rem] flex-1">
              <label className="text-[0.65rem] font-black tracking-[0.06em] text-[var(--ink-soft)] uppercase">
                Approximate address or label
                <input
                  aria-label={`Point ${index + 1} label`}
                  value={routePoint.label}
                  onChange={(event) =>
                    onRename(
                      routePoint.id,
                      event.target.value,
                      index === 0
                        ? "origin"
                        : index === points.length - 1
                          ? "destination"
                          : null,
                    )
                  }
                  className="mt-1 min-h-10 w-full min-w-0 rounded-lg border border-[var(--line)] bg-white px-3 text-sm font-medium tracking-normal text-[var(--ink)] normal-case"
                />
              </label>
              <p className="mt-1 break-all text-[0.7rem] text-[var(--ink-soft)]">
                {routePoint.coordinates[1].toFixed(6)},{" "}
                {routePoint.coordinates[0].toFixed(6)}
              </p>
            </div>
            <label className="text-[0.65rem] font-black tracking-[0.06em] text-[var(--ink-soft)] uppercase">
              Point type
              <select
                aria-label={`Point ${index + 1} type`}
                value={routePoint.behavior}
                disabled={endpoint}
                onChange={(event) =>
                  onChange(
                    points.map((candidate) =>
                      candidate.id === routePoint.id
                        ? {
                            ...candidate,
                            behavior: event.target.value as
                              "pass-through" | "stop",
                          }
                        : candidate,
                    ),
                  )
                }
                className="mt-1 min-h-10 rounded-lg border border-[var(--line)] bg-white px-2 text-xs font-bold tracking-normal text-[var(--ink)] normal-case disabled:bg-[var(--canvas)]"
              >
                <option value="pass-through">Pass-through</option>
                <option value="stop">Stop</option>
              </select>
            </label>
            {!endpoint ? (
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label={`Move ${routePoint.label} earlier`}
                  disabled={index === 1}
                  onClick={() => {
                    const next = [...points];
                    const previousPoint = next[index - 1];
                    const currentPoint = next[index];
                    if (!previousPoint || !currentPoint) return;
                    next[index - 1] = currentPoint;
                    next[index] = previousPoint;
                    onChange(next);
                  }}
                  className="min-h-10 rounded border border-[var(--line)] px-2 font-black disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move ${routePoint.label} later`}
                  disabled={index === points.length - 2}
                  onClick={() => {
                    const next = [...points];
                    const currentPoint = next[index];
                    const nextPoint = next[index + 1];
                    if (!currentPoint || !nextPoint) return;
                    next[index] = nextPoint;
                    next[index + 1] = currentPoint;
                    onChange(next);
                  }}
                  className="min-h-10 rounded border border-[var(--line)] px-2 font-black disabled:opacity-40"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange(
                      points.filter(
                        (candidate) => candidate.id !== routePoint.id,
                      ),
                    )
                  }
                  className="min-h-10 rounded border border-red-200 px-2 text-xs font-black text-red-800"
                >
                  Remove
                </button>
              </div>
            ) : (
              <span className="text-xs font-black text-[var(--ink-soft)]">
                {index === 0 ? "Origin" : "Destination"}
              </span>
            )}
            <WaypointGuidanceEditor
              pointNumber={index + 1}
              value={routePoint.guidanceNote}
              onChange={(guidanceNote) =>
                onChange(
                  points.map((candidate) =>
                    candidate.id === routePoint.id
                      ? { ...candidate, guidanceNote }
                      : candidate,
                  ),
                )
              }
            />
          </li>
        );
      })}
    </ol>
  );
}
