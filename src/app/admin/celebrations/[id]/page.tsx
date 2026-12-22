import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCelebration, listParticipantsWithUsers, wishCounts } from "@/lib/data";
import { AdminNav } from "@/components/admin-nav";

export const metadata: Metadata = { title: "Celebration · Admin · Secret Santa", robots: { index: false } };

export default function AdminCelebrationPage({ params }: PageProps<"/admin/celebrations/[id]">) {
  return (
    <Suspense fallback={<p className="animate-pulse py-32 text-center font-display text-2xl italic text-cream/70">Checking the list twice…</p>}>
      <CelebrationDetail params={params} />
    </Suspense>
  );
}

async function CelebrationDetail({ params }: { params: PageProps<"/admin/celebrations/[id]">["params"] }) {
  const me = await getCurrentUser();
  if (!me?.isAdmin) notFound();
  const { id } = await params;
  const celebration = getCelebration(id);
  if (!celebration) notFound();

  const people = listParticipantsWithUsers(id);
  const byId = new Map(people.map((p) => [p.id, p]));
  const counts = wishCounts(id);
  const inHat = people.filter((p) => p.included);
  const pairs = inHat.filter((p) => p.assigned_to);
  const date = new Date(`${celebration.date}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "full", timeZone: "UTC" });

  return (
    <div className="fade-up mx-auto max-w-3xl">
      <AdminNav active="Celebrations" />
      <Link href="/admin/celebrations" className="mt-6 inline-block font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cream/50 hover:text-brass">
        ← All celebrations
      </Link>
      <h1 className="mt-2 font-display text-4xl italic text-cream">{celebration.name}</h1>
      <p className="mt-2 font-mono text-xs uppercase tracking-[0.15em] text-cream/55">
        {date}
        {celebration.gift_amount ? ` · ${celebration.gift_amount}` : ""} ·{" "}
        {celebration.drawn_at ? `drawing open · ${pairs.length}/${inHat.length} drawn` : "signing up"}
      </p>
      <Link href={`/c/${id}`} className="mt-3 inline-block text-sm text-brass underline underline-offset-4">
        Open the public page
      </Link>

      <section className="mt-10">
        <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-cream/50">People</h2>
        <ul className="mt-4 grid gap-2">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl bg-cream/[0.06] px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-cream">{p.name}</p>
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-cream/45">
                  {p.is_host ? (p.included ? "Host · exchanging" : "Host · organizing only") : "Guest"}
                  {" · "}
                  {p.username ? <span className="normal-case tracking-normal">@{p.username}</span> : p.claim_token ? "link not used yet" : "no account yet"}
                  {p.included ? ` · ${counts.get(p.id) ?? 0} wish${counts.get(p.id) === 1 ? "" : "es"}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-cream/50">Who drew whom</h2>
        {pairs.length === 0 ? (
          <p className="mt-4 text-cream/55">{celebration.drawn_at ? "Nobody has drawn a name yet." : "The drawing hasn't been opened yet."}</p>
        ) : (
          // Hidden until clicked, so a glance at the screen doesn't spoil anything.
          <details className="group mt-4 rounded-2xl border border-cranberry/40 bg-cranberry/10 p-4">
            <summary className="cursor-pointer list-none font-mono text-xs uppercase tracking-[0.2em] text-cream marker:hidden">
              <span className="group-open:hidden">Reveal {pairs.length} pairing{pairs.length === 1 ? "" : "s"} ▸</span>
              <span className="hidden group-open:inline">Hide pairings ▾</span>
            </summary>
            <ul className="mt-4 grid gap-2">
              {pairs.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-xl bg-pine/50 px-4 py-3 text-cream">
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="flex-none text-brass">gifts →</span>
                  <span className="min-w-0 flex-1 truncate text-right font-display italic">{byId.get(p.assigned_to!)?.name ?? "?"}</span>
                </li>
              ))}
            </ul>
            {pairs.length < inHat.length && (
              <p className="mt-3 text-sm text-cream/55">
                Still to draw: {inHat.filter((p) => !p.assigned_to).map((p) => p.name).join(", ")}
              </p>
            )}
          </details>
        )}
      </section>
    </div>
  );
}
