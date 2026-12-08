"use client";

import { useActionState, useTransition } from "react";
import type { FormState } from "@/app/actions";

/** Host control: open the hat so everyone can draw their own name. */
export function OpenDrawingForm({
  open,
  count,
  drawnCount,
  openAction,
  resetAction,
}: {
  open: boolean;
  count: number;
  drawnCount: number;
  openAction: (prev: FormState) => Promise<FormState>;
  resetAction: () => Promise<void>;
}) {
  const [state, openDrawing, opening] = useActionState(openAction, undefined);
  const [resetting, start] = useTransition();

  if (open) {
    const done = drawnCount >= count;
    return (
      <div className="grid gap-3">
        <p className="font-display text-xl italic text-cream">{done ? "Everyone has drawn a name ✶" : "The drawing is open ✶"}</p>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass">
          {drawnCount} of {count} have drawn
        </p>
        <p className="text-sm text-cream/60">
          {done
            ? "Every Santa has a name. Nobody, not even you, can see who got whom."
            : "Remind everyone to open this page and tap “Draw a name”. Registration is closed while the drawing is open."}
        </p>
        <button
          type="button"
          disabled={resetting}
          onClick={() => {
            if (window.confirm("Close the drawing and erase every name drawn so far? Everyone will have to draw again.")) start(() => resetAction());
          }}
          className="justify-self-start font-mono text-xs uppercase tracking-[0.18em] text-cream/50 underline underline-offset-4 hover:text-cream"
        >
          {resetting ? "Resetting…" : "Close the drawing & start over"}
        </button>
      </div>
    );
  }

  return (
    <form
      action={openDrawing}
      onSubmit={(e) => {
        if (!window.confirm(`Open the drawing for ${count} people? Registration closes and everyone can draw their own name.`)) e.preventDefault();
      }}
      className="grid gap-3"
    >
      <p className="text-sm text-cream/60">
        {count < 2
          ? "You need at least two people in the hat before opening the drawing."
          : "When everyone has registered, open the drawing. Each person then draws their own name on this page. You won't see who got whom."}
      </p>
      {state?.error && <p className="rounded-lg bg-cranberry/20 px-4 py-2 text-sm text-cream">{state.error}</p>}
      <button type="submit" disabled={opening || count < 2} className="btn w-full disabled:cursor-not-allowed">
        {opening ? "Opening the hat…" : "🎩  Open the drawing"}
      </button>
    </form>
  );
}

/** Participant control: draw your own name from the hat. */
export function DrawNameButton({ action }: { action: (prev: FormState) => Promise<FormState> }) {
  const [state, draw, drawing] = useActionState(action, undefined);
  return (
    <form action={draw} className="mt-6 grid gap-3">
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={drawing} className="btn w-full">
        {drawing ? "Reaching into the hat…" : "🎩  Draw a name"}
      </button>
    </form>
  );
}
