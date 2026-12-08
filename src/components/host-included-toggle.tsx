"use client";

import { useOptimistic, useTransition } from "react";

export function HostIncludedToggle({ included, action }: { included: boolean; action: (included: boolean) => Promise<void> }) {
  const [optimistic, setOptimistic] = useOptimistic(included);
  const [, start] = useTransition();
  return (
    <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-cream/20 px-4 py-3 text-cream/85">
      <input
        type="checkbox"
        className="holly-check"
        checked={optimistic}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setOptimistic(next);
            await action(next);
          });
        }}
      />
      <span className="text-sm">Put my name in the hat too (host joins the exchange)</span>
    </label>
  );
}
