import type { Metadata } from "next";
import Link from "next/link";
import { Sora } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://qai88.com";
const sora = Sora({ subsets: ["latin"], display: "swap", variable: "--font-sora" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "qai88 | Can I Run This Model?",
    template: "%s | qai88"
  },
  description:
    "Utility-first model fit estimator and benchmark aggregator for local and cloud inference hardware.",
  openGraph: {
    title: "qai88",
    description:
      "Find model-hardware compatibility, inspect community benchmarks, and get concise daily local-LLM updates.",
    url: siteUrl,
    siteName: "qai88",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "qai88",
    description: "Hardware to model-fit calculator + benchmark leaderboard"
  }
};

const navLinks = [
  { href: "/benchmarks", label: "Benchmarks" },
  { href: "/compare/llama-3-1-8b-vs-qwen2-5-7b", label: "Compare Models" },
  { href: "/daily", label: "Daily TL;DR" },
  { href: "/submit", label: "Submit Benchmark" },
  { href: "/can-i-run", label: "Can I Run" }
];

const quickLinks = [
  { href: "/submit", label: "Log In" },
  { href: "/can-i-run", label: "Sign Up" }
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={sora.variable}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>

        <header className="border-b border-[#14498a] bg-[#041b43]">
          <div className="mx-auto w-full max-w-6xl px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="text-4xl font-extrabold italic tracking-tight text-white sm:text-5xl">
                qai88
              </Link>
              <div className="flex items-center gap-2">
                {quickLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="rounded-md border border-sky-200/60 bg-[#0a2f67] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#1251aa]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <nav aria-label="Primary navigation" className="mt-3 flex gap-2 overflow-x-auto pb-1 text-sm font-semibold">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="whitespace-nowrap rounded-md px-2 py-1.5 text-white transition hover:bg-[#1251aa] hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8">
          {children}
        </main>

        <footer className="mt-10 border-t border-[#14498a] bg-[#041b43]">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 text-xs text-sky-100">
            qai88 does not host models or inference APIs. We provide compatibility and benchmark data only.
          </div>
        </footer>
      </body>
    </html>
  );
}
