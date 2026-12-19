import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import QRCode from "qrcode";
import {
  drawNameAction,
  hostAddParticipantAction,
  issueClaimLinkAction,
  joinCelebrationAction,
  linkLegacySpotAction,
  openDrawingAction,
  addWishAction,
  removeParticipantAction,
  removeWishAction,
  renameAction,
  resetDrawAction,
  toggleHostIncludedAction,
  updateDetailsAction,
  updateWishAction,
} from "@/app/actions";
import { getCelebration, getParticipant, getParticipantByUser, listParticipants, listWishlist, wishCounts } from "@/lib/data";
import type { Celebration, Participant } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { getLegacyParticipant } from "@/lib/session";
import { getBaseUrl } from "@/lib/url";
import { JoinForm } from "@/components/join-form";
import { WishForm } from "@/components/wish-form";
import { WishItem } from "@/components/wish-item";
import { CopyLink } from "@/components/copy-link";
import { DrawNameButton, OpenDrawingForm } from "@/components/draw-form";
import { Envelope } from "@/components/envelope";
import { HostIncludedToggle } from "@/components/host-included-toggle";
import { IconButton } from "@/components/icon-button";
import { NameEditor } from "@/components/name-editor";
import { DetailsEditor } from "@/components/details-editor";
import { AddPersonForm } from "@/components/add-person-form";
import { CopyButton } from "@/components/copy-button";
import { RecoveryLinkButton } from "@/components/recovery-link-button";
import { AuthForm } from "@/components/auth-form";
import { LinkSpotButton } from "@/components/link-spot-button";

