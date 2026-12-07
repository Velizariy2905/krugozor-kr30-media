import crypto from "node:crypto";
import { APP_SECRET } from "./env";

/**
 * In-memory sliding-window rate limiter. Suitable for a single Node instance.
 * For multi-instance deployments replace with a shared store (e.g. Redis) — see README.
 */
const g = globalThis as unknown as { __rl?: Map<string, number[]> };
const buckets = (g.__rl ??= new Map<string, number[]>());

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  if (process.env.DISABLE_RATE_LIMIT === "true" && process.env.NODE_ENV !== "production") return { ok: true, retryAfter: 0 };
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    buckets.set(key, arr);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - arr[0])) / 1000) };
  }
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 10000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}

export function hashIp(ip: string): string {
  return crypto.createHmac("sha256", APP_SECRET).update(ip).digest("hex").slice(0, 32);
}

export function clientIp(h: Headers): string {
  return (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "local";
}
