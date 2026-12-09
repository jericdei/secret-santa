import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { claimSpotAction } from "@/app/actions";
import { getCelebration, getParticipantByClaim, listParticipants } from "@/lib/data";
import { getCurrentParticipant } from "@/lib/session";
import { ClaimButton } from "@/components/claim-button";

export default function ClaimPage({ params }: PageProps<"/c/[id]/claim/[code]">) {
  return (
    <Suspense fallback={<p className="animate-pulse py-32 text-center font-display text-2xl italic text-cream/70">Checking the list twice…</p>}>
      <Claim params={params} />
    </Suspense>
  );
}

async function Claim({ params }: { params: PageProps<"/c/[id]/claim/[code]">["params"] }) {
  const { id, code } = await params;
  await io();
  const celebration = getCelebration(id);
  if (!celebration) notFound();

  const person = getParticipantByClaim(id, code);
  const me = await getCurrentParticipant(id);
  const host = listParticipants(id).find((p) => p.is_host);

  return (
    <div className="fade-up mx-auto max-w-lg pt-10">
      <div className="tag-wrap -rotate-1">
        <div className="tag text-center">
          <p className="field-label">{celebration.name}</p>
          {person ? (
            <>
              <h1 className="mt-2 font-display text-4xl italic">Are you {person.name}?</h1>
              <p className="mt-4 text-ink/70">
                {host ? host.name : "The organizer"} added you to this Secret Santa. Tap below to claim your spot on this phone or browser.
                Then you can fill in your wish list and draw a name.
              </p>
              {me && !me.is_host && (
                <p className="mt-3 text-sm text-ink/55">This device is signed in as {me.name}. Claiming will switch it to {person.name}.</p>
              )}
              <ClaimButton name={person.name} action={claimSpotAction.bind(null, id, code)} />
              <p className="mt-4 text-xs text-ink/45">Not {person.name}? Close this page and let the host know.</p>
            </>
          ) : (
            <>
              <h1 className="mt-2 font-display text-3xl italic">This link has been used</h1>
              <p className="mt-4 text-ink/70">
                Someone already claimed this spot. If that was you, open the celebration on the device you used. Otherwise, ask{" "}
                {host ? host.name : "the host"} for help.
              </p>
              <Link href={`/c/${id}`} className="btn mt-8 w-full">
                Go to the celebration
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
