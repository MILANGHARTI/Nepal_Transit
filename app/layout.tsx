import type { Metadata } from "next";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { DemoProtocolProviderWeb } from "@/components/providers/demo-protocol-provider.web";
import { QueryProviderWeb } from "@/components/providers/query-provider.web";
import { SolanaWalletProviderWeb } from "@/components/wallet/wallet-provider.web";

import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";

function metadataBase() {
  try {
    const value = new URL(
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000",
    );
    if (value.protocol !== "https:" && value.protocol !== "http:") {
      throw new Error("Unsupported site URL protocol.");
    }
    return value;
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: metadataBase(),
  title: {
    default: "MGM — Know before you board",
    template: "%s · MGM",
  },
  description:
    "Community-verified routes, fares, stops, and transportation updates for Nepal.",
  applicationName: "MGM",
  keywords: [
    "Nepal public transport",
    "Kathmandu routes",
    "community verified transit",
    "Solana Devnet",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "MGM",
    title: "MGM — Know before you board",
    description:
      "Community-verified routes, fares, stops, and transportation updates for Nepal.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MGM — Know before you board",
    description:
      "Community-verified routes, fares, stops, and transportation updates for Nepal.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main-content"
          className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-bold text-white transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <QueryProviderWeb>
          <SolanaWalletProviderWeb>
            <DemoProtocolProviderWeb>
              <SiteHeader />
              {children}
              <SiteFooter />
            </DemoProtocolProviderWeb>
          </SolanaWalletProviderWeb>
        </QueryProviderWeb>
      </body>
    </html>
  );
}
