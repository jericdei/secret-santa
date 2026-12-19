"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function LinkSpotButton({ label, action }: { label: string; action: () => Promise<FormState> }) {
  const [state, link, pending] = useActionState(action, undefined);
  return (
    <form action={link} className="mt-6 grid gap-3">
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "Saving…" : label}
      </button>
    </form>
  );
}
