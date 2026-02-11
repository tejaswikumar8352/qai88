import type { Metadata } from "next";
import AutoDetectCompatibility from "@/components/auto-detect-compatibility";
import { estimateRunFit } from "@/lib/estimator";
import { getHardwareProfiles, getModels, getQuantizations } from "@/lib/data";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = {
  title: "Can I Run This Model?",
  description:
    "Auto-detect your machine and estimate local model fit using quantization and context length. Outputs FIT/FIT-WITH-SWAP/NO-FIT + speed tier.",
  openGraph: {
    title: "Can I Run This Model?",
    description: "Auto-detect-first hardware-to-model fit calculator with transparent assumptions."
  }
};
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function readNumber(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return parsed;
}

export default async function CanIRunPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const [models, quants, hardwareProfiles] = await Promise.all([
    getModels(),
    getQuantizations(),
    getHardwareProfiles()
  ]);

  const modelOptions = models.map((model) => ({
    id: model.id,
    slug: model.slug,
    name: model.name,
    provider: model.provider,
    paramsB: model.paramsB,
    context: model.context
  }));

  const quantOptions = quants.map((quant) => ({
    id: quant.id,
    name: quant.name,
    bits: quant.bits
  }));

  const modelSlug = first(searchParams.model) ?? models[0]?.slug;
  const quantName = first(searchParams.quant) ?? quants.find((q) => q.name === "q4")?.name ?? quants[0]?.name;
  const hardwareSlug = first(searchParams.hardware) ?? "";

  const selectedModel = models.find((m) => m.slug === modelSlug) ?? null;
  const selectedQuant = quants.find((q) => q.name === quantName) ?? null;
  const selectedHardware = hardwareProfiles.find((h) => h.slug === hardwareSlug) ?? null;

  const cpu = first(searchParams.cpu) || selectedHardware?.cpu || "";
  const gpu = first(searchParams.gpu) || selectedHardware?.gpu || "";
  const vramGb = readNumber(first(searchParams.vram_gb), selectedHardware?.vramGb ?? 0);
  const ramGb = readNumber(first(searchParams.ram_gb), selectedHardware?.ramGb ?? 16);
  const context = readNumber(first(searchParams.context), selectedModel?.context ?? 8192);
  const hasManualQuery = ["model", "quant", "hardware", "cpu", "gpu", "vram_gb", "ram_gb", "context"].some(
    (key) => first(searchParams[key]) !== undefined
  );

  const estimate =
    hasManualQuery && selectedModel && selectedQuant
      ? estimateRunFit({
          paramsB: selectedModel.paramsB,
          quantBits: selectedQuant.bits,
          context,
          hardware: {
            cpu,
            gpu,
            vramGb,
            ramGb
          }
        })
      : null;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Can I run this model?</h1>
        <p className="max-w-3xl text-sm text-slate-700 sm:text-base">
          Auto-detect mode is the default: we read browser hardware hints, estimate memory fit from model + quant, and
          recommend compatible models. Manual entry remains available for advanced use.
        </p>
      </header>

      <section className="hero-shell p-4 sm:p-6">
        <div className="relative z-10 space-y-4">
          <h2 className="text-2xl font-bold text-white">Auto detect your PC and get instant compatibility</h2>
          <AutoDetectCompatibility models={modelOptions} quants={quantOptions} />
        </div>
      </section>

      <details className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">
          Advanced fallback: manual hardware form
        </summary>
        <p className="mt-3 text-sm text-slate-700">
          Use this only if browser auto-detection misses your exact GPU/VRAM details.
        </p>
        <form action="/can-i-run" method="get" className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Model</span>
            <select name="model" defaultValue={modelSlug} className="rounded-md border border-slate-300 px-3 py-2">
              {models.map((model) => (
                <option key={model.id} value={model.slug}>
                  {model.name} ({model.paramsB}B)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Quantization</span>
            <select name="quant" defaultValue={quantName} className="rounded-md border border-slate-300 px-3 py-2">
              {quants.map((quant) => (
                <option key={quant.id} value={quant.name}>
                  {quant.name} ({quant.bits}-bit)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm md:col-span-2">
            <span className="font-medium">Hardware Preset (optional)</span>
            <select name="hardware" defaultValue={hardwareSlug} className="rounded-md border border-slate-300 px-3 py-2">
              <option value="">Custom values</option>
              {hardwareProfiles.map((hardware) => (
                <option key={hardware.id} value={hardware.slug}>
                  {hardware.slug} ({hardware.gpu ?? "CPU-only"}, RAM {hardware.ramGb} GB)
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">CPU</span>
            <input
              name="cpu"
              defaultValue={cpu}
              placeholder="Ryzen 9 7900"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">GPU</span>
            <input
              name="gpu"
              defaultValue={gpu}
              placeholder="NVIDIA RTX 4090"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">VRAM (GB)</span>
            <input
              name="vram_gb"
              type="number"
              step="0.1"
              min="0"
              defaultValue={vramGb}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">RAM (GB)</span>
            <input
              name="ram_gb"
              type="number"
              step="0.1"
              min="1"
              defaultValue={ramGb}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm md:col-span-2">
            <span className="font-medium">Target Context</span>
            <input
              name="context"
              type="number"
              min="256"
              step="256"
              defaultValue={context}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="rounded-md bg-gradient-to-b from-blue-500 to-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:from-blue-400 hover:to-blue-600"
            >
              Calculate with Manual Values
            </button>
          </div>
        </form>
      </details>

      {estimate && selectedModel && selectedQuant ? (
        <section className="space-y-3 rounded-xl border border-slate-300 bg-white p-4 shadow-sm" aria-live="polite">
          <h2 className="text-xl font-semibold">Manual Estimate Result</h2>
          <p className="text-sm text-slate-700">
            {selectedModel.name} at {selectedQuant.name} on this hardware is <strong>{estimate.verdict}</strong> with
            an expected speed tier of <strong>{estimate.speedTier}</strong>.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs uppercase text-slate-500">Model Memory</p>
              <p className="text-lg font-semibold">{estimate.modelMemoryGb} GB</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs uppercase text-slate-500">KV Cache</p>
              <p className="text-lg font-semibold">{estimate.kvCacheGb} GB</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs uppercase text-slate-500">Total Required</p>
              <p className="text-lg font-semibold">{estimate.totalRequiredGb} GB</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs uppercase text-slate-500">Effective Memory</p>
              <p className="text-lg font-semibold">{estimate.effectiveMemoryGb} GB</p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <h3 className="font-medium">Assumptions</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
              {estimate.assumptions.map((assumption) => (
                <li key={assumption}>{assumption}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}
