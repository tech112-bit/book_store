type RateLimitConfig = {
  windowMs: number;
  max: number;
};

type RateEntry = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateEntry>();
const MAX_BUCKETS = 10_000;

function pruneExpired(now: number) {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

function enforceBucketCap() {
  if (buckets.size <= MAX_BUCKETS) {
    return;
  }

  const overflow = buckets.size - MAX_BUCKETS;
  let removed = 0;
  for (const key of buckets.keys()) {
    buckets.delete(key);
    removed += 1;
    if (removed >= overflow) {
      break;
    }
  }
}

function checkRateLimitInMemory(key: string, config: RateLimitConfig) {
  const now = Date.now();
  pruneExpired(now);
  const entry = buckets.get(key);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + config.windowMs;
    buckets.set(key, { count: 1, resetAt });
    enforceBucketCap();
    return { allowed: true, retryAfter: Math.ceil(config.windowMs / 1000) };
  }

  if (entry.count >= config.max) {
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { allowed: false, retryAfter };
  }

  entry.count += 1;
  enforceBucketCap();
  return {
    allowed: true,
    retryAfter: Math.ceil((entry.resetAt - now) / 1000),
  };
}

type RateLimitDbRow = {
  count: number;
  retry_after: number;
};

const RATE_LIMIT_KEY_MAX_LENGTH = 220;

function normalizeRateLimitKey(key: string) {
  const trimmed = key.trim();
  if (!trimmed) {
    return "rate-limit:unknown";
  }
  return trimmed.slice(0, RATE_LIMIT_KEY_MAX_LENGTH);
}

async function checkRateLimitInDb(key: string, config: RateLimitConfig) {
  const { query } = await import("@/lib/db");
  const safeWindowMs =
    Number.isFinite(config.windowMs) && config.windowMs > 0 ? Math.floor(config.windowMs) : 60_000;
  const safeMax = Number.isFinite(config.max) && config.max > 0 ? Math.floor(config.max) : 1;

  const result = await query<RateLimitDbRow>(
    `
      INSERT INTO rate_limit_buckets AS bucket (bucket_key, count, reset_at)
      VALUES ($1, 1, NOW() + ($2::bigint * interval '1 millisecond'))
      ON CONFLICT (bucket_key)
      DO UPDATE SET
        count = CASE
          WHEN bucket.reset_at <= NOW() THEN 1
          ELSE bucket.count + 1
        END,
        reset_at = CASE
          WHEN bucket.reset_at <= NOW() THEN NOW() + ($2::bigint * interval '1 millisecond')
          ELSE bucket.reset_at
        END
      RETURNING
        count,
        GREATEST(1, CEIL(EXTRACT(EPOCH FROM (reset_at - NOW()))))::int AS retry_after
    `,
    [key, safeWindowMs],
  );

  const row = result.rows[0];
  const retryAfter = Math.max(1, Number(row?.retry_after ?? Math.ceil(safeWindowMs / 1000)));

  if (Math.random() < 0.02) {
    void query(
      `
        WITH stale AS (
          SELECT bucket_key
          FROM rate_limit_buckets
          WHERE reset_at < NOW() - interval '1 day'
          ORDER BY reset_at ASC
          LIMIT 500
        )
        DELETE FROM rate_limit_buckets
        WHERE bucket_key IN (SELECT bucket_key FROM stale)
      `,
    ).catch(() => {});
  }

  return {
    allowed: Number(row?.count ?? 0) <= safeMax,
    retryAfter,
  };
}

export async function checkRateLimit(key: string, config: RateLimitConfig) {
  const safeKey = normalizeRateLimitKey(key);
  try {
    return await checkRateLimitInDb(safeKey, config);
  } catch {
    return checkRateLimitInMemory(safeKey, config);
  }
}
