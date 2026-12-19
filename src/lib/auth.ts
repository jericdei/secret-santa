import "server-only";
import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";
import { nanoid } from "nanoid";
import { db, type User } from "./db";

const SESSION_COOKIE = "ss_session";
const SESSION_DAYS = 180;
/**
 * Current time in the same format as Date#toISOString, from SQLite. Reading the clock in JS during
 * a render is a Cache Components error (the header's account menu renders on every page), so
 * expiry checks compare against this instead.
 */
const NOW_SQL = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

export type CurrentUser = Pick<User, "id" | "username"> & { isAdmin: boolean };

/* ----------------------------------- admin ----------------------------------- */
// The admin signs in with ADMIN_USERNAME / ADMIN_PASSWORD from the environment. Their user row
// only exists so sessions have something to point at; its password_hash is never checked.

function adminCredentials() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  return username && password ? { username, password } : null;
}

export function isAdminUsername(username: string) {
  const admin = adminCredentials();
  return !!admin && admin.username.toLowerCase() === username.trim().toLowerCase();
}

/** Constant-time compare (hashing first makes the lengths equal). */
function safeEqual(a: string, b: string) {
  const h = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(h(a), h(b));
}

function ensureAdminUser(username: string): CurrentUser {
  const existing = findUserByUsername(username);
  if (existing) return { id: existing.id, username: existing.username, isAdmin: true };
  const id = nanoid(12);
  db.query("INSERT INTO users (id, username, password_hash) VALUES (?, ?, '!')").run(id, username);
  return { id, username, isAdmin: true };
}

export const USERNAME_RULES = "3–30 letters, numbers, dots, dashes or underscores";
export const PASSWORD_MIN = 8;

export function validateUsername(raw: string) {
  const username = raw.trim();
  return /^[a-zA-Z0-9._-]{3,30}$/.test(username) ? username : null;
}

export function findUserByUsername(username: string) {
  return db.query<User, [string]>("SELECT * FROM users WHERE username = ?").get(username.trim());
}

/** Returns null when the username is taken (usernames are case-insensitive). */
export async function createUser(username: string, password: string): Promise<CurrentUser | null> {
  if (isAdminUsername(username) || findUserByUsername(username)) return null;
  const user = { id: nanoid(12), username, isAdmin: false };
  const hash = await Bun.password.hash(password);
  try {
    db.query("INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)").run(user.id, username, hash);
  } catch {
    return null; // lost a race on the unique index
  }
  return user;
}

export async function verifyLogin(username: string, password: string): Promise<CurrentUser | null> {
  const admin = adminCredentials();
  if (admin && isAdminUsername(username)) {
    return safeEqual(password, admin.password) ? ensureAdminUser(admin.username) : null;
  }
  const user = findUserByUsername(username);
  if (!user) {
    // Same work either way, so response time doesn't reveal which usernames exist.
    await Bun.password.verify(password, await (dummyHash ??= Bun.password.hash("not-a-real-password")));
    return null;
  }
  // An admin row whose username no longer matches ADMIN_USERNAME has the unusable hash '!'.
  const ok = user.password_hash !== "!" && (await Bun.password.verify(password, user.password_hash));
  return ok ? { id: user.id, username: user.username, isAdmin: false } : null;
}
let dummyHash: Promise<string> | undefined;

export async function startSession(userId: string) {
  const id = nanoid(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.query("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(id, userId, expires.toISOString());
  (await cookies()).set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  if (id) db.query("DELETE FROM sessions WHERE id = ?").run(id);
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!id) return null;
  const row = db
    .query<Pick<User, "id" | "username">, [string]>(
      `SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ${NOW_SQL}`,
    )
    .get(id);
  return row ? { ...row, isAdmin: isAdminUsername(row.username) } : null;
}

/* ------------------------------ password resets ------------------------------ */

const RESET_HOURS = 24;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** A one-time link token for the admin to hand to a user. Replaces any earlier unused one. */
export function createPasswordReset(userId: string) {
  const token = nanoid(32);
  const expires = new Date(Date.now() + RESET_HOURS * 60 * 60 * 1000).toISOString();
  db.transaction(() => {
    db.query("DELETE FROM password_resets WHERE user_id = ?").run(userId);
    db.query("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(hashToken(token), userId, expires);
  })();
  return { token, expires };
}

export function findPasswordReset(token: string) {
  return db
    .query<{ user_id: string; username: string; expires_at: string }, [string]>(
      `SELECT r.user_id, u.username, r.expires_at FROM password_resets r JOIN users u ON u.id = r.user_id
       WHERE r.token_hash = ? AND r.expires_at > ${NOW_SQL}`,
    )
    .get(hashToken(token));
}

/** Sets the new password, uses up the link and signs the user out everywhere. Returns the user id, or null if the link is dead. */
export async function completePasswordReset(token: string, password: string) {
  const reset = findPasswordReset(token);
  if (!reset || isAdminUsername(reset.username)) return null;
  const hash = await Bun.password.hash(password);
  const done = db.transaction(() => {
    // Re-check inside the transaction so two submissions can't both use the link.
    const res = db.query("DELETE FROM password_resets WHERE token_hash = ?").run(hashToken(token));
    if (!res.changes) return false;
    db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, reset.user_id);
    db.query("DELETE FROM sessions WHERE user_id = ?").run(reset.user_id);
    return true;
  })();
  return done ? reset.user_id : null;
}

/* ------------------------------ user management ------------------------------ */

export type UserRow = { id: string; username: string; created_at: string; spots: number; reset_expires_at: string | null };

export function listUsers() {
  return db
    .query<UserRow, []>(
      `SELECT u.id, u.username, u.created_at,
         (SELECT COUNT(*) FROM participants p WHERE p.user_id = u.id) AS spots,
         (SELECT MAX(r.expires_at) FROM password_resets r WHERE r.user_id = u.id AND r.expires_at > ${NOW_SQL}) AS reset_expires_at
       FROM users u ORDER BY u.created_at DESC`,
    )
    .all();
}
