import "server-only";
import { nanoid } from "nanoid";
import { db, type Celebration, type Participant, type WishlistItem } from "./db";

export function createCelebration(input: {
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
      "INSERT INTO participants (id, celebration_id, name, token, is_host, included) VALUES ($id, $cid, $name, $token, 1, $included)",
    ).run({ id: host.id, cid: celebrationId, name: input.hostName, token: host.token, included: input.hostIncluded ? 1 : 0 });
  })();
  return { celebrationId, hostToken: host.token };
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

export function getParticipant(id: string) {
  return db.query<Participant, [string]>("SELECT * FROM participants WHERE id = ?").get(id);
}

export function listParticipants(celebrationId: string) {
  return db
    .query<Participant, [string]>("SELECT * FROM participants WHERE celebration_id = ? ORDER BY is_host DESC, created_at ASC")
    .all(celebrationId);
}

export function addParticipant(celebrationId: string, name: string) {
  const p = { id: nanoid(12), token: nanoid(32) };
  db.query("INSERT INTO participants (id, celebration_id, name, token) VALUES ($id, $cid, $name, $token)").run({
    id: p.id,
    cid: celebrationId,
    name,
    token: p.token,
  });
  return p;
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

export function addWishlistItem(participantId: string, name: string, url: string | null) {
  db.query("INSERT INTO wishlist_items (id, participant_id, name, url) VALUES (?, ?, ?, ?)").run(nanoid(12), participantId, name, url);
}

export function removeWishlistItem(participantId: string, itemId: string) {
  db.query("DELETE FROM wishlist_items WHERE id = ? AND participant_id = ?").run(itemId, participantId);
}

/** Random derangement as a single cycle: nobody draws themselves, no 2-person swaps when 3+. */
export function drawNames(celebrationId: string) {
  const people = db
    .query<Participant, [string]>("SELECT * FROM participants WHERE celebration_id = ? AND included = 1")
    .all(celebrationId);
  if (people.length < 2) throw new Error("Need at least 2 people in the exchange to draw names.");

  const shuffled = [...people];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  db.transaction(() => {
    db.query("UPDATE participants SET assigned_to = NULL WHERE celebration_id = ?").run(celebrationId);
    const assign = db.query("UPDATE participants SET assigned_to = ? WHERE id = ?");
    shuffled.forEach((giver, i) => assign.run(shuffled[(i + 1) % shuffled.length].id, giver.id));
    db.query("UPDATE celebrations SET drawn_at = datetime('now') WHERE id = ?").run(celebrationId);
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
