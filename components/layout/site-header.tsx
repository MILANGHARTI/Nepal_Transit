import Link from "next/link";

import { WalletButtonWeb } from "@/components/wallet/wallet-button.web";

import { Brand } from "./brand";

const navigation = [
  { href: "/explore", label: "Explore" },
  { href: "/contribute", label: "Contribute" },
  { href: "/verify", label: "Verify" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-[rgb(16_35_63_/_10%)] bg-[rgb(245_241_232_/_92%)] backdrop-blur-xl">
      <div className="page-shell flex min-h-[4.75rem] items-center justify-between gap-6">
        <Brand />

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-bold text-[var(--ink-soft)] transition-colors hover:bg-white/70 hover:text-[var(--ink)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block">
          <WalletButtonWeb />
        </div>

        <details className="mobile-menu relative lg:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm font-bold">
            Menu
            <span
              aria-hidden="true"
              className="text-lg leading-none transition-transform"
            >
              +
            </span>
          </summary>
          <div className="absolute top-[calc(100%+0.75rem)] right-0 w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] p-3 shadow-[var(--shadow)]">
            <nav aria-label="Mobile">
              <ul className="grid gap-1">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-lg px-3 py-3 text-sm font-bold hover:bg-[var(--canvas)]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-3 border-t border-[var(--line)] pt-3">
              <WalletButtonWeb />
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
