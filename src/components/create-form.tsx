"use client";

import { useActionState } from "react";
import { createCelebrationAction } from "@/app/actions";

export function CreateForm() {
  const [state, action, pending] = useActionState(createCelebrationAction, undefined);

  return (
    <form action={action} className="mt-8 grid gap-6">
      <label className="grid gap-1">
        <span className="field-label">Celebration name</span>
        <input name="name" required maxLength={120} placeholder="Office Holiday Party 2026" className="field" />
      </label>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="field-label">Celebration date</span>
          <input name="date" type="date" required className="field not-italic" />
        </label>
        <label className="grid gap-1">
          <span className="field-label">
            Gift amount <span className="normal-case tracking-normal text-ink/50">(optional)</span>
          </span>
          <input name="giftAmount" maxLength={40} placeholder="₱500 / $25" className="field" />
        </label>
      </div>

      <div className="my-1 flex items-center gap-3 text-cranberry/60" aria-hidden>
        <span className="h-px flex-1 bg-current" />
        <span className="font-display italic">and you are…</span>
        <span className="h-px flex-1 bg-current" />
      </div>

      <label className="grid gap-1">
        <span className="field-label">Host&rsquo;s name</span>
        <input name="hostName" required maxLength={60} placeholder="Your name" className="field" />
      </label>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-pine/[0.05] p-4">
        <input type="checkbox" name="hostIncluded" defaultChecked className="holly-check mt-0.5" />
        <span>
          <span className="block font-medium">Put my name in the hat too</span>
          <span className="block text-sm text-ink/60">Untick this if you&rsquo;re only organizing and not exchanging gifts.</span>
        </span>
      </label>

      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}

      <button type="submit" disabled={pending} className="btn mt-2 w-full">
        {pending ? "Wrapping it up…" : "Create & get the invite link"}
      </button>
    </form>
  );
}
