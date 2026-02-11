import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const quantizations = [
  { name: "fp16", bits: 16 },
  { name: "q8", bits: 8 },
  { name: "q6", bits: 6 },
  { name: "q5", bits: 5 },
  { name: "q4", bits: 4 }
];

const models = [
  {
    slug: "phi-3-5-mini-3-8b",
    name: "Phi-3.5 Mini 3.8B",
    provider: "Microsoft",
    paramsB: 3.8,
    context: 128000,
    tags: ["chat", "small", "coding"],
    releaseDate: new Date("2024-08-20")
  },
  {
    slug: "qwen2-5-7b",
    name: "Qwen2.5 7B",
    provider: "Alibaba",
    paramsB: 7,
    context: 128000,
    tags: ["chat", "general"],
    releaseDate: new Date("2024-09-19")
  },
  {
    slug: "llama-3-1-8b",
    name: "Llama 3.1 8B",
    provider: "Meta",
    paramsB: 8,
    context: 128000,
    tags: ["chat", "general"],
    releaseDate: new Date("2024-07-23")
  },
  {
    slug: "gemma-2-9b",
    name: "Gemma 2 9B",
    provider: "Google",
    paramsB: 9,
    context: 8192,
    tags: ["instruction", "general"],
    releaseDate: new Date("2024-06-27")
  },
  {
    slug: "mistral-nemo-12b",
    name: "Mistral Nemo 12B",
    provider: "Mistral",
    paramsB: 12,
    context: 128000,
    tags: ["chat", "multilingual"],
    releaseDate: new Date("2024-07-18")
  },
  {
    slug: "deepseek-r1-distill-8b",
    name: "DeepSeek R1 Distill 8B",
    provider: "DeepSeek",
    paramsB: 8,
    context: 32768,
    tags: ["reasoning", "distilled"],
    releaseDate: new Date("2025-01-20")
  },
  {
    slug: "llama-3-1-70b",
    name: "Llama 3.1 70B",
    provider: "Meta",
    paramsB: 70,
    context: 128000,
    tags: ["large", "chat"],
    releaseDate: new Date("2024-07-23")
  },
  {
    slug: "qwen2-5-72b",
    name: "Qwen2.5 72B",
    provider: "Alibaba",
    paramsB: 72,
    context: 128000,
    tags: ["large", "reasoning"],
    releaseDate: new Date("2024-09-19")
  }
];

const hardwareProfiles = [
  {
    slug: "rtx-3060-12gb",
    type: "desktop",
    cpu: "Ryzen 7 5800X",
    gpu: "NVIDIA RTX 3060",
    vramGb: 12,
    ramGb: 32,
    os: "Ubuntu 22.04"
  },
  {
    slug: "rtx-4090-24gb",
    type: "desktop",
    cpu: "Ryzen 9 7950X",
    gpu: "NVIDIA RTX 4090",
    vramGb: 24,
    ramGb: 64,
    os: "Ubuntu 24.04"
  },
  {
    slug: "m2-max-64gb",
    type: "laptop",
    cpu: "Apple M2 Max",
    gpu: "Apple M2 Max GPU",
    vramGb: 38,
    ramGb: 64,
    os: "macOS 15"
  },
  {
    slug: "m2-air-24gb",
    type: "laptop",
    cpu: "Apple M2",
    gpu: "Apple M2 GPU",
    vramGb: 10,
    ramGb: 24,
    os: "macOS 15"
  },
  {
    slug: "ryzen9-cpu-only-64gb",
    type: "desktop",
    cpu: "Ryzen 9 7900",
    gpu: null,
    vramGb: null,
    ramGb: 64,
    os: "Ubuntu 22.04"
  },
  {
    slug: "a100-80gb-cloud",
    type: "server",
    cpu: "AMD EPYC 7B13",
    gpu: "NVIDIA A100",
    vramGb: 80,
    ramGb: 256,
    os: "Ubuntu 22.04"
  }
];

const runtimes = [
  { name: "ollama", version: "0.5.7" },
  { name: "llama.cpp", version: "b3700" },
  { name: "mlx", version: "0.20.1" },
  { name: "vllm", version: "0.6.4" }
];

type BenchmarkSeed = {
  modelSlug: string;
  quantName: string;
  hardwareSlug: string;
  runtimeName: string;
  runtimeVersion: string;
  tokPerS: number;
  promptTok: number;
  genTok: number;
  context: number;
  notes?: string;
  daysAgo: number;
};

