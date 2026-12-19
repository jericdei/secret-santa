import "server-only";
import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "secret-santa.sqlite");

declare global {
  var __santaDb: Database | undefined;
}

function open() {
  mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH, { create: true, strict: true });
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id              TEXT PRIMARY KEY,
      username        TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash   TEXT NOT NULL,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id              TEXT PRIMARY KEY,
      user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at      TEXT NOT NULL,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash      TEXT PRIMARY KEY,
      user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at      TEXT NOT NULL,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS auth_attempts (
      key             TEXT NOT NULL,
      at              INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_auth_attempts ON auth_attempts(key, at);
    CREATE TABLE IF NOT EXISTS celebrations (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      gift_amount   TEXT,
      date          TEXT NOT NULL,
      drawn_at      TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS participants (
      id              TEXT PRIMARY KEY,
      celebration_id  TEXT NOT NULL REFERENCES celebrations(id) ON DELETE CASCADE,
      name            TEXT NOT NULL,
      token           TEXT NOT NULL UNIQUE,
      is_host         INTEGER NOT NULL DEFAULT 0,
      included        INTEGER NOT NULL DEFAULT 1,
      assigned_to     TEXT REFERENCES participants(id),
      claim_token     TEXT,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS wishlist_items (
      id              TEXT PRIMARY KEY,
      participant_id  TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      name            TEXT NOT NULL,
      url             TEXT,
      note            TEXT,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_participants_celebration ON participants(celebration_id);
    CREATE INDEX IF NOT EXISTS idx_wishlist_participant ON wishlist_items(participant_id);
  `);
  // Migrations for databases created before a column existed.
  const wishCols = db.query<{ name: string }, []>("PRAGMA table_info(wishlist_items)").all().map((c) => c.name);
  if (!wishCols.includes("note")) db.exec("ALTER TABLE wishlist_items ADD COLUMN note TEXT;");
  const partCols = db.query<{ name: string }, []>("PRAGMA table_info(participants)").all().map((c) => c.name);
  if (!partCols.includes("claim_token")) db.exec("ALTER TABLE participants ADD COLUMN claim_token TEXT;");
  if (!partCols.includes("user_id")) db.exec("ALTER TABLE participants ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE SET NULL;");
  // One spot per account per celebration.
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_user ON participants(celebration_id, user_id) WHERE user_id IS NOT NULL;",
  );
  return db;
}

export const db = globalThis.__santaDb ?? open();
if (process.env.NODE_ENV !== "production") globalThis.__santaDb = db;

export type Celebration = {
  id: string;
  name: string;
  gift_amount: string | null;
  date: string;
  /** When the host opened the drawing (participants draw their own names after this). */
  drawn_at: string | null;
  created_at: string;
};

export type User = {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
};

export type Participant = {
  id: string;
  celebration_id: string;
  name: string;
  /** Legacy per-celebration session token, from before accounts. Only used to upgrade old spots. */
  token: string;
  /** The account that owns this spot. Null for host-added people who haven't claimed yet, and for legacy spots. */
  user_id: string | null;
  is_host: number;
  included: number;
  assigned_to: string | null;
  /** One-time link from the host (new person, or a guest who lost access); cleared once used. */
  claim_token: string | null;
  created_at: string;
};

export type WishlistItem = {
  id: string;
  participant_id: string;
  name: string;
  url: string | null;
  note: string | null;
  created_at: string;
};
