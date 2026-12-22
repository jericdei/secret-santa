import "server-only";
import { nanoid } from "nanoid";
import { db, type Celebration, type Participant, type WishlistItem } from "./db";

const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ");

export function createCelebration(input: {
  userId: string;
  name: string;
  giftAmount: string | null;
  date: string;
  hostName: string;
  hostIncluded: boolean;
}) {
  const celebrationId = nanoid(10);
  const host = { id: nanoid(12), token: nanoid(32) };
  db.transaction(() => {
    db.query("INSERT INTO celebrations (id, name, gift_amount, date) VALUES ($id, $name, $amount, $date)").run({
      id: celebrationId,
      name: input.name,
      amount: input.giftAmount,
      date: input.date,
    });
    db.query(
      "INSERT INTO participants (id, celebration_id, name, token, user_id, is_host, included) VALUES ($id, $cid, $name, $token, $uid, 1, $included)",
    ).run({
      id: host.id,
      cid: celebrationId,
      name: input.hostName,
      token: host.token,
      uid: input.userId,
      included: input.hostIncluded ? 1 : 0,
    });
  })();
  return celebrationId;
}

export function updateCelebrationDetails(id: string, input: { name: string; date: string; giftAmount: string | null }) {
  db.query("UPDATE celebrations SET name = ?, date = ?, gift_amount = ? WHERE id = ?").run(input.name, input.date, input.giftAmount, id);
}

export function getCelebration(id: string) {
  return db.query<Celebration, [string]>("SELECT * FROM celebrations WHERE id = ?").get(id);
}

export function getParticipantByToken(celebrationId: string, token: string | undefined) {
  if (!token) return null;
  return db
    .query<Participant, [string, string]>("SELECT * FROM participants WHERE celebration_id = ? AND token = ?")
    .get(celebrationId, token);
}

export function getParticipantByUser(celebrationId: string, userId: string) {
  return db
    .query<Participant, [string, string]>("SELECT * FROM participants WHERE celebration_id = ? AND user_id = ?")
    .get(celebrationId, userId);
}

/** Ties a spot to an account. False if that account already has another spot in this celebration. */
export function linkParticipantToUser(celebrationId: string, participantId: string, userId: string) {
  return db.transaction(() => {
    const existing = getParticipantByUser(celebrationId, userId);
    if (existing && existing.id !== participantId) return false;
    db.query("UPDATE participants SET user_id = ? WHERE id = ? AND celebration_id = ?").run(userId, participantId, celebrationId);
    return true;
  })();
}

export function getParticipant(id: string) {
  return db.query<Participant, [string]>("SELECT * FROM participants WHERE id = ?").get(id);
}

export function listParticipants(celebrationId: string) {
  return db
    .query<Participant, [string]>("SELECT * FROM participants WHERE celebration_id = ? ORDER BY is_host DESC, created_at ASC")
    .all(celebrationId);
}

/** Someone joining with their account. */
export function addParticipant(celebrationId: string, name: string, userId: string) {
  insertParticipant(celebrationId, name, { userId, claimToken: null });
}

/** The host adds someone by hand; they get a one-time claim link to tie the spot to their account. */
export function addParticipantByHost(celebrationId: string, name: string) {
  insertParticipant(celebrationId, name, { userId: null, claimToken: nanoid(16) });
}

function insertParticipant(celebrationId: string, name: string, o: { userId: string | null; claimToken: string | null }) {
  db.query(
    "INSERT INTO participants (id, celebration_id, name, token, user_id, claim_token) VALUES ($id, $cid, $name, $token, $uid, $claim)",
  ).run({ id: nanoid(12), cid: celebrationId, name: normalizeName(name), token: nanoid(32), uid: o.userId, claim: o.claimToken });
}

export function getParticipantByClaim(celebrationId: string, claimToken: string) {
  return db
    .query<Participant, [string, string]>("SELECT * FROM participants WHERE celebration_id = ? AND claim_token = ?")
    .get(celebrationId, claimToken);
}

/**
 * Host issues a fresh one-time link for a guest who can't get in (forgot their password, lost their
 * account). Replaces any earlier unused link for that guest.
 */
