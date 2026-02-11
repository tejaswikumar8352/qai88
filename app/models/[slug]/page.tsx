import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllRouteSlugs, getModelBySlug, getModels } from "@/lib/data";

type Params = {
  slug: string;
};

function toDateLabel(value: Date | string) {
  return new Date(value).toISOString().slice(0, 10);
}

export async function generateStaticParams() {
  try {
    const { modelSlugs } = await getAllRouteSlugs();
    return modelSlugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const model = await getModelBySlug(params.slug);

  if (!model) {
    return {
      title: "Model Not Found"
    };
  }

  return {
    title: `${model.name} Benchmarks`,
    description: `${model.name} (${model.paramsB}B) compatibility and benchmark rows on qai88.`,
    openGraph: {
      title: `${model.name} on qai88`,
      description: `${model.provider} ${model.paramsB}B model fit and benchmark data.`
    }
  };
}

export default async function ModelPage({ params }: { params: Params }) {
  const model = await getModelBySlug(params.slug);
  if (!model) {
    notFound();
  }

  const allModels = await getModels();
  const compareCandidates = allModels.filter((item) => item.slug !== model.slug).slice(0, 4);

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-slate-300 bg-white/90 p-4">
        <h1 className="text-3xl font-semibold tracking-tight">{model.name}</h1>
        <p className="mt-2 text-sm text-slate-700">
          {model.provider} • {model.paramsB}B parameters • context {model.context.toLocaleString()} • released{" "}
          {toDateLabel(model.releaseDate)}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {model.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-teal-100 px-3 py-1 text-xs font-medium text-teal-900">
              {tag}
            </span>
          ))}
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Recent Benchmark Rows ({model.benchmarks.length})</h2>
        <div className="table-shell">
          <table className="min-w-full text-left text-sm">
            <caption className="sr-only">Benchmark rows for {model.name}</caption>
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Quant</th>
                <th className="px-3 py-2">Hardware</th>
                <th className="px-3 py-2">Runtime</th>
                <th className="px-3 py-2 text-right">tok/s</th>
                <th className="px-3 py-2 text-right">Context</th>
                <th className="px-3 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {model.benchmarks.map((row) => (
                <tr key={row.id} className="border-t border-slate-200">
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
                  <td className="px-3 py-2 text-right">{row.context}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{toDateLabel(row.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Compare with</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {compareCandidates.map((candidate) => (
            <li key={candidate.id}>
              <Link
                href={`/compare/${model.slug}-vs-${candidate.slug}`}
                className="block rounded-lg border border-slate-300 bg-white/80 p-3 text-sm font-medium transition hover:border-teal-500 hover:bg-teal-50"
              >
                {model.slug} vs {candidate.slug}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
