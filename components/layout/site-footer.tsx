import Link from "next/link";

import { Brand } from "./brand";

const footerLinks = [
  { href: "/explore", label: "Explore routes" },
  { href: "/contribute", label: "Contribute" },
  { href: "/verify", label: "Verify claims" },
  { href: "/profile", label: "Profile" },
  { href: "/demo", label: "Demo" },
  { href: "/about", label: "About" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[rgb(255_255_255_/_12%)] bg-[var(--navy-deep)] text-white">
      <div className="page-shell grid gap-10 py-12 md:grid-cols-[1.2fr_0.8fr] md:py-16">
        <div>
          <div className="inline-flex rounded-xl bg-white p-3">
            <Brand />
          </div>
          <p className="mt-5 max-w-xl text-sm leading-6 text-blue-100/75">
            Community-verified public transportation information for Nepal.
            Pseudonymous by default, transparent by design.
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="mb-4 text-xs font-black tracking-[0.15em] text-blue-100/60 uppercase">
            Navigate
          </p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm font-bold">
            {footerLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-red-200">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="page-shell flex flex-col gap-3 py-5 text-xs leading-5 text-blue-100/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 MGM. Public-interest hackathon project.</p>
          <p>Devnet only · No monetary value · Not an official authority</p>
        </div>
      </div>
    </footer>
  );
}
