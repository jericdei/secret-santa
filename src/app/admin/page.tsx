import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createResetLinkAction } from "@/app/actions";
import { getCurrentUser, listUsers } from "@/lib/auth";
import { ResetLinkButton } from "@/components/reset-link-button";

export const metadata: Metadata = { title: "Users · Secret Santa", robots: { index: false } };

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="animate-pulse py-32 text-center font-display text-2xl italic text-cream/70">Checking the list twice…</p>}>
      <Users />
    </Suspense>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const timeFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

async function Users() {
  const me = await getCurrentUser();
  if (!me?.isAdmin) notFound(); // don't advertise that the page exists
  const users = listUsers();

  return (
    <div className="fade-up mx-auto max-w-3xl">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-brass">Admin</p>
      <h1 className="mt-3 font-display text-4xl italic text-cream">Users</h1>
      <p className="mt-3 max-w-xl text-cream/65">
        Make a reset link for someone who forgot their password. It works once, for 24 hours, and signs them out everywhere. Send it to
        them yourself. It&rsquo;s only shown once.
      </p>

      <ul className="mt-8 grid gap-2">
        {users.map((u) => {
          const isMe = u.id === me.id;
          return (
            <li key={u.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-cream/[0.06] px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-cream">
                  @{u.username}
                  {isMe && <span className="text-cream/50"> (admin, you)</span>}
                </p>
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-cream/45">
                  Joined {dateFmt.format(new Date(`${u.created_at.replace(" ", "T")}Z`))} · {u.spots} celebration{u.spots === 1 ? "" : "s"}
                  {u.reset_expires_at ? ` · reset link open until ${timeFmt.format(new Date(u.reset_expires_at))}` : ""}
                </p>
              </div>
              {!isMe && <ResetLinkButton username={u.username} action={createResetLinkAction.bind(null, u.id)} />}
            </li>
          );
        })}
      </ul>
      {users.length === 0 && <p className="mt-8 text-cream/55">No users yet.</p>}
    </div>
  );
}