const benchmarkSeeds: BenchmarkSeed[] = [
  {
    modelSlug: "llama-3-1-8b",
    quantName: "q4",
    hardwareSlug: "rtx-3060-12gb",
    runtimeName: "ollama",
    runtimeVersion: "0.5.7",
    tokPerS: 52,
    promptTok: 1200,
    genTok: 512,
    context: 8192,
    notes: "Consumer desktop baseline",
    daysAgo: 1
  },
  {
    modelSlug: "llama-3-1-8b",
    quantName: "q8",
    hardwareSlug: "rtx-3060-12gb",
    runtimeName: "ollama",
    runtimeVersion: "0.5.7",
    tokPerS: 34,
    promptTok: 1200,
    genTok: 512,
    context: 8192,
    daysAgo: 2
  },
  {
    modelSlug: "llama-3-1-8b",
    quantName: "fp16",
    hardwareSlug: "rtx-4090-24gb",
    runtimeName: "vllm",
    runtimeVersion: "0.6.4",
    tokPerS: 120,
    promptTok: 1500,
    genTok: 700,
    context: 16384,
    daysAgo: 3
  },
  {
    modelSlug: "qwen2-5-7b",
    quantName: "q4",
    hardwareSlug: "m2-max-64gb",
    runtimeName: "mlx",
    runtimeVersion: "0.20.1",
    tokPerS: 38,
    promptTok: 900,
    genTok: 400,
    context: 8192,
    daysAgo: 3
  },
  {
    modelSlug: "qwen2-5-7b",
    quantName: "q8",
    hardwareSlug: "m2-max-64gb",
    runtimeName: "mlx",
    runtimeVersion: "0.20.1",
    tokPerS: 25,
    promptTok: 900,
    genTok: 400,
    context: 8192,
    daysAgo: 4
  },
  {
    modelSlug: "mistral-nemo-12b",
    quantName: "q4",
    hardwareSlug: "rtx-4090-24gb",
    runtimeName: "llama.cpp",
    runtimeVersion: "b3700",
    tokPerS: 90,
    promptTok: 1100,
    genTok: 550,
    context: 8192,
    daysAgo: 5
  },
  {
    modelSlug: "mistral-nemo-12b",
    quantName: "q8",
    hardwareSlug: "rtx-4090-24gb",
    runtimeName: "vllm",
    runtimeVersion: "0.6.4",
    tokPerS: 76,
    promptTok: 1100,
    genTok: 550,
    context: 8192,
    daysAgo: 5
  },
  {
    modelSlug: "deepseek-r1-distill-8b",
    quantName: "q4",
    hardwareSlug: "ryzen9-cpu-only-64gb",
    runtimeName: "ollama",
    runtimeVersion: "0.5.7",
    tokPerS: 12,
    promptTok: 700,
    genTok: 300,
    context: 4096,
    notes: "CPU only",
    daysAgo: 6
  },
  {
    modelSlug: "deepseek-r1-distill-8b",
    quantName: "q4",
    hardwareSlug: "rtx-3060-12gb",
    runtimeName: "ollama",
    runtimeVersion: "0.5.7",
    tokPerS: 45,
    promptTok: 700,
    genTok: 300,
    context: 4096,
    daysAgo: 6
  },
  {
    modelSlug: "gemma-2-9b",
    quantName: "q4",
    hardwareSlug: "m2-max-64gb",
    runtimeName: "mlx",
    runtimeVersion: "0.20.1",
    tokPerS: 33,
    promptTok: 1000,
    genTok: 450,
    context: 8192,
    daysAgo: 7
  },
  {
    modelSlug: "gemma-2-9b",
    quantName: "q8",
    hardwareSlug: "m2-max-64gb",
    runtimeName: "mlx",
    runtimeVersion: "0.20.1",
    tokPerS: 22,
    promptTok: 1000,
    genTok: 450,
    context: 8192,
    daysAgo: 7
  },
  {
    modelSlug: "llama-3-1-70b",
    quantName: "q4",
    hardwareSlug: "a100-80gb-cloud",
    runtimeName: "vllm",
    runtimeVersion: "0.6.4",
    tokPerS: 72,
    promptTok: 1500,
    genTok: 800,
    context: 32768,
    daysAgo: 8
  },
  {
    modelSlug: "llama-3-1-70b",
    quantName: "q5",
    hardwareSlug: "a100-80gb-cloud",
    runtimeName: "vllm",
    runtimeVersion: "0.6.4",
    tokPerS: 60,
    promptTok: 1500,
    genTok: 800,
    context: 32768,
    daysAgo: 8
  },
  {
    modelSlug: "llama-3-1-70b",
    quantName: "q4",
    hardwareSlug: "rtx-4090-24gb",
    runtimeName: "llama.cpp",
    runtimeVersion: "b3700",
    tokPerS: 19,
    promptTok: 1200,
    genTok: 500,
    context: 8192,
    notes: "Heavy offload",
    daysAgo: 9
  },
  {
    modelSlug: "qwen2-5-72b",
    quantName: "q4",
    hardwareSlug: "a100-80gb-cloud",
    runtimeName: "vllm",
    runtimeVersion: "0.6.4",
    tokPerS: 68,
    promptTok: 1500,
    genTok: 800,
    context: 32768,
    daysAgo: 9
  },
  {
    modelSlug: "qwen2-5-72b",
    quantName: "q5",
    hardwareSlug: "a100-80gb-cloud",
    runtimeName: "vllm",
    runtimeVersion: "0.6.4",
    tokPerS: 56,
    promptTok: 1500,
    genTok: 800,
    context: 32768,
    daysAgo: 10
  },
  {
    modelSlug: "qwen2-5-72b",
    quantName: "q4",
    hardwareSlug: "rtx-4090-24gb",
    runtimeName: "llama.cpp",
    runtimeVersion: "b3700",
    tokPerS: 16,
    promptTok: 1000,
    genTok: 500,
    context: 8192,
    notes: "Mostly CPU offload",
    daysAgo: 10
  },
  {
    modelSlug: "phi-3-5-mini-3-8b",
    quantName: "q4",
    hardwareSlug: "m2-air-24gb",
    runtimeName: "mlx",
    runtimeVersion: "0.20.1",
    tokPerS: 41,
    promptTok: 600,
    genTok: 280,
    context: 4096,
    daysAgo: 11
  },
  {
    modelSlug: "phi-3-5-mini-3-8b",
    quantName: "fp16",
    hardwareSlug: "m2-air-24gb",
    runtimeName: "mlx",
    runtimeVersion: "0.20.1",
    tokPerS: 22,
    promptTok: 600,
    genTok: 280,
    context: 4096,
    daysAgo: 12
  },
  {
    modelSlug: "gemma-2-9b",
    quantName: "q4",
    hardwareSlug: "rtx-3060-12gb",
    runtimeName: "ollama",
    runtimeVersion: "0.5.7",
    tokPerS: 39,
    promptTok: 950,
    genTok: 420,
    context: 8192,
    daysAgo: 12
  }
];

