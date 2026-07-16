"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset(): void;
}) {
  useEffect(() => {
    console.error("MGM page error", error.digest ?? error.name);
  }, [error]);

  return (
    <main
      id="main-content"
      className="page-shell grid min-h-[65vh] place-items-center py-20 text-center"
    >
      <div>
        <p className="eyebrow">Temporary problem</p>
        <h1 className="display-type mt-6 text-5xl font-bold sm:text-6xl">
          This page could not be loaded.
        </h1>
        <p className="mx-auto mt-5 max-w-xl leading-7 text-[var(--ink-soft)]">
          No transaction success is being assumed. You can safely retry, or
          return to route browsing.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--crimson)] px-5 py-3 text-sm font-black text-white"
          >
            Try again
          </button>
          <a
            href="/explore"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--line)] bg-white px-5 py-3 text-sm font-black"
          >
            Browse routes
          </a>
        </div>
      </div>
    </main>
  );
}
