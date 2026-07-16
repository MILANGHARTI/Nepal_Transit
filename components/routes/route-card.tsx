import Link from "next/link";

import { StatusBadge } from "@/components/ui/status-badge";
import {
  formatFare,
  formatRouteStatus,
  formatVerifiedDate,
} from "@/features/routes/format";
import type { Route } from "@/features/routes/schema";

type RouteCardProps = {
  route: Route;
};

export function RouteCard({ route }: RouteCardProps) {
  const tone = route.status === "active" ? "green" : "amber";

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[var(--shadow)]">
      <div className="h-1.5" style={{ backgroundColor: route.color }} />
      <div className="p-6">
        <div className="flex items-center justify-between gap-4">
          <StatusBadge tone={tone}>
            {formatRouteStatus(route.status)}
          </StatusBadge>
          <span className="text-xs font-black tracking-[0.12em] text-[var(--ink-soft)] uppercase">
            Demo route
          </span>
        </div>

        <h2 className="mt-6 text-xl leading-7 font-black">
          <Link
            href={`/routes/${route.id}`}
            className="rounded-sm after:absolute after:inset-0"
          >
            {route.origin}
            <span aria-hidden="true" className="mx-2 text-[var(--crimson)]">
              →
            </span>
            {route.destination}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--ink-soft)]">
          {route.description}
        </p>

        <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-[var(--line)] py-4 text-sm">
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Fare</dt>
            <dd className="mt-1 font-black">{formatFare(route.fareNpr)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Journey</dt>
            <dd className="mt-1 font-black">~{route.durationMinutes} min</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Confidence</dt>
            <dd className="mt-1 font-black">{route.confidence}%</dd>
          </div>
        </dl>

        <div className="mt-5 flex items-center justify-between gap-4 text-xs text-[var(--ink-soft)]">
          <span>Checked {formatVerifiedDate(route.lastVerifiedAt)}</span>
          <span className="font-black text-[var(--navy)] group-hover:text-[var(--crimson)]">
            View details →
          </span>
        </div>
      </div>
    </article>
  );
}
