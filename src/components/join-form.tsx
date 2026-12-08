"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function JoinForm({ action }: { action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="mt-8 grid gap-6">
      <label className="grid gap-1">
        <span className="field-label">Your name</span>
        <input name="name" required maxLength={60} autoFocus placeholder="So Santa knows who you are" className="field" />
      </label>
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "Adding you to the list…" : "Count me in"}
      </button>
    </form>
  );
}
