import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Sliding-window limits on password guesses, kept in SQLite so they survive restarts.
 * Per username: stops guessing one account's password. Per IP: stops one client spraying
 * many usernames (and mass sign-ups). Only failures count for sign-in, so typing your password
 * right on the first try never costs you anything.
 */
export const LIMITS = {
  /** Failed sign-ins against one username. */
  username: { max: 5, windowMs: 60_000 },
  /** Failed sign-ins (any username), sign-ups and reset submissions from one IP. */
  ip: { max: 20, windowMs: 60_000 },
} as const;

type Limit = (typeof LIMITS)[keyof typeof LIMITS];

/** Best-effort client IP. Only trustworthy when the app sits behind a proxy that sets these headers. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || null;
}

export const usernameKey = (username: string) => `user:${username.trim().toLowerCase()}`;
export const ipKey = (ip: string) => `ip:${ip}`;

/** Seconds until another attempt is allowed under this key, or 0 if it's allowed now. */
export function retryAfter(key: string, limit: Limit) {
  const now = Date.now();
  const since = now - limit.windowMs;
  const rows = db
    .query<{ at: number }, [string, number, number]>("SELECT at FROM auth_attempts WHERE key = ? AND at > ? ORDER BY at DESC LIMIT ?")
    .all(key, since, limit.max);
  if (rows.length < limit.max) return 0;
  // The oldest of the last `max` attempts has to age out of the window.
  return Math.max(1, Math.ceil((rows[rows.length - 1].at + limit.windowMs - now) / 1000));
}

export function recordAttempt(key: string) {
  const now = Date.now();
  db.query("INSERT INTO auth_attempts (key, at) VALUES (?, ?)").run(key, now);
  // Keep the table small: nothing older than the longest window matters.
  if (Math.random() < 0.05) db.query("DELETE FROM auth_attempts WHERE at < ?").run(now - 60 * 60_000);
}

export function clearAttempts(key: string) {
  db.query("DELETE FROM auth_attempts WHERE key = ?").run(key);
}

export function tooManyMessage(seconds: number) {
  return `Too many attempts. Try again in ${seconds} second${seconds === 1 ? "" : "s"}.`;
}
