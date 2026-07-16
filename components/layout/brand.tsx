import Link from "next/link";

export function Brand() {
  return (
    <Link
      href="/"
      aria-label="MGM home"
      className="inline-flex items-center gap-3 rounded-md"
    >
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-lg bg-[var(--crimson)] text-sm font-black tracking-[-0.08em] text-white shadow-[inset_0_-2px_0_rgb(0_0_0_/_14%)]"
      >
        M
      </span>
      <span>
        <span className="block text-base leading-none font-black tracking-[0.12em] text-[var(--ink)]">
          MGM
        </span>
        <span className="mt-1 block text-[0.62rem] leading-none font-bold tracking-[0.09em] text-[var(--ink-soft)] uppercase">
          Nepal transit commons
        </span>
      </span>
    </Link>
  );
}
