import "server-only";
import { cookies } from "next/headers";
import { getCurrentUser } from "./auth";
import { getParticipantByToken, getParticipantByUser } from "./data";

/** Cookie from before accounts existed: one per celebration, holding the participant's token. */
const legacyCookieName = (celebrationId: string) => `ss_${celebrationId}`;

/** The signed-in account's spot in this celebration, if any. */
export async function getCurrentParticipant(celebrationId: string) {
  const user = await getCurrentUser();
  return user ? getParticipantByUser(celebrationId, user.id) : null;
}

/**
 * A spot this browser joined before accounts existed, still not tied to an account.
 * The page makes its owner create (or sign in to) an account before going any further.
 */
export async function getLegacyParticipant(celebrationId: string) {
  const token = (await cookies()).get(legacyCookieName(celebrationId))?.value;
  const p = getParticipantByToken(celebrationId, token);
  return p && !p.user_id ? p : null;
}

export async function clearLegacyCookie(celebrationId: string) {
  (await cookies()).delete(legacyCookieName(celebrationId));
}
