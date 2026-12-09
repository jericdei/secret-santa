"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function ClaimButton({ name, action }: { name: string; action: () => Promise<FormState> }) {
  const [state, claim, pending] = useActionState(action, undefined);
  return (
    <form action={claim} className="mt-8 grid gap-3">
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? "Claiming…" : `Yes, I'm ${name}`}
      </button>
    </form>
  );
}