export async function generateMetadata({ params }: PageProps<"/c/[id]">): Promise<Metadata> {
  const { id } = await params;
  await io();
  const metadataBase = new URL(await getBaseUrl());
  const celebration = getCelebration(id);
  if (!celebration) return { metadataBase, title: "Secret Santa" };
  const host = listParticipants(id).find((p) => p.is_host);
  const title = `${celebration.name} · Secret Santa`;
  const description = `${host ? `${host.name} invited you` : "You're invited"} to a gift exchange on ${formatDate(celebration.date).long}${
    celebration.gift_amount ? `, ${celebration.gift_amount} per gift` : ""
  }. Join, add your wish list, and draw a name.`;
  return { metadataBase, title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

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

  const user = await getCurrentUser();
  const me = user ? getParticipantByUser(id, user.id) : null;
  // Joined on this browser before accounts existed: they must make an account before going on.
  const legacy = me ? null : await getLegacyParticipant(id);
  const participants = listParticipants(id);

  return (
    <div className="fade-up">
      <CelebrationHeader celebration={celebration} />
      {me ? (
        <Dashboard celebration={celebration} me={me} participants={participants} />
      ) : legacy ? (
        <UpgradeCard celebration={celebration} spotName={legacy.name} user={user} />
      ) : (
        <JoinCard celebration={celebration} participants={participants} user={user} />
      )}
    </div>
  );
}

function UpgradeCard({ celebration, spotName, user }: { celebration: Celebration; spotName: string; user: CurrentUser | null }) {
  return (
    <div className="mx-auto max-w-lg pt-10">
      <div className="tag-wrap -rotate-1">
        <div className="tag">
          <p className="field-label text-center">Welcome back, {spotName}</p>
          <h2 className="mt-2 text-center font-display text-3xl italic">Keep your spot safe</h2>
          {user ? (
            <>
              <p className="mt-3 text-center text-ink/65">
                You&rsquo;re signed in as <strong>@{user.username}</strong>. Save {spotName}&rsquo;s spot to this account so you can open
                it from any device.
              </p>
              <LinkSpotButton label={`Save to @${user.username}`} action={linkLegacySpotAction.bind(null, celebration.id)} />
            </>
          ) : (
            <>
              <p className="mt-3 text-center text-ink/65">
                We now use accounts so you never lose your wish list or drawn name. Create one to keep going. If you already have one
                from another celebration, sign in instead.
              </p>
              <AuthForm link={celebration.id} />
            </>
          )}
        </div>
      </div>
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

function JoinCard({
  celebration,
  participants,
  user,
}: {
  celebration: Celebration;
  participants: Participant[];
  user: CurrentUser | null;
}) {
  const host = participants.find((p) => p.is_host);
  const closed = !!celebration.drawn_at;
  return (
    <div className="mx-auto max-w-lg pt-10">
      <div className="tag-wrap -rotate-1">
        <div className="tag">
          <p className="field-label text-center">You&rsquo;re invited{host ? ` by ${host.name}` : ""}</p>
          <h2 className="mt-2 text-center font-display text-3xl italic">{user || !closed ? "Join the exchange" : "Sign in"}</h2>
          {user && closed ? (
            <p className="mt-6 text-center text-ink/70">
              The drawing has already started, so registration is closed. If you joined with a different account, sign out and sign in
              with that one. Otherwise, ask {host ? host.name : "the organizer"}.
            </p>
          ) : user ? (
            <>
              <p className="mt-3 text-center text-ink/65">
                {participants.length === 1 ? "1 person has" : `${participants.length} people have`} signed up so far.
              </p>
              <JoinForm action={joinCelebrationAction.bind(null, celebration.id)} />
            </>
          ) : (
            <>
              <p className="mt-3 text-center text-ink/65">
                {closed
                  ? "The drawing has started. If you already joined, sign in to see your wish list and draw your name."
                  : "Create an account to join, or sign in if you already have one. Already joined? Signing in takes you to your spot."}
              </p>
              <AuthForm defaultMode={closed ? "signin" : "signup"} />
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
  const host = participants.find((p) => p.is_host);

  return (
    <>
      <NameEditor name={me.name} isHost={!!me.is_host} action={renameAction.bind(null, celebration.id)} />
      <div className="grid gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <div className="grid content-start gap-16">
          {giftee && (
            <Envelope santaName={me.name} gifteeName={giftee.name}>
              {gifteeWishes.length ? (
                <ul className="grid gap-2">
                  {gifteeWishes.map((w) => (
                    <li key={w.id} className="flex items-baseline gap-2">
                      <span className="text-cranberry">✶</span>
                      <div className="min-w-0">
                      {w.url ? (
                        <a href={w.url} target="_blank" rel="noopener noreferrer nofollow" className="underline decoration-cranberry/40 underline-offset-4 hover:decoration-cranberry">
                          {w.name}
                        </a>
                      ) : (
                        <span>{w.name}</span>
                      )}
                      {w.note && <span className="mt-0.5 block whitespace-pre-line text-sm text-ink/60">{w.note}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-ink/60">No wishes yet. Time to get creative, or peek again later.</p>
              )}
            </Envelope>
          )}

          {me.included ? (
            <NextSteps celebration={celebration} me={me} hasWishes={myWishes.length > 0} hostName={host?.name} />
          ) : null}

          {me.included ? (
            <div className="tag-wrap rotate-[0.6deg]">
              <div className="tag">
                <p className="field-label">Dear Santa,</p>
                <h2 className="mt-1 font-display text-3xl italic">{me.name}&rsquo;s wish list</h2>
                <p className="mt-2 text-sm text-ink/60">Only your Secret Santa sees this, once names are drawn.</p>

                <ul className="mt-6 grid gap-1">
                  {myWishes.map((w, i) => (
                    <WishItem
                      key={w.id}
                      wish={w}
                      index={i}
                      updateAction={updateWishAction.bind(null, celebration.id, w.id)}
                      removeAction={removeWishAction.bind(null, celebration.id, w.id)}
                    />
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
            <GuestList participants={participants} meId={me.id} drawingOpen={!!celebration.drawn_at} />
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

function NextSteps({
  celebration,
  me,
  hasWishes,
  hostName,
}: {
  celebration: Celebration;
  me: Participant;
  hasWishes: boolean;
  hostName?: string;
}) {
  const drawingOpen = !!celebration.drawn_at;
  const drawn = !!me.assigned_to;
  const organizer = me.is_host ? "you" : (hostName ?? "the organizer");

  const steps: { label: string; done: boolean }[] = [
    { label: "Register for the exchange", done: true },
    { label: "Add a few wishes to your list", done: hasWishes },
    { label: me.is_host ? "Open the drawing from the host panel" : `Wait for ${organizer} to open the drawing`, done: drawingOpen },
    { label: "Draw a name from the hat", done: drawn },
    { label: `Shop for a gift${celebration.gift_amount ? ` (around ${celebration.gift_amount})` : ""} and keep it secret`, done: false },
  ];

  let title: string;
  let body: ReactNode;
  if (drawn) {
    title = "Your name is drawn ✶";
    body = (
      <>
        Open your envelope above to see who you&rsquo;re gifting and what&rsquo;s on their wish list. Keep it to yourself, and bring your
        wrapped gift on {formatDate(celebration.date).long}. You can still add to your own wish list below.
      </>
    );
  } else if (drawingOpen) {
    title = "The hat is open!";
    body = (
      <>
        It&rsquo;s your turn. Tap the button to draw the person you&rsquo;ll be Secret Santa for. You can&rsquo;t draw yourself, and
        nobody else will see who you got.
        {!hasWishes && " Don't forget to add a few wishes below so your own Santa has some ideas."}
      </>
    );
  } else if (!hasWishes) {
    title = `Welcome to the list, ${me.name}!`;
    body = (
      <>
        Next, add a few things you&rsquo;d love to your wish list below. Your Secret Santa will see it once they draw your name.
      </>
    );
  } else if (me.is_host) {
    title = "You're all set";
    body = (
      <>
        Your wish list is in. When everyone has registered, open the drawing from the host panel. Then everyone, you included, draws
        their own name on this page.
      </>
    );
  } else {
    title = "Sit back and relax ✶";
    body = (
      <>
        You&rsquo;re registered and your wish list is in. Now sit back and relax while you wait for {organizer} to open the drawing.
        When it opens, come back to this page and tap <strong>&ldquo;Draw a name&rdquo;</strong>. Bookmark this page and use the same
        phone or browser. It&rsquo;s how we know it&rsquo;s you.
      </>
    );
  }

  return (
    <section className="tag-wrap -rotate-[0.4deg]">
      <div className="tag">
        <p className="field-label">What&rsquo;s next</p>
        <h2 className="mt-1 font-display text-3xl italic">{title}</h2>
        <p className="mt-3 text-ink/75">{body}</p>

        {drawingOpen && !drawn && <DrawNameButton action={drawNameAction.bind(null, celebration.id)} />}

        <ol className="mt-6 grid gap-2 border-t border-dashed border-ink/15 pt-5">
          {steps.map((s, i) => (
            <li key={s.label} className={`flex items-center gap-3 text-sm ${s.done ? "text-ink/45 line-through decoration-ink/25" : "text-ink/80"}`}>
              <span
                className={`grid size-6 flex-none place-items-center rounded-full font-mono text-[0.65rem] no-underline ${
                  s.done ? "bg-pine text-cream" : "border border-ink/25 text-ink/50"
                }`}
              >
                {s.done ? "✓" : i + 1}
              </span>
              {s.label}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

async function shareUrl(id: string) {
  return `${await getBaseUrl()}/c/${id}`;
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
  const drawnCount = participants.filter((p) => p.included && p.assigned_to).length;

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
            <p className="text-sm text-ink/65">Share this link or let guests scan the code. Each person joins with their name, fills in a wish list, then draws their own name once you open the drawing.</p>
            <CopyLink url={url} />
          </div>
        </div>
      </section>

      <DetailsEditor
        name={celebration.name}
        date={celebration.date}
        dateLabel={formatDate(celebration.date).long}
        giftAmount={celebration.gift_amount}
        action={updateDetailsAction.bind(null, celebration.id)}
      />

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
                  {drawn && p.included ? (p.assigned_to ? " · drawn ✓" : " · yet to draw") : ""}
                  {p.claim_token ? " · link not opened yet" : ""}
                </p>
              </div>
              {p.claim_token ? (
                <CopyButton text={`${url}/claim/${p.claim_token}`} label={`Copy ${p.name.split(" ")[0]}'s link`} />
              ) : (
                !p.is_host && <RecoveryLinkButton name={p.name} action={issueClaimLinkAction.bind(null, celebration.id, p.id)} />
              )}
              {!p.is_host && !drawn && (
                <IconButton action={removeParticipantAction.bind(null, celebration.id, p.id)} label={`Remove ${p.name}`} tone="light" confirm={`Remove ${p.name} from the exchange?`} />
              )}
            </li>
          ))}
        </ul>

        {!drawn && <AddPersonForm action={hostAddParticipantAction.bind(null, celebration.id)} />}

        {!drawn && (
          <HostIncludedToggle included={!!me.included} action={toggleHostIncludedAction.bind(null, celebration.id)} />
        )}

        <div className="mt-6 border-t border-cream/10 pt-6">
          <OpenDrawingForm
            open={drawn}
            count={inHat}
            drawnCount={drawnCount}
            openAction={openDrawingAction.bind(null, celebration.id)}
            resetAction={resetDrawAction.bind(null, celebration.id)}
          />
        </div>
      </section>
    </>
  );
}

function GuestList({ participants, meId, drawingOpen }: { participants: Participant[]; meId: string; drawingOpen: boolean }) {
  const people = participants.filter((p) => p.included);
  const drawnCount = people.filter((p) => p.assigned_to).length;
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
      <p className="mt-6 text-sm text-cream/55">
        {drawingOpen
          ? `The drawing is open. ${drawnCount} of ${people.length} have drawn a name.`
          : "The organizer will open the drawing once everyone's in. Check back here to draw your name."}
      </p>
    </section>
  );
}
