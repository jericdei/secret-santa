import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import QRCode from "qrcode";
import {
  drawNamesAction,
  joinCelebrationAction,
  addWishAction,
  removeParticipantAction,
  removeWishAction,
  resetDrawAction,
  toggleHostIncludedAction,
} from "@/app/actions";
import { getCelebration, getParticipant, listParticipants, listWishlist, wishCounts } from "@/lib/data";
import type { Celebration, Participant } from "@/lib/db";
import { getCurrentParticipant } from "@/lib/session";
import { JoinForm } from "@/components/join-form";
import { WishForm } from "@/components/wish-form";
import { CopyLink } from "@/components/copy-link";
import { DrawForm } from "@/components/draw-form";
import { Envelope } from "@/components/envelope";
import { HostIncludedToggle } from "@/components/host-included-toggle";
import { IconButton } from "@/components/icon-button";

export default function CelebrationPage({ params }: PageProps<"/c/[id]">) {
  return (
    <Suspense fallback={<LoadingTag />}>
      <Celebration params={params} />
    </Suspense>
  );
}

function LoadingTag() {
  return (
    <div className="grid place-items-center py-32">
      <p className="animate-pulse font-display text-2xl italic text-cream/70">Checking the list twice…</p>
    </div>
  );
}

async function Celebration({ params }: { params: PageProps<"/c/[id]">["params"] }) {
  const { id } = await params;
  await io(); // sync SQLite reads + current date must run at request time, not in the prerendered shell
  const celebration = getCelebration(id);
  if (!celebration) notFound();

  const me = await getCurrentParticipant(id);
  const participants = listParticipants(id);

  return (
    <div className="fade-up">
      <CelebrationHeader celebration={celebration} />
      {me ? (
        <Dashboard celebration={celebration} me={me} participants={participants} />
      ) : (
        <JoinCard celebration={celebration} participants={participants} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function formatDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return {
    long: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }),
    month: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase(),
    day: d.getUTCDate(),
  };
}

function sleepsUntil(iso: string) {
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - todayUtc) / 86_400_000);
}

