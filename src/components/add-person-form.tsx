"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function AddPersonForm({ action }: { action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="mt-5 grid gap-2">
      <div className="flex gap-2">
        <input
          key={state?.name ?? ""}
          name="name"
          required
          maxLength={60}
          defaultValue={state?.name}
          placeholder="Add someone by name"
          aria-label="Name of the person to add"
          className="min-w-0 flex-1 rounded-xl border border-cream/25 bg-cream/[0.06] px-4 py-2.5 text-cream outline-none placeholder:text-cream/35 focus:border-brass"
        />
        <button type="submit" disabled={pending} className="btn flex-none px-5 py-2 text-[0.7rem]">
          {pending ? "Adding…" : "+ Add"}
        </button>
      </div>
      {state?.error && <p className="rounded-lg bg-cranberry/20 px-4 py-2 text-sm text-cream">{state.error}</p>}
      <p className="text-xs text-cream/45">Each person you add gets a personal link to send them. They open it to claim their spot.</p>
    </form>
  );
}
