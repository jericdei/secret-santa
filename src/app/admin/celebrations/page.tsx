import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listAllCelebrations, type AdminCelebrationRow } from "@/lib/data";
import { AdminNav } from "@/components/admin-nav";

export const metadata: Metadata = { title: "Celebrations · Admin · Secret Santa", robots: { index: false } };

export default function AdminCelebrationsPage() {
  return (
    <Suspense fallback={<p className="animate-pulse py-32 text-center font-display text-2xl italic text-cream/70">Checking the list twice…</p>}>
      <AllCelebrations />
    </Suspense>
  );
}

async function AllCelebrations() {
  const me = await getCurrentUser();
  if (!me?.isAdmin) notFound();
  const celebrations = listAllCelebrations();

  return (
    <div className="fade-up mx-auto max-w-3xl">
      <AdminNav active="Celebrations" />
      <h1 className="mt-5 font-display text-4xl italic text-cream">Celebrations</h1>
      <p className="mt-3 text-cream/65">
        {celebrations.length} celebration{celebrations.length === 1 ? "" : "s"}, latest date first. Open one to see its guests and
        who drew whom.
      </p>

      <ul className="mt-8 grid gap-2">
        {celebrations.map((c) => (
          <li key={c.id}>
            <Row c={c} />
          </li>
        ))}
      </ul>
      {celebrations.length === 0 && <p className="mt-8 text-cream/55">No celebrations yet.</p>}
    </div>
  );
}

function Row({ c }: { c: AdminCelebrationRow }) {
  const date = new Date(`${c.date}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
  const status = !c.drawn_at ? "Signing up" : c.drawn === c.people ? "All drawn" : `${c.drawn}/${c.people} drawn`;
  return (
    <Link
      href={`/admin/celebrations/${c.id}`}
      className="group flex items-center gap-4 rounded-xl bg-cream/[0.06] px-4 py-3 transition hover:bg-cream/[0.1]"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-cream group-hover:text-brass">{c.name}</p>
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-cream/45">
          {date} · host {c.host_name ?? "?"} · {c.guests} {c.guests === 1 ? "person" : "people"}
          {c.gift_amount ? ` · ${c.gift_amount}` : ""}
        </p>
      </div>
      <span className="flex-none rounded-full border border-cream/20 px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.15em] text-cream/55">
        {status}
      </span>
    </Link>
  );
}
