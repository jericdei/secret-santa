"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import {
  addParticipant,
  addParticipantByHost,
  addWishlistItem,
  claimParticipant,
  createCelebration,
  drawName,
  findParticipantByName,
  getCelebration,
  issueClaimLink,
  linkParticipantToUser,
  openDrawing,
  removeParticipant,
  removeWishlistItem,
  renameParticipant,
  updateWishlistItem,
  resetDraw,
  setHostIncluded,
  updateCelebrationDetails,
} from "@/lib/data";
import {
  PASSWORD_MIN,
  USERNAME_RULES,
  completePasswordReset,
  createPasswordReset,
  createUser,
  endSession,
  getCurrentUser,
  isAdminUsername,
  startSession,
  validateUsername,
  verifyLogin,
  type CurrentUser,
} from "@/lib/auth";
import { LIMITS, clearAttempts, clientIp, ipKey, recordAttempt, retryAfter, tooManyMessage, usernameKey } from "@/lib/rate-limit";
import { getBaseUrl } from "@/lib/url";
import { db } from "@/lib/db";
import { clearLegacyCookie, getCurrentParticipant, getLegacyParticipant } from "@/lib/session";

export type FormState =
  | {
      error?: string;
      /** The username typed into an auth form, to refill it. */
      username?: string;
      /** Set when the name is already registered, so the form can ask "is this you?" */
      existingName?: string;
      /** The value the person typed, to refill the form. */
      name?: string;
    }
  | undefined;

const str = (fd: FormData, key: string, max = 120) => String(fd.get(key) ?? "").trim().slice(0, max);

function normalizeUrl(raw: string): string | null | false {
  if (!raw) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(candidate);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : false;
  } catch {
    return false;
  }
}

/* ---------------------------------- accounts ---------------------------------- */

/**
 * Sign up or sign in, from one form (`mode` field). With a `link` field (a celebration id), the
 * browser's pre-account spot in that celebration is tied to the account too: that's how people who
 * joined before accounts existed upgrade.
 */
export async function authAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const mode = fd.get("mode") === "signup" ? "signup" : "signin";
  const rawUsername = str(fd, "username", 60);
  const password = String(fd.get("password") ?? "");
  const linkCelebration = str(fd, "link", 20) || null;
  const back = { username: rawUsername };

  const ip = await clientIp();
  const ipWait = ip ? retryAfter(ipKey(ip), LIMITS.ip) : 0;
  if (ipWait) return { ...back, error: tooManyMessage(ipWait) };

  let user: CurrentUser | null;
  if (mode === "signup") {
    if (ip) recordAttempt(ipKey(ip)); // every sign-up counts, to slow down mass account creation
    const username = validateUsername(rawUsername);
    if (!username) return { ...back, error: `Pick a username: ${USERNAME_RULES}.` };
    if (password.length < PASSWORD_MIN) return { ...back, error: `Use at least ${PASSWORD_MIN} characters for your password.` };
    if (password.length > 200) return { ...back, error: "That password is too long." };
    if (password !== String(fd.get("confirm") ?? "")) return { ...back, error: "The passwords don't match." };
    user = await createUser(username, password);
    if (!user) return { ...back, error: "That username is taken. Try another, or sign in if it's yours." };
  } else {
    if (!rawUsername || !password) return { ...back, error: "Enter your username and password." };
    const userKey = usernameKey(rawUsername);
    const userWait = retryAfter(userKey, LIMITS.username);
    if (userWait) return { ...back, error: tooManyMessage(userWait) };

    user = await verifyLogin(rawUsername, password);
    if (!user) {
      recordAttempt(userKey);
      if (ip) recordAttempt(ipKey(ip));
      return { ...back, error: "Wrong username or password." };
    }
    clearAttempts(userKey);
  }

  if (linkCelebration) {
    const error = await linkLegacySpot(linkCelebration, user.id);
    if (error) return { ...back, error };
  }
  await startSession(user.id);
  refresh();
  return undefined;
}

