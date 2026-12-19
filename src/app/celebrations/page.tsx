import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { listUserCelebrations, type UserCelebration } from "@/lib/data";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "My celebrations · Secret Santa", robots: { index: false } };

export default function CelebrationsPage() {
  return (
    <Suspense fallback={<p className="animate-pulse py-32 text-center font-display text-2xl italic text-cream/70">Checking the list twice…</p>}>
      <Celebrations />
    </Suspense>
  );
}

async function Celebrations() {
  await io(); // "upcoming" depends on today's date
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="fade-up mx-auto max-w-lg pt-10">
        <div className="tag-wrap -rotate-1">
          <div className="tag">
            <h1 className="mt-2 text-center font-display text-3xl italic">Your celebrations</h1>
            <p className="mt-3 text-center text-ink/65">Sign in to see every gift exchange you&rsquo;ve joined.</p>
            <AuthForm defaultMode="signin" />
          </div>
        </div>
      </div>
    );
  }

  const { upcoming, past } = listUserCelebrations(user.id);

  return (
    <div className="fade-up mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-brass">@{user.username}</p>
          <h1 className="mt-3 font-display text-4xl italic text-cream">Your celebrations</h1>
        </div>
        <Link href="/" className="btn">
          Start a new one
        </Link>
      </div>

      {upcoming.length + past.length === 0 ? (
        <p className="mt-10 text-cream/65">
          You haven&rsquo;t joined any celebrations yet. Open an invite link from your host, or start one yourself.
        </p>
      ) : (
        <>
          <Section title="Coming up" items={upcoming} />
          <Section title="Past" items={past} muted />
        </>
      )}
    </div>
  );
}

function Section({ title, items, muted }: { title: string; items: UserCelebration[]; muted?: boolean }) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-cream/50">{title}</h2>
      <ul className={`mt-4 grid gap-3 ${muted ? "opacity-70" : ""}`}>
        {items.map((c) => (
          <li key={c.id}>
            <CelebrationRow c={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function CelebrationRow({ c }: { c: UserCelebration }) {
  const d = new Date(`${c.date}T00:00:00Z`);
  const month = d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase();
  const year = d.getUTCFullYear();
  return (
    <Link
      href={`/c/${c.id}`}
      className="group flex items-center gap-4 rounded-2xl bg-cream/[0.06] px-4 py-4 transition hover:bg-cream/[0.1] sm:px-5"
    >
      <div className="grid w-14 flex-none place-items-center rounded-xl border border-brass/40 py-2 text-center">
        <span className="font-mono text-[0.6rem] tracking-[0.2em] text-brass">{month}</span>
        <span className="font-display text-2xl leading-none italic text-cream">{d.getUTCDate()}</span>
        <span className="font-mono text-[0.55rem] text-cream/40">{year}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-xl italic text-cream group-hover:text-brass">{c.name}</p>
        <p className="mt-1 font-mono text-[0.65rem] uppercase tracking-[0.15em] text-cream/45">
          {c.is_host ? "You're hosting" : `Hosted by ${c.host_name ?? "someone"}`} · as {c.my_name} · {c.people}{" "}
          {c.people === 1 ? "person" : "people"}
          {c.gift_amount ? ` · ${c.gift_amount}` : ""}
        </p>
      </div>
      <Status c={c} />
    </Link>
  );
}

function Status({ c }: { c: UserCelebration }) {
  const [label, tone] = !c.drawn_at
    ? ["Signing up", "border-cream/20 text-cream/55"]
    : !c.included
      ? ["Organizing", "border-cream/20 text-cream/55"]
      : c.has_drawn
        ? ["Name drawn ✓", "border-pine-3/60 text-pine-3"]
        : ["Draw your name", "border-cranberry/60 bg-cranberry/15 text-cream"];
  return (
    <span className={`hidden flex-none rounded-full border px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.15em] sm:inline ${tone}`}>
      {label}
    </span>
  );
}
