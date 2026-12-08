"use client";

import { useActionState, useRef } from "react";
import type { FormState } from "@/app/actions";

export function JoinForm({ action }: { action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form action={formAction} className="mt-8 grid gap-6">
      <label className="grid gap-1">
        <span className="field-label">Your name</span>
        <input
          key={state?.name ?? ""}
          ref={inputRef}
          name="name"
          required
          maxLength={60}
          autoFocus
          defaultValue={state?.name}
          placeholder="So Santa knows who you are"
          className="field"
        />
      </label>

      {state?.existingName && (
        <div role="alert" className="rounded-xl border-2 border-dashed border-cranberry/40 bg-cranberry/6 p-4 text-sm text-ink/80">
          <p className="font-display text-lg italic text-cranberry-dark">Are you {state.existingName}?</p>
          <p className="mt-1">
            Someone named <strong>{state.existingName}</strong> is already registered. If that&rsquo;s you, you&rsquo;re already on
            the list. Open this link on the phone or browser you signed up with to see your wish list and draw your name.
          </p>
          <p className="mt-2">Not you? Add your last name or an initial so everyone can tell you apart.</p>
          <button
            type="button"
            onClick={() => {
              const el = inputRef.current;
              if (!el) return;
              el.focus();
              el.setSelectionRange(el.value.length, el.value.length);
            }}
            className="mt-3 font-mono text-xs uppercase tracking-[0.18em] text-cranberry underline underline-offset-4"
          >
            That&rsquo;s not me, change my name
          </button>
        </div>
      )}

      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "Adding you to the list…" : "Count me in"}
      </button>
    </form>
  );
}