/** For someone already signed in who still has a pre-account spot on this browser. */
export async function linkLegacySpotAction(celebrationId: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in first." };
  const error = await linkLegacySpot(celebrationId, user.id);
  if (error) return { error };
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

async function linkLegacySpot(celebrationId: string, userId: string): Promise<string | null> {
  const legacy = await getLegacyParticipant(celebrationId);
  if (!legacy) return null; // already linked, or nothing to link
  if (!linkParticipantToUser(celebrationId, legacy.id, userId)) {
    return "That account already has a spot in this celebration. Use a different account for this one.";
  }
  await clearLegacyCookie(celebrationId);
  return null;
}

export async function signOutAction() {
  await endSession();
  refresh();
}

export async function resetPasswordAction(token: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (ip) {
    const wait = retryAfter(ipKey(ip), LIMITS.ip);
    if (wait) return { error: tooManyMessage(wait) };
    recordAttempt(ipKey(ip));
  }
  const password = String(fd.get("password") ?? "");
  if (password.length < PASSWORD_MIN) return { error: `Use at least ${PASSWORD_MIN} characters for your password.` };
  if (password.length > 200) return { error: "That password is too long." };
  if (password !== String(fd.get("confirm") ?? "")) return { error: "The passwords don't match." };

  const userId = await completePasswordReset(token, password);
  if (!userId) return { error: "This reset link has expired or was already used. Ask the admin for a new one." };
  const user = db.query<{ username: string }, [string]>("SELECT username FROM users WHERE id = ?").get(userId);
  if (user) clearAttempts(usernameKey(user.username)); // let them sign in right away
  await startSession(userId);
  redirect("/");
}

/* ----------------------------------- admin ----------------------------------- */

export type ResetLinkState = { url?: string; expires?: string; error?: string } | undefined;

export async function createResetLinkAction(userId: string): Promise<ResetLinkState> {
  const me = await getCurrentUser();
  if (!me?.isAdmin) return { error: "Only the admin can do that." };
  const target = db.query<{ username: string }, [string]>("SELECT username FROM users WHERE id = ?").get(userId);
  if (!target) return { error: "That user no longer exists." };
  if (isAdminUsername(target.username)) {
    return { error: "The admin password comes from ADMIN_PASSWORD. Change it there." };
  }
  const { token, expires } = createPasswordReset(userId);
  revalidatePath("/admin");
  return { url: `${await getBaseUrl()}/reset/${token}`, expires };
}

/* -------------------------------- celebrations -------------------------------- */

export async function createCelebrationAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to start a celebration." };

  const name = str(fd, "name");
  const giftAmount = str(fd, "giftAmount", 40) || null;
  const date = str(fd, "date", 10);
  const hostName = str(fd, "hostName", 60);
  const hostIncluded = fd.get("hostIncluded") === "on";

  if (!name) return { error: "Give your celebration a name." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Pick a celebration date." };
  if (!hostName) return { error: "Tell us your name, host." };

  const celebrationId = createCelebration({ userId: user.id, name, giftAmount, date, hostName, hostIncluded });
  redirect(`/c/${celebrationId}`);
}

export async function joinCelebrationAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in to join." };
  if (await getCurrentParticipant(celebrationId)) return undefined; // already in
  const celebration = getCelebration(celebrationId);
  if (!celebration) return { error: "This celebration no longer exists." };
  if (celebration.drawn_at) return { error: "The drawing has already started, so registration is closed. Ask the organizer." };

  const name = str(fd, "name", 60);
  if (!name) return { error: "Tell us your name." };

  const existing = findParticipantByName(celebrationId, name);
  if (existing) return { existingName: existing.name, name };

  addParticipant(celebrationId, name, user.id);
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function renameAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me) return { error: "You're not part of this celebration." };

  const name = str(fd, "name", 60);
  if (!name) return { error: "Your name can't be empty.", name };

  const existing = findParticipantByName(celebrationId, name);
  if (existing && existing.id !== me.id) {
    return { error: `Someone named ${existing.name} is already registered. Add a last name or initial to tell you apart.`, name };
  }

  renameParticipant(celebrationId, me.id, name);
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function hostAddParticipantAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me?.is_host) return { error: "Only the host can add people." };
  if (getCelebration(celebrationId)?.drawn_at) return { error: "The drawing is open, so no one new can be added." };

  const name = str(fd, "name", 60);
  if (!name) return { error: "Who are you adding?" };
  const existing = findParticipantByName(celebrationId, name);
  if (existing) return { error: `${existing.name} is already on the list.`, name };

  addParticipantByHost(celebrationId, name);
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function claimSpotAction(celebrationId: string, claimToken: string): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in or create an account first." };
  const me = await getCurrentParticipant(celebrationId);
  if (me?.is_host) return { error: "You're signed in as the host here. Send this link to the person it's for instead." };

  const result = claimParticipant(celebrationId, claimToken, user.id);
  if (!result.ok) {
    return {
      error:
        result.reason === "used"
          ? "This link has already been used."
          : `Your account is already in this celebration as ${me?.name ?? "someone else"}. Sign out and use another account.`,
    };
  }
  redirect(`/c/${celebrationId}`);
}