function CelebrationHeader({ celebration }: { celebration: Celebration }) {
  const date = formatDate(celebration.date);
  const sleeps = sleepsUntil(celebration.date);
  return (
    <section className="mb-14 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-brass">
          {sleeps > 1 ? `${sleeps} sleeps to go` : sleeps === 1 ? "One more sleep!" : sleeps === 0 ? "It's today!" : "Hope it was merry"}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl leading-none text-cream sm:text-6xl [font-variation-settings:'SOFT'_100,'WONK'_1]">
          {celebration.name}
        </h1>
        <p className="mt-3 text-cream/70">{date.long}</p>
      </div>
      <div className="flex gap-3">
        <div className="stamp bg-cream text-cranberry mix-blend-normal">
          <div>
            <div className="font-mono text-[0.6rem] tracking-[0.2em]">{date.month}</div>
            <div className="font-display text-4xl leading-none">{date.day}</div>
            <div className="font-mono text-[0.55rem] tracking-[0.2em]">PARTY</div>
          </div>
        </div>
        {celebration.gift_amount && (
          <div className="stamp rotate-[7deg] bg-cream text-pine mix-blend-normal">
            <div className="px-2">
              <div className="font-mono text-[0.55rem] tracking-[0.2em]">BUDGET</div>
              <div className="font-display text-xl italic leading-tight break-all">{celebration.gift_amount}</div>
              <div className="font-mono text-[0.55rem] tracking-[0.2em]">PER GIFT</div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function JoinCard({ celebration, participants }: { celebration: Celebration; participants: Participant[] }) {
  const host = participants.find((p) => p.is_host);
  return (
    <div className="mx-auto max-w-lg pt-10">
      <div className="tag-wrap -rotate-1">
        <div className="tag">
          <p className="field-label text-center">You&rsquo;re invited{host ? ` by ${host.name}` : ""}</p>
          <h2 className="mt-2 text-center font-display text-3xl italic">Join the exchange</h2>
          {celebration.drawn_at ? (
            <p className="mt-6 text-center text-ink/70">
              Names have already been drawn for this celebration. Ask the host to reopen it if you&rsquo;d like to join.
            </p>
          ) : (
            <>
              <p className="mt-3 text-center text-ink/65">
                {participants.length === 1 ? "1 person has" : `${participants.length} people have`} signed up so far.
              </p>
              <JoinForm action={joinCelebrationAction.bind(null, celebration.id)} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function Dashboard({
  celebration,
  me,
  participants,
}: {
  celebration: Celebration;
  me: Participant;
  participants: Participant[];
}) {
  const myWishes = listWishlist(me.id);
  const giftee = me.assigned_to ? getParticipant(me.assigned_to) : null;
  const gifteeWishes = giftee ? listWishlist(giftee.id) : [];

  return (
    <div className="grid gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
      <div className="grid content-start gap-16">
        {giftee && (
          <Envelope santaName={me.name} gifteeName={giftee.name}>
            {gifteeWishes.length ? (
              <ul className="grid gap-2">
                {gifteeWishes.map((w) => (
                  <li key={w.id} className="flex items-baseline gap-2">
                    <span className="text-cranberry">✶</span>
                    {w.url ? (
                      <a href={w.url} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-cranberry/40 underline-offset-4 hover:decoration-cranberry">
                        {w.name}
                      </a>
                    ) : (
                      <span>{w.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink/60">No wishes yet. Time to get creative, or peek again later.</p>
            )}
          </Envelope>
        )}

        {me.included ? (
          <div className="tag-wrap rotate-[0.6deg]">
            <div className="tag">
              <p className="field-label">Dear Santa,</p>
              <h2 className="mt-1 font-display text-3xl italic">{me.name}&rsquo;s wish list</h2>
              <p className="mt-2 text-sm text-ink/60">Only your Secret Santa sees this, once names are drawn.</p>

              <ul className="mt-6 grid gap-1">
                {myWishes.map((w, i) => (
                  <li key={w.id} className="group flex items-center gap-3 border-b border-dashed border-ink/15 py-2">
                    <span className="w-6 font-mono text-xs text-cranberry">{String(i + 1).padStart(2, "0")}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-lg italic">{w.name}</p>
                      {w.url && (
                        <a href={w.url} target="_blank" rel="noopener noreferrer nofollow" className="block truncate font-mono text-xs text-pine-3 underline underline-offset-2">
                          {w.url.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                    </div>
                    <IconButton action={removeWishAction.bind(null, celebration.id, w.id)} label={`Remove ${w.name}`} />
                  </li>
                ))}
                {myWishes.length === 0 && (
                  <li className="py-3 font-display text-lg italic text-ink/45">Your list is empty. What&rsquo;s on your mind?</li>
                )}
              </ul>

              <WishForm action={addWishAction.bind(null, celebration.id)} />
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-cream/25 p-8 text-cream/75">
            <h2 className="font-display text-2xl italic text-cream">You&rsquo;re running the workshop</h2>
            <p className="mt-2">
              You&rsquo;re hosting without exchanging gifts, so there&rsquo;s no wish list for you. Want in? Tick &ldquo;Put my name in the
              hat&rdquo; in the host panel.
            </p>
          </div>
        )}
      </div>

      <div className="grid content-start gap-10">
        {me.is_host ? (
          <HostPanel celebration={celebration} me={me} participants={participants} />
        ) : (
          <GuestList participants={participants} meId={me.id} />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function shareUrl(id: string) {
  if (process.env.APP_URL) return `${process.env.APP_URL.replace(/\/$/, "")}/c/${id}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  return `${proto}://${host}/c/${id}`;
}

async function HostPanel({
  celebration,
  me,
  participants,
}: {
  celebration: Celebration;
  me: Participant;
  participants: Participant[];
}) {
  const url = await shareUrl(celebration.id);
  const qrSvg = await QRCode.toString(url, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#0c2a21", light: "#00000000" },
  });
  const counts = wishCounts(celebration.id);
  const inHat = participants.filter((p) => p.included).length;
  const drawn = !!celebration.drawn_at;

  return (
    <>
      <section className="rounded-[2rem] bg-cream p-6 text-ink shadow-[0_20px_40px_rgba(0,0,0,0.35)] sm:p-8">
        <div className="flex items-center justify-between">
          <p className="field-label">Host panel · Invite</p>
          <span className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-pine-3">Scan to join</span>
        </div>
        <div className="mt-5 grid gap-6 sm:grid-cols-[180px_1fr] sm:items-center">
          <div className="relative mx-auto w-[180px] rounded-2xl bg-paper p-4 ring-2 ring-pine/80 ring-offset-4 ring-offset-cream">
            <div className="[&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <span className="absolute -right-3 -top-3 grid size-9 place-items-center rounded-full bg-cranberry font-display text-lg italic text-cream seal">
              S
            </span>
          </div>
          <div>
            <p className="text-sm text-ink/65">Share this link or let guests scan the code. Each person joins with their name and fills in a wish list.</p>
            <CopyLink url={url} />
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-cream/15 bg-pine-2/80 p-6 backdrop-blur sm:p-8">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl italic text-cream">The nice list</h2>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">{inHat} in the hat</span>
        </div>

        <ul className="mt-5 grid gap-2">
          {participants.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl bg-cream/[0.06] px-4 py-3">
              <span className="grid size-8 flex-none place-items-center rounded-full bg-cranberry font-display italic text-cream">
                {p.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-cream">
                  {p.name}
                  {p.id === me.id && <span className="text-cream/50"> (you)</span>}
                </p>
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-cream/45">
                  {p.is_host ? (p.included ? "Host · exchanging" : "Host · organizing only") : "Guest"}
                  {p.included ? ` · ${counts.get(p.id) ?? 0} wish${counts.get(p.id) === 1 ? "" : "es"}` : ""}
                </p>
              </div>
              {!p.is_host && !drawn && (
                <IconButton action={removeParticipantAction.bind(null, celebration.id, p.id)} label={`Remove ${p.name}`} tone="light" confirm={`Remove ${p.name} from the exchange?`} />
              )}
            </li>
          ))}
        </ul>

        {!drawn && (
          <HostIncludedToggle included={!!me.included} action={toggleHostIncludedAction.bind(null, celebration.id)} />
        )}

        <div className="mt-6 border-t border-cream/10 pt-6">
          <DrawForm
            drawn={drawn}
            count={inHat}
            drawAction={drawNamesAction.bind(null, celebration.id)}
            resetAction={resetDrawAction.bind(null, celebration.id)}
          />
        </div>
      </section>
    </>
  );
}

function GuestList({ participants, meId }: { participants: Participant[]; meId: string }) {
  const people = participants.filter((p) => p.included);
  return (
    <section className="rounded-[2rem] border border-cream/15 bg-pine-2/80 p-6 backdrop-blur sm:p-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-2xl italic text-cream">Who&rsquo;s in</h2>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">{people.length} elves</span>
      </div>
      <ul className="mt-5 flex flex-wrap gap-2">
        {people.map((p) => (
          <li key={p.id} className="rounded-full border border-cream/20 px-4 py-1.5 text-sm text-cream/85">
            {p.name}
            {p.id === meId && <span className="text-cream/45"> (you)</span>}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-cream/55">The host will draw names when everyone&rsquo;s in. Check back here to open your envelope.</p>
    </section>
  );
}
