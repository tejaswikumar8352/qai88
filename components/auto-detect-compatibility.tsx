"use client";

import { useEffect, useMemo, useState } from "react";
import { estimateRunFit, type EstimateResult } from "@/lib/estimator";

type ModelLite = {
  id: string;
  slug: string;
  name: string;
  provider: string;
  paramsB: number;
  context: number;
};

type QuantLite = {
  id: string;
  name: string;
  bits: number;
};

type DeviceType = "Desktop" | "Laptop" | "Mobile";

type DetectedHardware = {
  deviceType: DeviceType;
  os: string;
  cpu: string;
  gpu: string;
  ramGb: number;
  vramGb: number;
  threads: number;
  notes: string[];
};

type Props = {
  models: ModelLite[];
  quants: QuantLite[];
  className?: string;
};

type Recommendation = {
  model: ModelLite;
  quant: QuantLite;
  estimate: EstimateResult;
};

type NavigatorWithHints = Navigator & {
  deviceMemory?: number;
};

const verdictRank: Record<EstimateResult["verdict"], number> = {
  FIT: 3,
  "FIT-WITH-SWAP": 2,
  "NO-FIT": 1
};

const speedRank: Record<EstimateResult["speedTier"], number> = {
  Fast: 3,
  OK: 2,
  Slow: 1
};

function toDisplayVerdict(verdict: EstimateResult["verdict"]) {
  if (verdict === "FIT-WITH-SWAP") {
    return "FIT WITH SWAP";
  }

  return verdict;
}

function detectDeviceType(ua: string): DeviceType {
  const lower = ua.toLowerCase();
  if (/(iphone|android|mobile|phone|ipad|tablet)/.test(lower)) {
    return "Mobile";
  }

  if (/(macintosh|mac os x)/.test(lower)) {
    return "Laptop";
  }

  return "Desktop";
}

function detectOS(ua: string): string {
  const lower = ua.toLowerCase();
  if (lower.includes("windows")) {
    return "Windows";
  }

  if (lower.includes("mac os") || lower.includes("macintosh")) {
    return "macOS";
  }

  if (lower.includes("linux")) {
    return "Linux";
  }

  if (lower.includes("android")) {
    return "Android";
  }

  if (lower.includes("iphone") || lower.includes("ipad")) {
    return "iOS";
  }

  return "Unknown OS";
}

function detectGpuRenderer(): string {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!context) {
      return "Unknown GPU";
    }
    const gl = context as WebGLRenderingContext;

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugInfo) {
      const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      if (typeof renderer === "string" && renderer.trim().length > 0) {
        return renderer.trim();
      }
    }

    const renderer = gl.getParameter(gl.RENDERER);
    if (typeof renderer === "string" && renderer.trim().length > 0) {
      return renderer.trim();
    }
  } catch (_error) {
    return "Unknown GPU";
  }

  return "Unknown GPU";
}

