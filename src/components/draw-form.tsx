"use client";

import { useActionState, useTransition } from "react";
import type { FormState } from "@/app/actions";

export function DrawForm({
  drawn,
  count,
  drawAction,
  resetAction,
}: {
  drawn: boolean;
  count: number;
  drawAction: (prev: FormState) => Promise<FormState>;
  resetAction: () => Promise<void>;
}) {
  const [state, draw, drawing] = useActionState(drawAction, undefined);
  const [resetting, start] = useTransition();

  if (drawn) {
    return (
      <div className="grid gap-3">
        <p className="font-display text-xl italic text-cream">Names are drawn ✶</p>
        <p className="text-sm text-cream/60">Everyone can now open their envelope on this page. New guests can&rsquo;t join until you reopen.</p>
        <button
          type="button"
          disabled={resetting}
          onClick={() => {
            if (window.confirm("Reopen the exchange? Everyone's current match will be erased.")) start(() => resetAction());
          }}
          className="justify-self-start font-mono text-xs uppercase tracking-[0.18em] text-cream/50 underline underline-offset-4 hover:text-cream"
        >
          {resetting ? "Reopening…" : "Reopen & clear the draw"}
        </button>
      </div>
    );
  }

  return (
    <form
      action={draw}
      onSubmit={(e) => {
        if (!window.confirm(`Draw names for ${count} people? Guests can't join after this unless you reopen.`)) e.preventDefault();
      }}
      className="grid gap-3"
    >
      <p className="text-sm text-cream/60">
        {count < 2 ? "You need at least two people in the hat before drawing." : "When everyone has joined, shake the hat. No one can draw themselves."}
      </p>
      {state?.error && <p className="rounded-lg bg-cranberry/20 px-4 py-2 text-sm text-cream">{state.error}</p>}
      <button type="submit" disabled={drawing || count < 2} className="btn w-full disabled:cursor-not-allowed">
        {drawing ? "Shaking the hat…" : "🎩  Draw names"}
      </button>
    </form>
  );
}