async function main() {
  for (const quant of quantizations) {
    await prisma.quantization.upsert({
      where: { name: quant.name },
      create: quant,
      update: quant
    });
  }

  for (const model of models) {
    await prisma.model.upsert({
      where: { slug: model.slug },
      create: model,
      update: model
    });
  }

  for (const hardware of hardwareProfiles) {
    await prisma.hardwareProfile.upsert({
      where: { slug: hardware.slug },
      create: hardware,
      update: hardware
    });
  }

  for (const runtime of runtimes) {
    await prisma.runtime.upsert({
      where: {
        name_version: {
          name: runtime.name,
          version: runtime.version
        }
      },
      create: runtime,
      update: runtime
    });
  }

  const modelMap = new Map((await prisma.model.findMany()).map((m) => [m.slug, m.id]));
  const quantMap = new Map((await prisma.quantization.findMany()).map((q) => [q.name, q.id]));
  const hardwareMap = new Map((await prisma.hardwareProfile.findMany()).map((h) => [h.slug, h.id]));
  const runtimeMap = new Map(
    (await prisma.runtime.findMany()).map((r) => [`${r.name}@${r.version ?? ""}`, r.id])
  );

  await prisma.benchmark.deleteMany();

  for (const row of benchmarkSeeds) {
    const modelId = modelMap.get(row.modelSlug);
    const quantId = quantMap.get(row.quantName);
    const hardwareId = hardwareMap.get(row.hardwareSlug);
    const runtimeId = runtimeMap.get(`${row.runtimeName}@${row.runtimeVersion}`);

    if (!modelId || !quantId || !hardwareId || !runtimeId) {
      throw new Error(`Missing relation for benchmark seed row: ${JSON.stringify(row)}`);
    }

    await prisma.benchmark.create({
      data: {
        modelId,
        quantId,
        hardwareId,
        runtimeId,
        tokPerS: row.tokPerS,
        promptTok: row.promptTok,
        genTok: row.genTok,
        context: row.context,
        notes: row.notes,
        createdAt: new Date(Date.now() - row.daysAgo * 24 * 60 * 60 * 1000)
      }
    });
  }

  console.log(
    `Seed complete: ${models.length} models, ${hardwareProfiles.length} hardware profiles, ${benchmarkSeeds.length} benchmarks.`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
