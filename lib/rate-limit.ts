type Bucket = {
  count: number;
  resetAt: number;
};

type RateLimitOptions = {
  windowMs: number;
  max: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: Date;
};

declare global {
  // eslint-disable-next-line no-var
  var qai88RateLimitBuckets: Map<string, Bucket> | undefined;
}

const buckets = global.qai88RateLimitBuckets ?? new Map<string, Bucket>();
if (!global.qai88RateLimitBuckets) {
  global.qai88RateLimitBuckets = buckets;
}

function checkInMemoryRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + options.windowMs;
    buckets.set(key, { count: 1, resetAt });

    return {
      allowed: true,
      limit: options.max,
      remaining: Math.max(options.max - 1, 0),
      resetAt: new Date(resetAt)
    };
  }

  if (existing.count >= options.max) {
    return {
      allowed: false,
      limit: options.max,
      remaining: 0,
      resetAt: new Date(existing.resetAt)
    };
  }

  existing.count += 1;
  buckets.set(key, existing);

  return {
    allowed: true,
    limit: options.max,
    remaining: Math.max(options.max - existing.count, 0),
    resetAt: new Date(existing.resetAt)
  };
}

async function checkUpstashRateLimit(key: string, options: RateLimitOptions): Promise<RateLimitResult | null> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!baseUrl || !token) {
    return null;
  }

  const endpoint = `${baseUrl.replace(/\/$/, "")}/pipeline`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify([
        ["INCR", key],
        ["PEXPIRE", key, String(options.windowMs), "NX"],
        ["PTTL", key]
      ])
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as Array<{ result?: number }>;
    const count = Number(payload?.[0]?.result ?? 0);
    const ttlMs = Number(payload?.[2]?.result ?? options.windowMs);

    if (!Number.isFinite(count) || count <= 0) {
      return null;
    }

    const safeTtl = Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : options.windowMs;
    const remaining = Math.max(options.max - count, 0);

    return {
      allowed: count <= options.max,
      limit: options.max,
      remaining,
      resetAt: new Date(Date.now() + safeTtl)
    };
  } catch {
    return null;
  }
}

export async function checkRateLimit(key: string, options: RateLimitOptions): Promise<RateLimitResult> {
  const remote = await checkUpstashRateLimit(key, options);
  if (remote) {
    return remote;
  }

  return checkInMemoryRateLimit(key, options);
}
