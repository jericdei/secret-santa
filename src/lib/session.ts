import "server-only";
import { cookies } from "next/headers";
import { getParticipantByToken } from "./data";

const cookieName = (celebrationId: string) => `ss_${celebrationId}`;

export async function setParticipantCookie(celebrationId: string, token: string) {
  (await cookies()).set(cookieName(celebrationId), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function getCurrentParticipant(celebrationId: string) {
  const token = (await cookies()).get(cookieName(celebrationId))?.value;
  return getParticipantByToken(celebrationId, token);
}
