"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";

export function NameEditor({
  name,
  isHost,
  action,
}: {
  name: string;
  isHost: boolean;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await action(prev, fd);
    if (!result?.error) setEditing(false);
    return result;
  }, undefined);

  if (!editing) {
    return (
      <div className="mb-10 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-cream/70">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">{isHost ? "Hosting as" : "Signed in as"}</span>
        <span className="font-display text-xl italic text-cream">{name}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="font-mono text-xs uppercase tracking-[0.18em] text-cream/50 underline underline-offset-4 hover:text-cream"
        >
          Edit name
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="mb-10 grid max-w-md gap-3">
      <label className="grid gap-1">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Your name</span>
        <input
          key={state?.name ?? name}
          name="name"
          required
          maxLength={60}
          autoFocus
          defaultValue={state?.name ?? name}
          onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
          className="rounded-xl border border-cream/25 bg-cream/[0.06] px-4 py-2.5 font-display text-xl italic text-cream outline-none focus:border-brass"
        />
      </label>
      {state?.error && <p className="rounded-lg bg-cranberry/20 px-4 py-2 text-sm text-cream">{state.error}</p>}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn px-5 py-2 text-[0.7rem]">
          {pending ? "Saving…" : "Save name"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="font-mono text-xs uppercase tracking-[0.18em] text-cream/50 underline underline-offset-4 hover:text-cream"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