export function issueClaimLink(celebrationId: string, participantId: string) {
  const claimToken = nanoid(16);
  const res = db
    .query("UPDATE participants SET claim_token = ? WHERE id = ? AND celebration_id = ? AND is_host = 0")
    .run(claimToken, participantId, celebrationId);
  return res.changes ? claimToken : null;
}

/**
 * Uses up the claim link and moves the spot to `userId`'s account (away from any account that held it,
 * which is what makes the link work as recovery). Fails if the link was used or the account already
 * has another spot here.
 */
export function claimParticipant(celebrationId: string, claimToken: string, userId: string) {
  return db.transaction((): { ok: true } | { ok: false; reason: "used" | "has-spot" } => {
    const p = getParticipantByClaim(celebrationId, claimToken);
    if (!p) return { ok: false, reason: "used" };
    const existing = getParticipantByUser(celebrationId, userId);
    if (existing && existing.id !== p.id) return { ok: false, reason: "has-spot" };
    db.query("UPDATE participants SET claim_token = NULL, user_id = ? WHERE id = ?").run(userId, p.id);
    return { ok: true };
  })();
}

export function renameParticipant(celebrationId: string, participantId: string, name: string) {
  db.query("UPDATE participants SET name = ? WHERE id = ? AND celebration_id = ?").run(normalizeName(name), participantId, celebrationId);
}

export function setHostIncluded(celebrationId: string, included: boolean) {
  db.query("UPDATE participants SET included = ? WHERE celebration_id = ? AND is_host = 1").run(included ? 1 : 0, celebrationId);
}

export function removeParticipant(celebrationId: string, participantId: string) {
  db.query("DELETE FROM participants WHERE id = ? AND celebration_id = ? AND is_host = 0").run(participantId, celebrationId);
}

export function listWishlist(participantId: string) {
  return db
    .query<WishlistItem, [string]>("SELECT * FROM wishlist_items WHERE participant_id = ? ORDER BY created_at ASC")
    .all(participantId);
}

export function addWishlistItem(participantId: string, name: string, url: string | null, note: string | null) {
  db.query("INSERT INTO wishlist_items (id, participant_id, name, url, note) VALUES (?, ?, ?, ?, ?)").run(
    nanoid(12),
    participantId,
    name,
    url,
    note,
  );
}

export function updateWishlistItem(participantId: string, itemId: string, name: string, url: string | null, note: string | null) {
  db.query("UPDATE wishlist_items SET name = ?, url = ?, note = ? WHERE id = ? AND participant_id = ?").run(name, url, note, itemId, participantId);
}

export function removeWishlistItem(participantId: string, itemId: string) {
  db.query("DELETE FROM wishlist_items WHERE id = ? AND participant_id = ?").run(itemId, participantId);
}

/** Case-insensitive (accent-sensitive) lookup so two people can't register under the same name. */
export function findParticipantByName(celebrationId: string, name: string) {
  const wanted = normalizeName(name);
  return (
    listParticipants(celebrationId).find(
      (p) => normalizeName(p.name).localeCompare(wanted, undefined, { sensitivity: "accent" }) === 0,
    ) ?? null
  );
}

function includedParticipants(celebrationId: string) {
  return db
    .query<Participant, [string]>("SELECT * FROM participants WHERE celebration_id = ? AND included = 1")
    .all(celebrationId);
}

/** Host opens the hat. Registration closes; each participant then draws their own name. */
export function openDrawing(celebrationId: string) {
  if (includedParticipants(celebrationId).length < 2) throw new Error("Need at least 2 people in the exchange to open the drawing.");
  db.query("UPDATE celebrations SET drawn_at = datetime('now') WHERE id = ? AND drawn_at IS NULL").run(celebrationId);
}

/**
 * One participant draws a name from the hat. Never themselves, never a name already taken.
 * With two drawers left, if the other drawer's own name is still in the hat it must go to
 * the current drawer, otherwise the last person would be left holding only their own name.
 */
