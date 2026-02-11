export type FitVerdict = "FIT" | "FIT-WITH-SWAP" | "NO-FIT";
export type SpeedTier = "Slow" | "OK" | "Fast";

export type EstimateInput = {
  paramsB: number;
  quantBits: number;
  context: number;
  hardware: {
    cpu?: string | null;
    gpu?: string | null;
    vramGb?: number | null;
    ramGb: number;
  };
};

export type EstimateResult = {
  verdict: FitVerdict;
  speedTier: SpeedTier;
  modelMemoryGb: number;
  kvCacheGb: number;
  totalRequiredGb: number;
  effectiveMemoryGb: number;
  assumptions: string[];
};

const BASE_ASSUMPTIONS = [
  "Model memory ≈ params(B) * quant(bits) / 8 with a 15% runtime overhead.",
  "KV cache overhead grows with context length and model size.",
  "Effective memory weights VRAM more heavily than RAM for generation speed.",
  "CPU-only runs can fit in RAM but are typically slower."
];

function round(num: number, digits = 2) {
  return Number(num.toFixed(digits));
}

function getSpeedTier(score: number): SpeedTier {
  if (score >= 4) {
    return "Fast";
  }

  if (score >= 2) {
    return "OK";
  }

  return "Slow";
}

export function estimateRunFit(input: EstimateInput): EstimateResult {
  const { paramsB, quantBits, context, hardware } = input;
  const vramGb = hardware.vramGb ?? 0;
  const ramGb = hardware.ramGb;

  const modelMemoryGb = paramsB * (quantBits / 8) * 1.15;
  const kvCacheGb = (context / 4096) * (paramsB / 7) * 0.35;
  const totalRequiredGb = modelMemoryGb + kvCacheGb;

  const effectiveMemoryGb = vramGb * 1 + ramGb * 0.35;

  let verdict: FitVerdict = "NO-FIT";
  if (vramGb > 0) {
    if (vramGb >= totalRequiredGb * 0.85 || effectiveMemoryGb >= totalRequiredGb * 1.1) {
      verdict = "FIT";
    } else if (effectiveMemoryGb >= totalRequiredGb * 0.8 || ramGb >= totalRequiredGb) {
      verdict = "FIT-WITH-SWAP";
    }
  } else if (ramGb >= totalRequiredGb) {
    verdict = "FIT";
  } else if (ramGb >= totalRequiredGb * 0.8) {
    verdict = "FIT-WITH-SWAP";
  }

  let score = 0;
  const cpu = (hardware.cpu ?? "").toLowerCase();
  const gpu = (hardware.gpu ?? "").toLowerCase();

  if (gpu) {
    score += 2;
  } else {
    score -= 1;
  }

  if (vramGb >= 24) {
    score += 3;
  } else if (vramGb >= 16) {
    score += 2;
  } else if (vramGb >= 10) {
    score += 1;
  }

  if (ramGb >= 64) {
    score += 1;
  } else if (ramGb < 16) {
    score -= 1;
  }

  if (
    cpu.includes("epyc") ||
    cpu.includes("threadripper") ||
    cpu.includes("ryzen 9") ||
    cpu.includes("i9") ||
    cpu.includes("m3 max") ||
    cpu.includes("m2 max")
  ) {
    score += 1;
  }

  if (paramsB > 30) {
    score -= 2;
  } else if (paramsB > 10) {
    score -= 1;
  }

  if (quantBits <= 5) {
    score += 1;
  } else if (quantBits >= 16) {
    score -= 1;
  }

  return {
    verdict,
    speedTier: getSpeedTier(score),
    modelMemoryGb: round(modelMemoryGb),
    kvCacheGb: round(kvCacheGb),
    totalRequiredGb: round(totalRequiredGb),
    effectiveMemoryGb: round(effectiveMemoryGb),
    assumptions: BASE_ASSUMPTIONS
  };
}