function normalizeRendererLabel(renderer: string) {
  return renderer
    .replace(/^ANGLE\s*\(/i, "")
    .replace(/\)\s*$/, "")
    .replace(/\s*Direct3D.*$/i, "")
    .replace(/\s*OpenGL.*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function estimateRamGb(rawMemory: number | undefined, deviceType: DeviceType, threads: number) {
  if (typeof rawMemory === "number" && Number.isFinite(rawMemory) && rawMemory > 0) {
    return Math.max(4, Math.round(rawMemory));
  }

  if (deviceType === "Mobile") {
    return 8;
  }

  if (threads >= 18) {
    return 64;
  }

  if (threads >= 10) {
    return 32;
  }

  return 16;
}

function estimateVramGb(gpu: string, ramGb: number) {
  const lookup: Array<[RegExp, number]> = [
    [/h100/i, 80],
    [/a100/i, 80],
    [/l40/i, 48],
    [/rtx[\s-]?5090/i, 32],
    [/rtx[\s-]?4090/i, 24],
    [/rtx[\s-]?4080/i, 16],
    [/rtx[\s-]?4070/i, 12],
    [/rtx[\s-]?4060/i, 8],
    [/rtx[\s-]?3090/i, 24],
    [/rtx[\s-]?3080/i, 10],
    [/rtx[\s-]?3070/i, 8],
    [/rtx[\s-]?3060/i, 12],
    [/rtx[\s-]?3050/i, 8],
    [/rx[\s-]?7900/i, 20],
    [/rx[\s-]?7800/i, 16],
    [/rx[\s-]?7700/i, 12],
    [/rx[\s-]?7600/i, 8],
    [/apple m3 max/i, 40],
    [/apple m3 pro/i, 18],
    [/apple m3/i, 10],
    [/apple m2 max/i, 38],
    [/apple m2 pro/i, 16],
    [/apple m2/i, 10],
    [/apple m1 max/i, 32],
    [/apple m1 pro/i, 16],
    [/apple m1/i, 8],
    [/intel iris|intel uhd|intel hd/i, 2]
  ];

  for (const [pattern, vram] of lookup) {
    if (pattern.test(gpu)) {
      return vram;
    }
  }

  if (/nvidia|geforce|rtx|radeon|amd/i.test(gpu)) {
    return clamp(Math.round(ramGb * 0.45), 6, 24);
  }

  if (/apple|intel|adreno|mali/i.test(gpu)) {
    return clamp(Math.round(ramGb * 0.25), 2, 16);
  }

  return clamp(Math.round(ramGb * 0.2), 2, 12);
}

function detectHardware(): DetectedHardware {
  const nav = navigator as NavigatorWithHints;
  const ua = nav.userAgent || "";
  const threads = navigator.hardwareConcurrency || 8;
  const deviceType = detectDeviceType(ua);
  const os = detectOS(ua);
  const renderer = normalizeRendererLabel(detectGpuRenderer());
  const ramGb = estimateRamGb(nav.deviceMemory, deviceType, threads);
  const gpu = renderer === "Unknown GPU" ? "Unknown GPU (browser-limited)" : renderer;
  const vramGb = estimateVramGb(gpu, ramGb);
  const cpu = os === "macOS" ? "Apple Silicon / Intel CPU (browser estimate)" : `${threads}-thread CPU (browser estimate)`;

  const notes = [
    "CPU/GPU names come from browser hints and may be partially masked.",
    "RAM uses navigator.deviceMemory when available, otherwise heuristic defaults.",
    "VRAM is estimated from detected GPU label and common market specs."
  ];

  return {
    deviceType,
    os,
    cpu,
    gpu,
    ramGb,
    vramGb,
    threads,
    notes
  };
}

function pickBestQuant(model: ModelLite, quants: QuantLite[], hardware: DetectedHardware, context: number) {
  const sorted = [...quants].sort((a, b) => b.bits - a.bits);
  const estimates = sorted.map((quant) => ({
    quant,
    estimate: estimateRunFit({
      paramsB: model.paramsB,
      quantBits: quant.bits,
      context,
      hardware: {
        cpu: hardware.cpu,
        gpu: hardware.gpu,
        vramGb: hardware.vramGb,
        ramGb: hardware.ramGb
      }
    })
  }));

  const fit = estimates.find((entry) => entry.estimate.verdict === "FIT");
  if (fit) {
    return fit;
  }

  const swap = estimates.find((entry) => entry.estimate.verdict === "FIT-WITH-SWAP");
  if (swap) {
    return swap;
  }

  return estimates[estimates.length - 1] ?? null;
}

export default function AutoDetectCompatibility({ models, quants, className = "" }: Props) {
  const [detected, setDetected] = useState<DetectedHardware | null>(null);
  const [isDetecting, setIsDetecting] = useState(true);
  const [selectedModelSlug, setSelectedModelSlug] = useState(models[0]?.slug ?? "");
  const [targetContext, setTargetContext] = useState(8192);
  const [useOverrides, setUseOverrides] = useState(false);
  const [overrideCpu, setOverrideCpu] = useState("");
  const [overrideGpu, setOverrideGpu] = useState("");
  const [overrideRam, setOverrideRam] = useState(16);
  const [overrideVram, setOverrideVram] = useState(8);

  useEffect(() => {
    if (!selectedModelSlug && models[0]?.slug) {
      setSelectedModelSlug(models[0].slug);
    }
  }, [models, selectedModelSlug]);

  const selectedModel = useMemo(() => models.find((model) => model.slug === selectedModelSlug) ?? null, [models, selectedModelSlug]);

  useEffect(() => {
    if (!selectedModel) {
      return;
    }

    const safeContext = Math.min(Math.max(2048, targetContext), selectedModel.context);
    if (safeContext !== targetContext) {
      setTargetContext(safeContext);
    }
  }, [selectedModel, targetContext]);

  useEffect(() => {
    setIsDetecting(true);
    const snapshot = detectHardware();
    setDetected(snapshot);
    setOverrideCpu(snapshot.cpu);
    setOverrideGpu(snapshot.gpu);
    setOverrideRam(snapshot.ramGb);
    setOverrideVram(snapshot.vramGb);
    setIsDetecting(false);
  }, []);

  const activeHardware = useMemo(() => {
    if (!detected && !useOverrides) {
      return null;
    }

    if (useOverrides) {
      return {
        deviceType: detected?.deviceType ?? "Desktop",
        os: detected?.os ?? "Unknown OS",
        cpu: overrideCpu,
        gpu: overrideGpu,
        ramGb: overrideRam,
        vramGb: overrideVram,
        threads: detected?.threads ?? 8,
        notes: detected?.notes ?? []
      } satisfies DetectedHardware;
    }

    return detected;
  }, [detected, overrideCpu, overrideGpu, overrideRam, overrideVram, useOverrides]);

  const selectedModelEstimate = useMemo(() => {
    if (!selectedModel || !activeHardware) {
      return null;
    }

    return pickBestQuant(selectedModel, quants, activeHardware, targetContext);
  }, [activeHardware, quants, selectedModel, targetContext]);

  const recommendations = useMemo(() => {
    if (!activeHardware) {
      return [] as Recommendation[];
    }

    const rows = models
      .map((model) => {
        const selected = pickBestQuant(model, quants, activeHardware, Math.min(targetContext, model.context));
        if (!selected) {
          return null;
        }

        return {
          model,
          quant: selected.quant,
          estimate: selected.estimate
        };
      })
      .filter((entry): entry is Recommendation => entry !== null);

    return rows.sort((a, b) => {
      const verdictDelta = verdictRank[b.estimate.verdict] - verdictRank[a.estimate.verdict];
      if (verdictDelta !== 0) {
        return verdictDelta;
      }

      const speedDelta = speedRank[b.estimate.speedTier] - speedRank[a.estimate.speedTier];
      if (speedDelta !== 0) {
        return speedDelta;
      }

      return a.model.paramsB - b.model.paramsB;
    });
  }, [activeHardware, models, quants, targetContext]);

  const compatible = recommendations.filter((entry) => entry.estimate.verdict !== "NO-FIT").slice(0, 6);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="hero-panel p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Device Type</p>
          <p className="mt-2 text-lg font-semibold text-slate-900">{activeHardware?.deviceType ?? "Detecting..."}</p>
        </div>
        <div className="hero-panel p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">System RAM</p>
          <p className="mt-2 text-lg font-semibold text-slate-900">
            {activeHardware ? `${activeHardware.ramGb} GB` : "Detecting..."}
          </p>
        </div>
        <div className="hero-panel p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">GPU (Estimated)</p>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {activeHardware ? `${activeHardware.gpu} (${activeHardware.vramGb} GB VRAM)` : "Detecting..."}
          </p>
        </div>
      </div>

      <div className="hero-panel p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-slate-700">Target Model</span>
              <select
                value={selectedModelSlug}
                onChange={(event) => setSelectedModelSlug(event.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900"
              >
                {models.map((model) => (
                  <option key={model.id} value={model.slug}>
                    {model.name} ({model.paramsB}B)
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-slate-700">Target Context</span>
              <input
                type="number"
                min={2048}
                step={1024}
                value={targetContext}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (Number.isFinite(next)) {
                    setTargetContext(next);
                  }
                }}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsDetecting(true);
              const snapshot = detectHardware();
              setDetected(snapshot);
              if (!useOverrides) {
                setOverrideCpu(snapshot.cpu);
                setOverrideGpu(snapshot.gpu);
                setOverrideRam(snapshot.ramGb);
                setOverrideVram(snapshot.vramGb);
              }
              setIsDetecting(false);
            }}
            className="rounded-md bg-gradient-to-b from-blue-500 to-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-blue-400 hover:to-blue-600"
          >
            {isDetecting ? "Detecting..." : "Check Compatibility"}
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Verdict</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {selectedModelEstimate ? toDisplayVerdict(selectedModelEstimate.estimate.verdict) : "Pending"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Speed Tier</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {selectedModelEstimate ? selectedModelEstimate.estimate.speedTier : "Pending"}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Auto Quant</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{selectedModelEstimate ? selectedModelEstimate.quant.name : "Pending"}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs uppercase tracking-wide text-slate-500">Estimated Need</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {selectedModelEstimate ? `${selectedModelEstimate.estimate.totalRequiredGb} GB` : "Pending"}
            </p>
          </div>
        </div>

        <details className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">Advanced manual overrides</summary>
          <div className="mt-3 space-y-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={useOverrides}
                onChange={(event) => setUseOverrides(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Use manual hardware values
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">CPU</span>
                <input
                  value={overrideCpu}
                  onChange={(event) => setOverrideCpu(event.target.value)}
                  disabled={!useOverrides}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">GPU</span>
                <input
                  value={overrideGpu}
                  onChange={(event) => setOverrideGpu(event.target.value)}
                  disabled={!useOverrides}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">RAM (GB)</span>
                <input
                  type="number"
                  min={4}
                  step={1}
                  value={overrideRam}
                  onChange={(event) => setOverrideRam(Math.max(4, Number(event.target.value) || 4))}
                  disabled={!useOverrides}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium text-slate-700">VRAM (GB)</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={overrideVram}
                  onChange={(event) => setOverrideVram(Math.max(0, Number(event.target.value) || 0))}
                  disabled={!useOverrides}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </label>
            </div>
          </div>
        </details>
      </div>

      <section className="hero-panel p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">Suggested compatible models</h3>
          {activeHardware ? (
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {activeHardware.os} • {activeHardware.threads} Threads
            </p>
          ) : null}
        </div>
        {compatible.length > 0 ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {compatible.map((entry) => (
              <li key={`${entry.model.slug}-${entry.quant.name}`} className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <p className="text-sm font-semibold text-slate-900">{entry.model.name}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {entry.quant.name} • {entry.model.paramsB}B • {entry.estimate.speedTier}
                </p>
                <p className="mt-2 text-xs font-semibold text-blue-900">{toDisplayVerdict(entry.estimate.verdict)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-700">
            No model reached FIT using current estimates. Reduce context, choose lower-bit quantization, or use manual overrides.
          </p>
        )}

        {activeHardware ? (
          <ul className="mt-3 space-y-1 text-xs text-slate-500">
            {activeHardware.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
