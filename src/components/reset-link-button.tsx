"use client";

import { useActionState } from "react";
import type { ResetLinkState } from "@/app/actions";
import { CopyButton } from "@/components/copy-button";

export function ResetLinkButton({ username, action }: { username: string; action: () => Promise<ResetLinkState> }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (!window.confirm(`Make a password reset link for @${username}? Any earlier unused link for them stops working.`)) e.preventDefault();
      }}
      className="flex basis-full flex-wrap items-center justify-end gap-2 sm:basis-auto"
    >
      {state?.error && <span className="text-sm text-cranberry">{state.error}</span>}
      {state?.url && (
        <>
          <input readOnly value={state.url} onFocus={(e) => e.currentTarget.select()} className="w-56 rounded-full bg-pine/60 px-3 py-1 font-mono text-[0.65rem] text-cream/80" />
          <CopyButton text={state.url} label="Copy link" />
        </>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex-none rounded-full border border-cream/20 px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.15em] text-cream/55 transition hover:border-brass/50 hover:text-brass disabled:opacity-40"
      >
        {pending ? "Making…" : state?.url ? "New link" : "Reset link"}
      </button>
    </form>
  );
}