export function drawName(celebrationId: string, participantId: string) {
  db.transaction(() => {
    if (!getCelebration(celebrationId)?.drawn_at) throw new Error("The organizer hasn't opened the drawing yet.");
    const people = includedParticipants(celebrationId);
    const me = people.find((p) => p.id === participantId);
    if (!me) throw new Error("You're not in this exchange.");
    if (me.assigned_to) return;

    const taken = new Set(people.map((p) => p.assigned_to).filter(Boolean));
    const drawers = people.filter((p) => !p.assigned_to);
    let pool = people.filter((p) => p.id !== me.id && !taken.has(p.id));
    if (drawers.length === 2) {
      const other = drawers.find((p) => p.id !== me.id)!;
      if (!taken.has(other.id)) pool = [other];
    }
    if (pool.length === 0) throw new Error("No names left in the hat. Ask the organizer to reset the drawing.");

    const pick = pool[crypto.getRandomValues(new Uint32Array(1))[0] % pool.length];
    db.query("UPDATE participants SET assigned_to = ? WHERE id = ?").run(pick.id, me.id);
  })();
}

export function resetDraw(celebrationId: string) {
  db.transaction(() => {
    db.query("UPDATE participants SET assigned_to = NULL WHERE celebration_id = ?").run(celebrationId);
    db.query("UPDATE celebrations SET drawn_at = NULL WHERE id = ?").run(celebrationId);
  })();
}

export function wishCounts(celebrationId: string) {
  const rows = db
    .query<{ participant_id: string; n: number }, [string]>(
      `SELECT w.participant_id, COUNT(*) AS n FROM wishlist_items w
       JOIN participants p ON p.id = w.participant_id
       WHERE p.celebration_id = ? GROUP BY w.participant_id`,
    )
    .all(celebrationId);
  return new Map(rows.map((r) => [r.participant_id, r.n]));
}

export type UserCelebration = {
  id: string;
  name: string;
  date: string;
  gift_amount: string | null;
  drawn_at: string | null;
  my_name: string;
  is_host: number;
  included: number;
  has_drawn: number;
  host_name: string | null;
  people: number;
};

/** Every celebration this account has a spot in, upcoming first, then past ones (most recent first). */
export function listUserCelebrations(userId: string) {
  const rows = db
    .query<UserCelebration, [string]>(
      `SELECT c.id, c.name, c.date, c.gift_amount, c.drawn_at,
         me.name AS my_name, me.is_host, me.included, me.assigned_to IS NOT NULL AS has_drawn,
         (SELECT h.name FROM participants h WHERE h.celebration_id = c.id AND h.is_host = 1) AS host_name,
         (SELECT COUNT(*) FROM participants p WHERE p.celebration_id = c.id AND p.included = 1) AS people
       FROM participants me JOIN celebrations c ON c.id = me.celebration_id
       WHERE me.user_id = ?`,
    )
    .all(userId);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = rows.filter((r) => r.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = rows.filter((r) => r.date < today).sort((a, b) => b.date.localeCompare(a.date));
  return { upcoming, past };
}

/* ----------------------------------- admin ----------------------------------- */

export type AdminCelebrationRow = Celebration & { host_name: string | null; people: number; drawn: number; guests: number };

/** Every celebration, newest event date first. Admin only: callers must check. */
export function listAllCelebrations() {
  return db
    .query<AdminCelebrationRow, []>(
      `SELECT c.*,
         (SELECT h.name FROM participants h WHERE h.celebration_id = c.id AND h.is_host = 1) AS host_name,
         (SELECT COUNT(*) FROM participants p WHERE p.celebration_id = c.id) AS guests,
         (SELECT COUNT(*) FROM participants p WHERE p.celebration_id = c.id AND p.included = 1) AS people,
         (SELECT COUNT(*) FROM participants p WHERE p.celebration_id = c.id AND p.included = 1 AND p.assigned_to IS NOT NULL) AS drawn
       FROM celebrations c ORDER BY c.date DESC, c.created_at DESC`,
    )
    .all();
}

export type AdminParticipantRow = Participant & { username: string | null };

/** A celebration's participants with their account usernames. Admin only: callers must check. */
export function listParticipantsWithUsers(celebrationId: string) {
  return db
    .query<AdminParticipantRow, [string]>(
      `SELECT p.*, u.username FROM participants p LEFT JOIN users u ON u.id = p.user_id
       WHERE p.celebration_id = ? ORDER BY p.is_host DESC, p.created_at ASC`,
    )
    .all(celebrationId);
}
