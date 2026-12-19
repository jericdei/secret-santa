"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addParticipant,
  addWishlistItem,
  claimParticipant,
  createCelebration,
  drawName,
  findParticipantByName,
  getCelebration,
  issueClaimLink,
  openDrawing,
  removeParticipant,
  removeWishlistItem,
  renameParticipant,
  updateWishlistItem,
  resetDraw,
  setHostIncluded,
  updateCelebrationDetails,
} from "@/lib/data";
import { getCurrentParticipant, setParticipantCookie } from "@/lib/session";

export type FormState =
  | {
      error?: string;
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

export async function createCelebrationAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const giftAmount = str(fd, "giftAmount", 40) || null;
  const date = str(fd, "date", 10);
  const hostName = str(fd, "hostName", 60);
  const hostIncluded = fd.get("hostIncluded") === "on";

  if (!name) return { error: "Give your celebration a name." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Pick a celebration date." };
  if (!hostName) return { error: "Tell us your name, host." };

  const { celebrationId, hostToken } = createCelebration({ name, giftAmount, date, hostName, hostIncluded });
  await setParticipantCookie(celebrationId, hostToken);
  redirect(`/c/${celebrationId}`);
}

export async function joinCelebrationAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const celebration = getCelebration(celebrationId);
  if (!celebration) return { error: "This celebration no longer exists." };
  if (celebration.drawn_at) return { error: "The drawing has already started, so registration is closed. Ask the organizer." };

  const name = str(fd, "name", 60);
  if (!name) return { error: "Tell us your name." };

  const existing = findParticipantByName(celebrationId, name);
  if (existing) return { existingName: existing.name, name };

  const { token } = addParticipant(celebrationId, name);
  await setParticipantCookie(celebrationId, token);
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

  addParticipant(celebrationId, name, { addedByHost: true });
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function claimSpotAction(celebrationId: string, claimToken: string): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (me?.is_host) return { error: "You're signed in as the host here. Send this link to the person it's for instead." };

  const token = claimParticipant(celebrationId, claimToken);
  if (!token) return { error: "This link has already been used." };
  await setParticipantCookie(celebrationId, token);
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
