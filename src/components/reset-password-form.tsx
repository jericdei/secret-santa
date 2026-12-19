"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function ResetPasswordForm({ action }: { action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className="mt-6 grid gap-5">
      <label className="grid gap-1">
        <span className="field-label">New password</span>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </label>
      <label className="grid gap-1">
        <span className="field-label">Confirm password</span>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </label>
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
