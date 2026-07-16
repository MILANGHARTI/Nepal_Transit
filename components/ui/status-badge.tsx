import type { ReactNode } from "react";

type StatusBadgeProps = {
  children: ReactNode;
  tone?: "green" | "amber" | "navy";
};

const tones = {
  green: "bg-[var(--green-soft)] text-[var(--green)]",
  amber: "bg-[var(--amber-soft)] text-[var(--amber)]",
  navy: "bg-[rgb(18_52_90_/_8%)] text-[var(--navy)]",
} as const;

export function StatusBadge({ children, tone = "navy" }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
