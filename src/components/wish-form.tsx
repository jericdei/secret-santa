"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function WishForm({ action }: { action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="mt-8 grid gap-5 rounded-2xl bg-pine/[0.05] p-5">
      <label className="grid gap-1">
        <span className="field-label">I wish for…</span>
        <input name="item" required maxLength={120} placeholder="A cozy knitted scarf" className="field" />
      </label>
      <label className="grid gap-1">
        <span className="field-label">
          Link <span className="normal-case tracking-normal text-ink/50">(if applicable)</span>
        </span>
        <input name="url" type="text" inputMode="url" maxLength={2000} placeholder="https://…" className="field text-base not-italic" />
      </label>
      <label className="grid gap-1">
        <span className="field-label">
          Notes <span className="normal-case tracking-normal text-ink/50">(optional)</span>
        </span>
        <textarea
          name="note"
          rows={2}
          maxLength={300}
          placeholder="Size M, any color but yellow, the blue one if they have it…"
          className="field resize-y text-base not-italic"
        />
      </label>
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn justify-self-start">
        {pending ? "Writing…" : "+ Add to list"}
      </button>
    </form>
  );
}
