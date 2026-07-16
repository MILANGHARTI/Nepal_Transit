import Link from "next/link";
import type { ReactNode } from "react";

type ButtonLinkProps = {
  children: ReactNode;
  href: string;
  variant?: "primary" | "secondary" | "quiet";
  className?: string;
};

const variants = {
  primary:
    "bg-[var(--crimson)] text-white shadow-[0_10px_24px_rgb(180_35_59_/_20%)] hover:bg-[var(--crimson-dark)]",
  secondary:
    "border border-[var(--line)] bg-[var(--surface-strong)] text-[var(--ink)] hover:border-[var(--navy)] hover:bg-white",
  quiet: "text-[var(--navy)] hover:bg-[rgb(18_52_90_/_7%)]",
} as const;

export function ButtonLink({
  children,
  href,
  variant = "primary",
  className = "",
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold transition-colors ${variants[variant]} ${className}`}
    >
      {children}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
