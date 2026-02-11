import { unstable_cache, revalidateTag } from "next/cache";
import type { BenchmarkModerationStatus, Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";

export type BenchmarkFilters = {
  modelSlug?: string;
  runtimeName?: string;
  hardwareSlug?: string;
};

type CachedOptions = {
  revalidate: number;
  tags?: string[];
};

async function withCache<T>(key: string[], fn: () => Promise<T>, options: CachedOptions): Promise<T> {
  return unstable_cache(fn, key, {
    revalidate: options.revalidate,
    tags: options.tags
  })();
}

function logDbFallback(scope: string, error: unknown) {
  console.error(`[data:${scope}] database fallback`, error);
}

async function safeQuery<T>(scope: string, run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run();
  } catch (error) {
    logDbFallback(scope, error);
    return fallback;
  }
}

const PUBLISHED_BENCHMARK_FILTER: Prisma.BenchmarkWhereInput = {
  moderationStatus: "PUBLISHED",
  isFlagged: false
};

export async function getModels() {
  return safeQuery(
    "getModels",
    () =>
      withCache(
        ["models-list-v1"],
        () =>
          prisma.model.findMany({
            orderBy: [{ paramsB: "asc" }, { name: "asc" }]
          }),
        { revalidate: 3600, tags: ["models"] }
      ),
    []
  );
}

export async function getModelBySlug(slug: string) {
  return safeQuery(
    `getModelBySlug:${slug}`,
    () =>
      withCache(
        [`model-${slug}-v1`],
        () =>
          prisma.model.findUnique({
            where: { slug },
            include: {
              benchmarks: {
                where: PUBLISHED_BENCHMARK_FILTER,
                orderBy: { createdAt: "desc" },
                take: 20,
                include: {
                  quant: true,
                  hardware: true,
                  runtime: true
                }
              }
            }
          }),
        { revalidate: 1800, tags: ["models", "benchmarks"] }
      ),
    null
  );
}

export async function getHardwareProfiles() {
  return safeQuery(
    "getHardwareProfiles",
    () =>
      withCache(
        ["hardware-list-v1"],
        () =>
          prisma.hardwareProfile.findMany({
            orderBy: [{ type: "asc" }, { slug: "asc" }]
          }),
        { revalidate: 3600, tags: ["hardware"] }
      ),
    []
  );
}

export async function getHardwareBySlug(slug: string) {
  return safeQuery(
    `getHardwareBySlug:${slug}`,
    () =>
      withCache(
        [`hardware-${slug}-v1`],
        () =>
          prisma.hardwareProfile.findUnique({
            where: { slug },
            include: {
              benchmarks: {
                where: PUBLISHED_BENCHMARK_FILTER,
                orderBy: { createdAt: "desc" },
                take: 20,
                include: {
                  model: true,
                  quant: true,
                  runtime: true
                }
              }
            }
          }),
        { revalidate: 1800, tags: ["hardware", "benchmarks"] }
      ),
    null
  );
}

export async function getQuantizations() {
  return safeQuery(
    "getQuantizations",
    () =>
      withCache(
        ["quantizations-v1"],
        () => prisma.quantization.findMany({ orderBy: { bits: "desc" } }),
        { revalidate: 86400, tags: ["quants"] }
      ),
    []
  );
}

export async function getRuntimes() {
  return safeQuery(
    "getRuntimes",
    () =>
      withCache(
        ["runtimes-v1"],
        () => prisma.runtime.findMany({ orderBy: [{ name: "asc" }, { version: "desc" }] }),
        { revalidate: 86400, tags: ["runtimes"] }
      ),
    []
  );
}

export async function getBenchmarks(filters: BenchmarkFilters = {}) {
  const where: Prisma.BenchmarkWhereInput = {
    ...PUBLISHED_BENCHMARK_FILTER,
    model: filters.modelSlug ? { slug: filters.modelSlug } : undefined,
    hardware: filters.hardwareSlug ? { slug: filters.hardwareSlug } : undefined,
    runtime: filters.runtimeName ? { name: filters.runtimeName } : undefined
  };

  const key = [
    "benchmarks-v1",
    filters.modelSlug ?? "all-models",
    filters.runtimeName ?? "all-runtimes",
    filters.hardwareSlug ?? "all-hardware"
  ];

  return safeQuery(
    `getBenchmarks:${key.join(":")}`,
    () =>
      withCache(
        key,
        () =>
          prisma.benchmark.findMany({
            where,
            include: {
              model: true,
              quant: true,
              hardware: true,
              runtime: true
            },
            orderBy: [{ tokPerS: "desc" }, { createdAt: "desc" }],
            take: 250
          }),
        { revalidate: 300, tags: ["benchmarks"] }
      ),
    []
  );
}

export async function getHomepageStats() {
  return safeQuery(
    "getHomepageStats",
    () =>
      withCache(
        ["homepage-stats-v1"],
        async () => {
          const [modelCount, hardwareCount, benchmarkCount, topBenchmarks] = await Promise.all([
            prisma.model.count(),
            prisma.hardwareProfile.count(),
            prisma.benchmark.count({ where: PUBLISHED_BENCHMARK_FILTER }),
            prisma.benchmark.findMany({
              where: PUBLISHED_BENCHMARK_FILTER,
              include: {
                model: true,
                quant: true,
                hardware: true,
                runtime: true
              },
              orderBy: { tokPerS: "desc" },
              take: 5
            })
          ]);

          return {
            modelCount,
            hardwareCount,
            benchmarkCount,
            topBenchmarks
          };
        },
        { revalidate: 300, tags: ["benchmarks", "models", "hardware"] }
      ),
    {
      modelCount: 0,
      hardwareCount: 0,
      benchmarkCount: 0,
      topBenchmarks: []
    }
  );
}

