import type {
  RoadRoutingState,
  RoutingTravelMode,
} from "@/features/routes/routing/routing-types";

const modeLabels: Record<RoutingTravelMode, string> = {
  walking: "Walking",
  bicycle: "Bicycle",
  motorbike: "Motorbike",
  car: "Car",
};

function distanceLabel(distanceMeters: number) {
  return distanceMeters < 1_000
    ? `${Math.round(distanceMeters)} m`
    : `${(distanceMeters / 1_000).toFixed(1)} km`;
}

function durationLabel(durationSeconds: number) {
  const minutes = Math.max(1, Math.round(durationSeconds / 60));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours > 0
    ? `${hours} hr${remainder > 0 ? ` ${remainder} min` : ""}`
    : `${minutes} min`;
}

export function RouteDirectionsPanel({
  origin,
  destination,
  mode,
  routing,
  title = "Road guidance",
}: {
  origin: string;
  destination: string;
  mode: RoutingTravelMode;
  routing: RoadRoutingState;
  title?: string;
}) {
  const path = routing.path;
  const steps = path?.legs.flatMap((leg) => leg.steps) ?? [];

  return (
    <section
      aria-labelledby="road-guidance-title"
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black tracking-[0.1em] text-[var(--crimson-dark)] uppercase">
            {path?.guidanceLabel ?? title}
          </p>
          <h3 id="road-guidance-title" className="mt-2 text-lg font-black">
            Directions: {origin || "Origin"} → {destination || "Destination"}
          </h3>
        </div>
        <span className="rounded-full bg-[var(--canvas)] px-3 py-1 text-xs font-black">
          {modeLabels[mode]}
        </span>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-4 rounded-lg bg-[var(--canvas)] p-3 text-sm font-bold"
      >
        {routing.message}
      </p>

      {path ? (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-[var(--line)] p-3">
              <dt className="text-xs text-[var(--ink-soft)]">Distance</dt>
              <dd className="mt-1 font-black">
                {distanceLabel(path.distanceMeters)}
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--line)] p-3">
              <dt className="text-xs text-[var(--ink-soft)]">Estimated time</dt>
              <dd className="mt-1 font-black">
                {durationLabel(path.durationSeconds)}
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--line)] p-3">
              <dt className="text-xs text-[var(--ink-soft)]">
                Routing provider
              </dt>
              <dd className="mt-1 font-black">
                {path.provider === "fixture-osrm"
                  ? "Reviewed demo fixture"
                  : path.provider.toLocaleUpperCase("en")}
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--line)] p-3">
              <dt className="text-xs text-[var(--ink-soft)]">Route points</dt>
              <dd className="mt-1 font-black">{path.legs.length + 1}</dd>
            </div>
          </dl>

          <details
            open
            className="mt-5 rounded-lg border border-[var(--line)] p-3"
          >
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-black">
              Ordered directions
            </summary>
            {steps.length > 0 ? (
              <ol className="mt-3 grid gap-3 text-sm">
                {steps.map((step, index) => (
                  <li key={step.id} className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--navy)] text-xs font-black text-white">
                      {index + 1}
                    </span>
                    <span>
                      <span className="font-bold">{step.instruction}</span>
                      {step.distanceMeters > 0 ? (
                        <span className="mt-1 block text-xs text-[var(--ink-soft)]">
                          {distanceLabel(step.distanceMeters)}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-[var(--ink-soft)]">
                The provider returned a road path without readable steps.
              </p>
            )}
          </details>

          {path.warnings.length > 0 ? (
            <div className="mt-5 rounded-lg bg-[var(--amber-soft)] p-3 text-xs leading-5 text-amber-950">
              <strong>Guidance warnings</strong>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {path.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-4 text-xs text-[var(--ink-soft)]">
            Source: <span aria-hidden="true"> </span>
            <a
              href={path.attribution.url}
              target="_blank"
              rel="noreferrer"
              className="font-bold underline underline-offset-2"
            >
              {path.attribution.label}
            </a>
            {path.attribution.license ? ` · ${path.attribution.license}` : ""}
          </p>
        </>
      ) : null}
    </section>
  );
}
