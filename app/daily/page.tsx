import type { Metadata } from "next";
import { dailyItems } from "@/lib/daily";

export const metadata: Metadata = {
  title: "Daily TL;DR",
  description: "Concise daily notes on model fit and benchmark trends.",
  openGraph: {
    title: "qai88 Daily TL;DR",
    description: "Web-first daily notes. Email digest can be added later."
  }
};

export default function DailyPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Daily TL;DR</h1>
        <p className="max-w-3xl text-sm text-slate-700">
          Manual seeded notes for MVP. This page is web-first and indexable; email delivery can be layered later.
        </p>
      </header>

      <div className="space-y-4">
        {dailyItems.map((item) => (
          <article key={item.id} className="rounded-xl border border-slate-300 bg-white/90 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.date}</p>
            <h2 className="mt-1 text-xl font-semibold">{item.title}</h2>
            <p className="mt-2 text-sm text-slate-700">{item.summary}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {item.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
