import type { Metadata } from "next";
import { getHardwareProfiles, getModels, getQuantizations, getRuntimes } from "@/lib/data";

type SearchParams = Record<string, string | string[] | undefined>;

export const metadata: Metadata = {
  title: "Submit Benchmark",
  description: "Submit a benchmark row without login. Help improve model compatibility estimates for everyone."
};
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

export default async function SubmitPage({ searchParams }: { searchParams: SearchParams }) {
  const [models, quants, hardware, runtimes] = await Promise.all([
    getModels(),
    getQuantizations(),
    getHardwareProfiles(),
    getRuntimes()
  ]);

  const status = first(searchParams.status);
  const message = first(searchParams.message);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Submit Benchmark</h1>
        <p className="max-w-3xl text-sm text-slate-700">
          MVP privacy mode: no account required. Submissions are rate-limited and risk-scored; suspicious rows are
          queued for moderation before appearing on the leaderboard.
        </p>
      </header>

      {status ? (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            status === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-rose-300 bg-rose-50 text-rose-800"
          }`}
          role="status"
        >
          {message ?? (status === "ok" ? "Submission saved." : "Submission failed.")}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-300 bg-white/90 p-4">
        <form action="/api/benchmarks" method="post" className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Model</span>
            <select name="model_id" required className="rounded-md border border-slate-300 px-3 py-2">
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Quantization</span>
            <select name="quant_id" required className="rounded-md border border-slate-300 px-3 py-2">
              {quants.map((quant) => (
                <option key={quant.id} value={quant.id}>
                  {quant.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Hardware Profile</span>
            <select name="hardware_id" required className="rounded-md border border-slate-300 px-3 py-2">
              {hardware.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.slug}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Runtime</span>
            <select name="runtime_id" required className="rounded-md border border-slate-300 px-3 py-2">
              {runtimes.map((runtime) => (
                <option key={runtime.id} value={runtime.id}>
                  {runtime.name}
                  {runtime.version ? ` ${runtime.version}` : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Tokens / sec</span>
            <input
              name="tok_per_s"
              type="number"
              step="0.1"
              min="0.1"
              required
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Prompt tokens</span>
            <input
              name="prompt_tok"
              type="number"
              step="1"
              min="1"
              required
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Generated tokens</span>
            <input
              name="gen_tok"
              type="number"
              step="1"
              min="1"
              required
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Context length</span>
            <input
              name="context"
              type="number"
              step="1"
              min="256"
              required
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm md:col-span-2">
            <span className="font-medium">Notes (optional)</span>
            <textarea
              name="notes"
              rows={3}
              placeholder="Prompt style, batch size, driver/runtime details"
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="hidden" aria-hidden="true">
            <span>Website</span>
            <input name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Submit benchmark row
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
