"use client";

import { useTransition } from "react";

/** Host-only: issue a one-time link that moves a guest's spot to whatever account opens it (forgot password, lost account). */
export function RecoveryLinkButton({ name, action }: { name: string; action: () => Promise<void> }) {
  const [pending, start] = useTransition();
  const first = name.split(" ")[0];
  return (
    <button
      type="button"
      disabled={pending}
      title={`Make a one-time link so ${name} can get back in if they forgot their password`}
      onClick={() => {
        if (!window.confirm(`Make a one-time link for ${name}? Whoever opens it gets ${name}'s spot on their account, so send it only to ${name}.`)) return;
        start(() => action());
      }}
      className="flex-none rounded-full border border-cream/20 px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.15em] text-cream/55 transition hover:border-brass/50 hover:text-brass disabled:opacity-40"
    >
      {pending ? "Making…" : `${first}'s link`}
    </button>
  );
}
