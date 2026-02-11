import type { Metadata } from "next";
import Link from "next/link";
import AutoDetectCompatibility from "@/components/auto-detect-compatibility";
import { dailyItems } from "@/lib/daily";
import { getHomepageStats, getModels, getQuantizations, getSuggestedComparisons } from "@/lib/data";

export const metadata: Metadata = {
  title: "Model Fit + Benchmark Intelligence",
  description:
    "Check hardware-model fit, compare throughput benchmarks, and browse concise daily local-LLM updates."
};
export const dynamic = "force-dynamic";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function toTitle(slug: string) {
  return slug
    .split("-")
    .map((part) => {
      if (/^\d+$/.test(part)) {
        return part;
      }

      return `${part.charAt(0).toUpperCase()}${part.slice(1)}`;
    })
    .join(" ");
}

function speedBadge(tokPerS: number) {
  if (tokPerS >= 80) {
    return { label: "Fast", className: "fast" };
  }

  if (tokPerS >= 35) {
    return { label: "Good", className: "good" };
  }

  return { label: "Okay", className: "ok" };
}

export default async function HomePage() {
  const [stats, comparisons, models, quants] = await Promise.all([
    getHomepageStats(),
    getSuggestedComparisons(),
    getModels(),
    getQuantizations()
  ]);

  const modelOptions = models.map((model) => ({
    id: model.id,
    slug: model.slug,
    name: model.name,
    provider: model.provider,
    paramsB: model.paramsB,
    context: model.context
  }));
  const modelNameBySlug = new Map(models.map((model) => [model.slug, model.name]));

  const quantOptions = quants.map((quant) => ({
    id: quant.id,
    name: quant.name,
    bits: quant.bits
  }));

  const comparisonCards = comparisons.slice(0, 3);
  const comparisonTags = ["Best for Coding", "Low RAM Option", "Fastest for RAG"];
  const dailyCards = dailyItems.slice(0, 3);

  return (
    <div className="space-y-8">
      <section className="hero-shell reveal-1 p-5 sm:p-8 lg:p-10">
        <div className="relative z-10 space-y-6">
          <div className="space-y-3 text-white">
            <p className="inline-flex rounded-full border border-sky-200 bg-[#0b3574] px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              Live Compatibility + Benchmark Utility
            </p>
            <h1 className="max-w-4xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              Can Your PC Run This Model?
            </h1>
            <p className="max-w-3xl text-base text-sky-100/95 sm:text-lg">
              Auto-detect your machine specs, estimate fit in seconds, and get compact model recommendations tuned for
              your hardware.
            </p>
          </div>

          <AutoDetectCompatibility models={modelOptions} quants={quantOptions} className="reveal-2" />

          <div className="grid gap-3 text-white sm:grid-cols-3">
            <article className="rounded-lg border border-sky-200 bg-[#0b3877] p-3">
              <p className="text-xs uppercase tracking-wide text-sky-100">Models Tracked</p>
              <p className="mt-1 text-2xl font-bold">{formatNumber(stats.modelCount)}</p>
            </article>
            <article className="rounded-lg border border-sky-200 bg-[#0b3877] p-3">
              <p className="text-xs uppercase tracking-wide text-sky-100">Hardware Profiles</p>
              <p className="mt-1 text-2xl font-bold">{formatNumber(stats.hardwareCount)}</p>
            </article>
            <article className="rounded-lg border border-sky-200 bg-[#0b3877] p-3">
              <p className="text-xs uppercase tracking-wide text-sky-100">Benchmark Rows</p>
              <p className="mt-1 text-2xl font-bold">{formatNumber(stats.benchmarkCount)}</p>
            </article>
          </div>
        </div>
      </section>

      <section className="grid gap-5 reveal-2 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-blue-900/10">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-[#07255b]">Top Benchmarks Today</h2>
            <Link href="/benchmarks" className="text-sm font-semibold text-blue-700 hover:underline">
              View all
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {stats.topBenchmarks.slice(0, 3).map((row) => {
              const badge = speedBadge(row.tokPerS);

              return (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                >
                  <div>
                    <Link href={`/models/${row.model.slug}`} className="text-sm font-semibold text-slate-900 hover:underline">
                      {row.model.name}
                    </Link>
                    <p className="text-xs text-slate-600">
                      on{" "}
                      <Link href={`/hardware/${row.hardware.slug}`} className="hover:underline">
                        {row.hardware.gpu ?? row.hardware.cpu}
                      </Link>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`speed-badge ${badge.className}`}>{badge.label}</span>
                    <span className="text-xs font-semibold text-slate-700">{row.tokPerS.toFixed(1)} tok/s</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-blue-900/10">
          <h2 className="text-2xl font-bold tracking-tight text-[#07255b]">Compare Popular Models</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {comparisonCards.map((pair, index) => (
              <Link
                key={`${pair.a}-${pair.b}`}
                href={`/compare/${pair.a}-vs-${pair.b}`}
                className="group overflow-hidden rounded-lg border border-blue-200 bg-gradient-to-br from-[#003a93] via-[#0052c7] to-[#022e79] p-3 text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <p className="text-sm font-bold">{modelNameBySlug.get(pair.a) ?? toTitle(pair.a)}</p>
                <p className="mt-1 text-xs text-blue-100">vs {modelNameBySlug.get(pair.b) ?? toTitle(pair.b)}</p>
                <p className="mt-3 text-xs font-semibold text-blue-100/95">
                  {comparisonTags[index] ?? "Balanced performance"}
                </p>
              </Link>
            ))}
          </div>
          <Link
            href={comparisonCards[0] ? `/compare/${comparisonCards[0].a}-vs-${comparisonCards[0].b}` : "/benchmarks"}
            className="mt-5 inline-flex rounded-md bg-gradient-to-b from-blue-500 to-blue-700 px-5 py-2 text-sm font-semibold text-white shadow-md transition hover:from-blue-400 hover:to-blue-600"
          >
            Compare Now
          </Link>
        </article>
      </section>

      <section className="reveal-3 rounded-2xl border border-sky-300/80 bg-gradient-to-r from-[#05347d] via-[#0c5dd0] to-[#06408f] p-8 text-center text-white shadow-xl shadow-blue-900/20">
        <h2 className="text-3xl font-extrabold tracking-tight">Will This Model Run on My PC?</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-blue-100 sm:text-base">
          Auto-detect compatibility and get practical recommendations for your exact hardware profile.
        </p>
        <Link
          href="/can-i-run"
          className="mt-5 inline-flex rounded-md border border-white/80 bg-[#0b3e8a] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f52b5]"
        >
          Get Started
        </Link>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-blue-900/10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-[#07255b]">AI News &amp; Daily TL;DR</h2>
          <Link href="/daily" className="text-sm font-semibold text-blue-700 hover:underline">
            Open daily page
          </Link>
        </div>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {dailyCards.map((item) => (
            <li key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.date}</p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-700">{item.summary}</p>
            </li>
          ))}
        </ul>
        <Link
          href="/daily"
          className="mt-5 inline-flex rounded-md bg-gradient-to-b from-blue-500 to-blue-700 px-5 py-2 text-sm font-semibold text-white shadow-md transition hover:from-blue-400 hover:to-blue-600"
        >
          Read More Updates
        </Link>
      </section>
    </div>
  );
}
