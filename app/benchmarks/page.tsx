import type { Metadata } from "next";
import Link from "next/link";
import { getBenchmarks, getHardwareProfiles, getModels, getRuntimes } from "@/lib/data";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = {
  title: "Community Benchmark Leaderboard",
  description:
    "Filter local and cloud LLM benchmark rows by model, runtime, and hardware profile. Compare token throughput and context settings.",
  openGraph: {
    title: "qai88 Benchmark Leaderboard",
    description: "Community-submitted LLM throughput rows across runtimes and hardware.",
    images: [{ url: "/benchmarks/opengraph-image" }]
  }
};

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function toDateLabel(value: Date | string) {
  return new Date(value).toISOString().slice(0, 10);
}

export default async function BenchmarksPage({ searchParams }: { searchParams: SearchParams }) {
  const modelSlug = first(searchParams.model);
  const runtimeName = first(searchParams.runtime);
  const hardwareSlug = first(searchParams.hardware);

  const [benchmarks, models, runtimes, hardwareProfiles] = await Promise.all([
    getBenchmarks({
      modelSlug: modelSlug || undefined,
      runtimeName: runtimeName || undefined,
      hardwareSlug: hardwareSlug || undefined
    }),
    getModels(),
    getRuntimes(),
    getHardwareProfiles()
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Benchmark Leaderboard</h1>
        <p className="max-w-3xl text-sm text-slate-700">
          Community-run samples ordered by tokens/sec. No account required for MVP submissions; each row is treated as
          best-effort data and should be validated for your workload. Flagged or pending rows are excluded.
        </p>
      </header>

      <section className="rounded-xl border border-slate-300 bg-white/90 p-4">
        <form action="/benchmarks" method="get" className="grid gap-4 md:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Model</span>
            <select name="model" defaultValue={modelSlug ?? ""} className="rounded-md border border-slate-300 px-3 py-2">
              <option value="">All models</option>
              {models.map((model) => (
                <option key={model.id} value={model.slug}>
                  {model.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Runtime</span>
            <select
              name="runtime"
              defaultValue={runtimeName ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            >
              <option value="">All runtimes</option>
              {runtimes.map((runtime) => (
                <option key={runtime.id} value={runtime.name}>
                  {runtime.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Hardware</span>
            <select
              name="hardware"
              defaultValue={hardwareSlug ?? ""}
              className="rounded-md border border-slate-300 px-3 py-2"
            >
              <option value="">All hardware</option>
              {hardwareProfiles.map((hardware) => (
                <option key={hardware.id} value={hardware.slug}>
                  {hardware.slug}
                </option>
              ))}
            </select>
          </label>

          <div className="md:col-span-3 flex gap-2">
            <button
              type="submit"
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Apply filters
            </button>
            <Link
              href="/benchmarks"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold transition hover:bg-slate-100"
            >
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Rows ({benchmarks.length})</h2>
        <div className="table-shell">
          <table className="min-w-full text-left text-sm">
            <caption className="sr-only">Benchmark rows</caption>
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Model</th>
                <th className="px-3 py-2">Quant</th>
                <th className="px-3 py-2">Hardware</th>
                <th className="px-3 py-2">Runtime</th>
                <th className="px-3 py-2 text-right">tok/s</th>
                <th className="px-3 py-2 text-right">Prompt</th>
                <th className="px-3 py-2 text-right">Gen</th>
                <th className="px-3 py-2 text-right">Context</th>
                <th className="px-3 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {benchmarks.map((row) => (
                <tr key={row.id} className="border-t border-slate-200 align-top">
                  <td className="px-3 py-2">
                    <Link href={`/models/${row.model.slug}`} className="font-medium text-teal-900 hover:underline">
                      {row.model.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{row.quant.name}</td>
                  <td className="px-3 py-2">
                    <Link href={`/hardware/${row.hardware.slug}`} className="hover:underline">
                      {row.hardware.gpu ?? row.hardware.cpu}
                    </Link>
                  </td>
                  <td className="px-3 py-2">
                    {row.runtime.name}
                    {row.runtime.version ? ` ${row.runtime.version}` : ""}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{row.tokPerS.toFixed(1)}</td>
                  <td className="px-3 py-2 text-right">{row.promptTok}</td>
                  <td className="px-3 py-2 text-right">{row.genTok}</td>
                  <td className="px-3 py-2 text-right">{row.context}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{toDateLabel(row.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
