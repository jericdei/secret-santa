"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  addParticipant,
  addWishlistItem,
  createCelebration,
  drawNames,
  getCelebration,
  removeParticipant,
  removeWishlistItem,
  resetDraw,
  setHostIncluded,
} from "@/lib/data";
import { getCurrentParticipant, setParticipantCookie } from "@/lib/session";

export type FormState = { error?: string } | undefined;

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
  if (celebration.drawn_at) return { error: "Names have already been drawn. Ask the host to reopen the exchange." };

  const name = str(fd, "name", 60);
  if (!name) return { error: "Tell us your name." };

  const { token } = addParticipant(celebrationId, name);
  await setParticipantCookie(celebrationId, token);
  revalidatePath(`/c/${celebrationId}`);
  return undefined;
}

export async function addWishAction(celebrationId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const me = await getCurrentParticipant(celebrationId);
  if (!me) return { error: "You're not part of this celebration." };

  const name = str(fd, "item", 120);
  if (!name) return { error: "What would you like?" };
  const url = normalizeUrl(str(fd, "url", 2000));
  if (url === false) return { error: "That link doesn't look right." };

  addWishlistItem(me.id, name, url);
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

export async function toggleHostIncludedAction(celebrationId: string, included: boolean) {
  await requireHost(celebrationId);
  if (getCelebration(celebrationId)?.drawn_at) return;
  setHostIncluded(celebrationId, included);
  revalidatePath(`/c/${celebrationId}`);
}

export async function removeParticipantAction(celebrationId: string, participantId: string) {
  await requireHost(celebrationId);
  if (getCelebration(celebrationId)?.drawn_at) return;
  removeParticipant(celebrationId, participantId);
  revalidatePath(`/c/${celebrationId}`);
}

export async function drawNamesAction(celebrationId: string): Promise<FormState> {
  await requireHost(celebrationId);
  try {
    drawNames(celebrationId);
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
