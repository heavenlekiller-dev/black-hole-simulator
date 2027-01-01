export const MAX_GROK_MESSAGE_LENGTH = 800;
export const GROK_RATE_LIMIT_MAX = 15;
export const GROK_RATE_LIMIT_WINDOW_MS = 60_000;
export const GROK_UPSTREAM_TIMEOUT_MS = 15_000;

/** Bound upstream completion length (cost + response size). */
export const GROK_MAX_TOKENS = 512;

/**
 * Global upstream call caps across all clients (cost protection).
 * Counters are in-process only; they reset on deploy/restart.
 */
export const GROK_GLOBAL_HOUR_MAX = 100;
export const GROK_GLOBAL_DAY_MAX = 800;
const GROK_GLOBAL_HOUR_MS = 60 * 60 * 1000;
const GROK_GLOBAL_DAY_MS = 24 * 60 * 60 * 1000;

export const GROK_SERVICE_BUSY_FR =
  "Le service est momentanément saturé. Réessayez dans quelques instants.";
export const GROK_GENERIC_ERROR_FR =
  "Une erreur est survenue. Réessayez plus tard.";

type Bucket = { count: number; resetAt: number };

const ipBuckets = new Map<string, Bucket>();

let globalHourBucket: Bucket = { count: 0, resetAt: 0 };
let globalDayBucket: Bucket = { count: 0, resetAt: 0 };

function pruneExpiredIpBuckets(now: number) {
  if (ipBuckets.size < 500) return;
  for (const [key, bucket] of ipBuckets) {
    if (now >= bucket.resetAt) ipBuckets.delete(key);
  }
}

function refreshGlobalBucket(bucket: Bucket, windowMs: number, now: number): Bucket {
  if (now >= bucket.resetAt) {
    return { count: 0, resetAt: now + windowMs };
  }
  return bucket;
}

/**
 * Client IP for rate limiting.
 *
 * Order: platform edge headers (set only by the host/proxy) → x-real-ip →
 * rightmost x-forwarded-for entry. We avoid the leftmost XFF value because
 * clients can prepend spoofed IPs; our reverse proxy typically appends the
 * connecting address at the end (nginx-style proxy_add_x_forwarded_for).
 */
export function clientIpFromRequest(req: Request): string {
  const trusted =
    req.headers.get("fly-client-ip")?.trim() ||
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("true-client-ip")?.trim();

  if (trusted) return trusted;

  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return rightmost;
  }

  return "unknown";
}

export function checkGrokRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const now = Date.now();
  pruneExpiredIpBuckets(now);

  let bucket = ipBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + GROK_RATE_LIMIT_WINDOW_MS };
    ipBuckets.set(ip, bucket);
  }

  if (bucket.count >= GROK_RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { allowed: true };
}

/** Reserve one upstream xAI call against global hour/day caps. */
export function checkAndIncrementGlobalGrokLimit(): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const now = Date.now();
  globalHourBucket = refreshGlobalBucket(
    globalHourBucket,
    GROK_GLOBAL_HOUR_MS,
    now,
  );
  globalDayBucket = refreshGlobalBucket(globalDayBucket, GROK_GLOBAL_DAY_MS, now);

  const hourBlocked = globalHourBucket.count >= GROK_GLOBAL_HOUR_MAX;
  const dayBlocked = globalDayBucket.count >= GROK_GLOBAL_DAY_MAX;

  if (hourBlocked || dayBlocked) {
    const retryMs = Math.min(
      globalHourBucket.resetAt - now,
      globalDayBucket.resetAt - now,
    );
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil(retryMs / 1000)),
    };
  }

  globalHourBucket.count += 1;
  globalDayBucket.count += 1;
  return { allowed: true };
}