function readWish(fd: FormData) {
  const name = str(fd, "item", 120);
  if (!name) return { error: "What would you like?" } as const;
  const url = normalizeUrl(str(fd, "url", 2000));
  if (url === false) return { error: "That link doesn't look right." } as const;
  const note = str(fd, "note", 300) || null;
  return { name, url, note };
}

export async function addWishAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me) return { error: "You're not part of this celebration." };

  const wish = readWish(fd);
  if ("error" in wish) return wish;

  addWishlistItem(me.id, wish.name, wish.url, wish.note);
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function updateWishAction(celebrationId: string, itemId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me) return { error: "You're not part of this celebration." };

  const wish = readWish(fd);
  if ("error" in wish) return wish;

  updateWishlistItem(me.id, itemId, wish.name, wish.url, wish.note);
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function removeWishAction(celebrationId: string, itemId: string) {
  const me = await getCurrentParticipant(celebrationId);
  if (!me) return;
  removeWishlistItem(me.id, itemId);
  revalidatePath(`/c/${celebrationId}`);
}

async function requireHost(celebrationId: string) {
  const me = await getCurrentParticipant(celebrationId);
  if (!me?.is_host) throw new Error("Only the host can do that.");
  return me;
}

export async function updateDetailsAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me?.is_host) return { error: "Only the host can change the celebration details." };

  const name = str(fd, "name");
  const date = str(fd, "date", 10);
  const giftAmount = str(fd, "giftAmount", 40) || null;
  if (!name) return { error: "Give your celebration a name." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return { error: "Pick a celebration date." };

  updateCelebrationDetails(celebrationId, { name, date, giftAmount });
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function toggleHostIncludedAction(celebrationId: string, included: boolean) {
  await requireHost(celebrationId);
  if (getCelebration(celebrationId)?.drawn_at) return;
  setHostIncluded(celebrationId, included);
  revalidatePath(`/c/${celebrationId}`);
}

/** Lets a guest who cleared their browser get back in: a new one-time link the host sends them. */
export async function issueClaimLinkAction(celebrationId: string, participantId: string) {
  await requireHost(celebrationId);
  issueClaimLink(celebrationId, participantId);
  revalidatePath(`/c/${celebrationId}`);
}

export async function removeParticipantAction(celebrationId: string, participantId: string) {
  await requireHost(celebrationId);
  if (getCelebration(celebrationId)?.drawn_at) return;
  removeParticipant(celebrationId, participantId);
  revalidatePath(`/c/${celebrationId}`);
}

export async function openDrawingAction(celebrationId: string): Promise<FormState> {
  await requireHost(celebrationId);
  try {
    openDrawing(celebrationId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function drawNameAction(celebrationId: string): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me) return { error: "You're not part of this celebration." };
  try {
    drawName(celebrationId, me.id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function resetDrawAction(celebrationId: string) {
  await requireHost(celebrationId);
  resetDraw(celebrationId);
  revalidatePath(`/c/${celebrationId}`);
}
