/**
 * Lightweight sliding-window IP rate limiter for enquiry API endpoints.
 *
 * NOTE ON SERVERLESS ARCHITECTURE:
 * In Vercel Serverless Functions, in-memory state persists per warm instance
 * and reliably catches burst abuse and automated hammering on a single instance.
 * For distributed cross-instance persistence at higher traffic, swap the Map
 * store below for Upstash Redis / Vercel KV while preserving this exact interface.
 */

interface RateLimitEntry {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_REQUESTS = 5;

const store = new Map<string, RateLimitEntry>();

function pruneStaleEntries(now: number, windowMs: number) {
  if (store.size < 250) return;
  for (const [key, entry] of store.entries()) {
    const fresh = entry.timestamps.filter((t) => now - t < windowMs);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = fresh;
    }
  }
}

export function checkRateLimit(
  identifier: string,
  options?: { windowMs?: number; maxRequests?: number; now?: number }
): RateLimitResult {
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const now = options?.now ?? Date.now();

  pruneStaleEntries(now, windowMs);

  const entry = store.get(identifier) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(identifier, entry);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  entry.timestamps.push(now);
  store.set(identifier, entry);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

export function resetRateLimitStoreForTests(): void {
  store.clear();
}
