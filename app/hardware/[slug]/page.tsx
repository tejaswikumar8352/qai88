import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllRouteSlugs, getHardwareBySlug } from "@/lib/data";

type Params = {
  slug: string;
};

function toDateLabel(value: Date | string) {
  return new Date(value).toISOString().slice(0, 10);
}

export async function generateStaticParams() {
  try {
    const { hardwareSlugs } = await getAllRouteSlugs();
    return hardwareSlugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const hardware = await getHardwareBySlug(params.slug);

  if (!hardware) {
    return {
      title: "Hardware Not Found"
    };
  }

  return {
    title: `${hardware.slug} Benchmarks`,
    description: `${hardware.slug} compatibility and benchmark rows on qai88.`,
    openGraph: {
      title: `${hardware.slug} on qai88`,
      description: `See model benchmark results for ${hardware.slug}.`
    }
  };
}

export default async function HardwarePage({ params }: { params: Params }) {
  const hardware = await getHardwareBySlug(params.slug);
  if (!hardware) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-slate-300 bg-white/90 p-4">
        <h1 className="text-3xl font-semibold tracking-tight">{hardware.slug}</h1>
        <p className="mt-2 text-sm text-slate-700">
          {hardware.type} • CPU: {hardware.cpu} • GPU: {hardware.gpu ?? "None"} • RAM: {hardware.ramGb} GB • VRAM:{" "}
          {hardware.vramGb ?? 0} GB • {hardware.os}
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Recent Benchmark Rows ({hardware.benchmarks.length})</h2>
        <div className="table-shell">
          <table className="min-w-full text-left text-sm">
            <caption className="sr-only">Benchmark rows for {hardware.slug}</caption>
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2">Model</th>
                <th className="px-3 py-2">Quant</th>
                <th className="px-3 py-2">Runtime</th>
                <th className="px-3 py-2 text-right">tok/s</th>
                <th className="px-3 py-2 text-right">Context</th>
                <th className="px-3 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {hardware.benchmarks.map((row) => (
                <tr key={row.id} className="border-t border-slate-200">
                  <td className="px-3 py-2">
                    <Link href={`/models/${row.model.slug}`} className="font-medium text-teal-900 hover:underline">
                      {row.model.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{row.quant.name}</td>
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
    </div>
  );
}
