import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { claimSpotAction } from "@/app/actions";
import { getCelebration, getParticipantByClaim, listParticipants } from "@/lib/data";
import { getCurrentParticipant } from "@/lib/session";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { ClaimButton } from "@/components/claim-button";
import { getBaseUrl } from "@/lib/url";

export async function generateMetadata({ params }: PageProps<"/c/[id]/claim/[code]">): Promise<Metadata> {
  const { id } = await params;
  await io();
  const metadataBase = new URL(await getBaseUrl());
  const celebration = getCelebration(id);
  if (!celebration) return { metadataBase, title: "Secret Santa" };
  const title = `${celebration.name} · Secret Santa`;
  const description = "You've been added to a Secret Santa gift exchange. Open the link to claim your spot.";
  // Reuse the celebration's invite card; a page-level openGraph replaces the parent's, image included.
  const image = { url: `/c/${id}/opengraph-image`, width: 1200, height: 630, alt: `Invitation to ${celebration.name}` };
  return {
    metadataBase,
    title,
    description,
    openGraph: { title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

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
  const user = await getCurrentUser();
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
                {host ? host.name : "The organizer"} sent you this link to put {person.name}&rsquo;s spot on your account. It works once.
                Your wish list and drawn name come with it.
              </p>
              {!user ? (
                <>
                  <p className="mt-3 text-sm text-ink/55">Create an account first, or sign in if you have one.</p>
                  <AuthForm />
                </>
              ) : (
                <>
                  {me && !me.is_host && me.id !== person.id && (
                    <p className="mt-3 text-sm text-ink/55">
                      @{user.username} is already in this celebration as {me.name}. Sign out and use another account to claim this
                      spot.
                    </p>
                  )}
                  <ClaimButton name={person.name} action={claimSpotAction.bind(null, id, code)} />
                </>
              )}
              <p className="mt-4 text-xs text-ink/45">Not {person.name}? Close this page and let the host know.</p>
            </>
          ) : (
            <>
              <h1 className="mt-2 font-display text-3xl italic">This link has been used</h1>
              <p className="mt-4 text-ink/70">
                Someone already claimed this spot. If that was you, sign in with the account you used. Otherwise, ask{" "}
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
