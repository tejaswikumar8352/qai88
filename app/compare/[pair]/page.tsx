import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompareData, getSuggestedComparisons } from "@/lib/data";

type Params = {
  pair: string;
};

export async function generateStaticParams() {
  try {
    const pairs = await getSuggestedComparisons(20);
    return pairs.map((pair) => ({ pair: `${pair.a}-vs-${pair.b}` }));
  } catch {
    return [];
  }
}

function parsePair(pair: string) {
  const [a, b] = pair.split("-vs-");
  if (!a || !b) {
    return null;
  }

  return { a, b };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const parsed = parsePair(params.pair);
  if (!parsed) {
    return { title: "Compare Models" };
  }

  return {
    title: `${parsed.a} vs ${parsed.b}`,
    description: `Side-by-side comparison of ${parsed.a} and ${parsed.b} benchmark coverage on qai88.`
  };
}

export default async function ComparePage({ params }: { params: Params }) {
  const parsed = parsePair(params.pair);
  if (!parsed) {
    notFound();
  }

  const data = await getCompareData(parsed.a, parsed.b);
  if (!data) {
    notFound();
  }

  const winner =
    data.summary.avgTokPerSA > data.summary.avgTokPerSB
      ? data.modelA.name
      : data.summary.avgTokPerSB > data.summary.avgTokPerSA
      ? data.modelB.name
      : "Tie";

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          {data.modelA.name} vs {data.modelB.name}
        </h1>
        <p className="text-sm text-slate-700">
          Compare benchmark sample coverage and average throughput from submitted rows.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-slate-300 bg-white/90 p-4">
          <h2 className="text-lg font-semibold">{data.modelA.name}</h2>
          <p className="mt-2 text-sm text-slate-700">
            {data.modelA.provider} • {data.modelA.paramsB}B • context {data.modelA.context.toLocaleString()}
          </p>
          <p className="mt-3 text-sm">
            Avg tok/s: <strong>{data.summary.avgTokPerSA.toFixed(1)}</strong> ({data.summary.samplesA} samples)
          </p>
          <div className="mt-4 flex gap-2">
            <Link
              href={`/models/${data.modelA.slug}`}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            >
              Model Page
            </Link>
            <Link
              href={`/can-i-run?model=${data.modelA.slug}&quant=q4`}
              className="rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800"
            >
              Test Fit
            </Link>
          </div>
        </article>

        <article className="rounded-xl border border-slate-300 bg-white/90 p-4">
          <h2 className="text-lg font-semibold">{data.modelB.name}</h2>
          <p className="mt-2 text-sm text-slate-700">
            {data.modelB.provider} • {data.modelB.paramsB}B • context {data.modelB.context.toLocaleString()}
          </p>
          <p className="mt-3 text-sm">
            Avg tok/s: <strong>{data.summary.avgTokPerSB.toFixed(1)}</strong> ({data.summary.samplesB} samples)
          </p>
          <div className="mt-4 flex gap-2">
            <Link
              href={`/models/${data.modelB.slug}`}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            >
              Model Page
            </Link>
            <Link
              href={`/can-i-run?model=${data.modelB.slug}&quant=q4`}
              className="rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800"
            >
              Test Fit
            </Link>
          </div>
        </article>
      </section>

      <section className="rounded-xl border border-slate-300 bg-white/90 p-4">
        <h2 className="text-lg font-semibold">Quick Take</h2>
        <p className="mt-2 text-sm text-slate-700">
          Throughput leader from current rows: <strong>{winner}</strong>. Sample sizes are currently{" "}
          {data.summary.samplesA} vs {data.summary.samplesB}; use per-hardware pages before making infra decisions.
        </p>
      </section>
    </div>
  );
}