export async function getSuggestedComparisons(limit = 6) {
  const models = await getModels();
  const pairs: Array<{ a: string; b: string }> = [];

  for (let i = 0; i < models.length && pairs.length < limit; i += 1) {
    const a = models[i];
    if (!a) {
      continue;
    }

    for (let j = i + 1; j < models.length && pairs.length < limit; j += 1) {
      const b = models[j];
      if (!b) {
        continue;
      }

      pairs.push({ a: a.slug, b: b.slug });
    }
  }

  return pairs;
}

export async function getCompareData(slugA: string, slugB: string) {
  return safeQuery(
    `getCompareData:${slugA}:${slugB}`,
    async () => {
      const [modelA, modelB, rows] = await Promise.all([
        prisma.model.findUnique({ where: { slug: slugA } }),
        prisma.model.findUnique({ where: { slug: slugB } }),
        prisma.benchmark.findMany({
          where: {
            ...PUBLISHED_BENCHMARK_FILTER,
            model: {
              slug: {
                in: [slugA, slugB]
              }
            }
          },
          select: {
            tokPerS: true,
            model: { select: { slug: true } }
          }
        })
      ]);

      if (!modelA || !modelB) {
        return null;
      }

      const aggregate = new Map<string, { sum: number; count: number }>([
        [slugA, { sum: 0, count: 0 }],
        [slugB, { sum: 0, count: 0 }]
      ]);

      for (const row of rows) {
        const key = row.model.slug;
        const entry = aggregate.get(key);
        if (!entry) {
          continue;
        }

        entry.sum += row.tokPerS;
        entry.count += 1;
      }

      const avgA = aggregate.get(slugA);
      const avgB = aggregate.get(slugB);

      return {
        modelA,
        modelB,
        summary: {
          avgTokPerSA: avgA && avgA.count > 0 ? avgA.sum / avgA.count : 0,
          avgTokPerSB: avgB && avgB.count > 0 ? avgB.sum / avgB.count : 0,
          samplesA: avgA?.count ?? 0,
          samplesB: avgB?.count ?? 0
        }
      };
    },
    null
  );
}

export type CreateBenchmarkInput = {
  modelId: string;
  quantId: string;
  hardwareId: string;
  runtimeId: string;
  tokPerS: number;
  promptTok: number;
  genTok: number;
  context: number;
  notes?: string;
  moderationStatus?: BenchmarkModerationStatus;
  isFlagged?: boolean;
  flagReason?: string;
  submitterHash?: string;
  source?: string;
};

export async function createBenchmarkSubmission(input: CreateBenchmarkInput) {
  const created = await prisma.benchmark.create({
    data: {
      modelId: input.modelId,
      quantId: input.quantId,
      hardwareId: input.hardwareId,
      runtimeId: input.runtimeId,
      tokPerS: input.tokPerS,
      promptTok: input.promptTok,
      genTok: input.genTok,
      context: input.context,
      notes: input.notes || null,
      moderationStatus: input.moderationStatus ?? "PUBLISHED",
      isFlagged: input.isFlagged ?? false,
      flagReason: input.flagReason || null,
      submitterHash: input.submitterHash || null,
      source: input.source ?? "anonymous-mvp"
    }
  });

  revalidateTag("benchmarks");
  revalidateTag("models");
  revalidateTag("hardware");
  return created;
}

export type SubmissionReferenceIds = {
  modelId: string;
  quantId: string;
  hardwareId: string;
  runtimeId: string;
};

export async function referencesExist(ids: SubmissionReferenceIds) {
  return safeQuery(
    "referencesExist",
    async () => {
      const [model, quant, hardware, runtime] = await Promise.all([
        prisma.model.count({ where: { id: ids.modelId } }),
        prisma.quantization.count({ where: { id: ids.quantId } }),
        prisma.hardwareProfile.count({ where: { id: ids.hardwareId } }),
        prisma.runtime.count({ where: { id: ids.runtimeId } })
      ]);

      return model > 0 && quant > 0 && hardware > 0 && runtime > 0;
    },
    false
  );
}

export type DuplicateSubmissionInput = SubmissionReferenceIds & {
  tokPerS: number;
  promptTok: number;
  genTok: number;
  context: number;
  submitterHash?: string;
};

export async function hasRecentDuplicateSubmission(input: DuplicateSubmissionInput, windowHours = 24) {
  if (!input.submitterHash) {
    return false;
  }

  return safeQuery(
    "hasRecentDuplicateSubmission",
    async () => {
      const cutoff = new Date(Date.now() - windowHours * 60 * 60 * 1000);
      const tolerance = Math.max(input.tokPerS * 0.03, 0.5);

      const existing = await prisma.benchmark.findFirst({
        where: {
          modelId: input.modelId,
          quantId: input.quantId,
          hardwareId: input.hardwareId,
          runtimeId: input.runtimeId,
          promptTok: input.promptTok,
          genTok: input.genTok,
          context: input.context,
          submitterHash: input.submitterHash,
          tokPerS: {
            gte: input.tokPerS - tolerance,
            lte: input.tokPerS + tolerance
          },
          createdAt: {
            gte: cutoff
          }
        },
        select: { id: true }
      });

      return Boolean(existing);
    },
    false
  );
}

export async function getAllRouteSlugs() {
  return safeQuery(
    "getAllRouteSlugs",
    async () => {
      const [models, hardware] = await Promise.all([
        prisma.model.findMany({ select: { slug: true } }),
        prisma.hardwareProfile.findMany({ select: { slug: true } })
      ]);

      return {
        modelSlugs: models.map((item) => item.slug),
        hardwareSlugs: hardware.map((item) => item.slug)
      };
    },
    {
      modelSlugs: [],
      hardwareSlugs: []
    }
  );
}
