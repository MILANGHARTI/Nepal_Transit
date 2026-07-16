import { ButtonLink } from "@/components/ui/button-link";
import { StatusBadge } from "@/components/ui/status-badge";

type PlaceholderPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  milestone: string;
  planned: string[];
};

export function PlaceholderPage({
  eyebrow,
  title,
  description,
  milestone,
  planned,
}: PlaceholderPageProps) {
  return (
    <main id="main-content" className="min-h-[70vh]">
      <section className="page-shell section-space">
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h1 className="display-type mt-6 max-w-3xl text-5xl leading-[1.02] font-bold sm:text-6xl">
              {title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--ink-soft)]">
              {description}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href="/" variant="secondary">
                Return home
              </ButtonLink>
              <StatusBadge tone="amber">Planned for {milestone}</StatusBadge>
            </div>
          </div>
          <aside className="paper-grid rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
            <p className="text-xs font-black tracking-[0.15em] text-[var(--crimson-dark)] uppercase">
              What will be here
            </p>
            <ul className="mt-6 grid gap-4">
              {planned.map((item, index) => (
                <li
                  key={item}
                  className="flex gap-4 rounded-xl border border-[rgb(16_35_63_/_8%)] bg-white/80 p-4"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--navy)] text-xs font-black text-white">
                    {index + 1}
                  </span>
                  <span className="pt-0.5 text-sm leading-6 font-bold">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </main>
  );
}
