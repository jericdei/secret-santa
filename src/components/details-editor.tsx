"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";

export function DetailsEditor({
  name,
  date,
  dateLabel,
  giftAmount,
  action,
}: {
  name: string;
  date: string;
  dateLabel: string;
  giftAmount: string | null;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await action(prev, fd);
    if (!result?.error) setEditing(false);
    return result;
  }, undefined);

  return (
    <section className="rounded-[2rem] border border-cream/15 bg-pine-2/80 p-6 backdrop-blur sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl italic text-cream">Celebration details</h2>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="font-mono text-xs uppercase tracking-[0.18em] text-cream/50 underline underline-offset-4 hover:text-cream"
          >
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <form action={formAction} className="mt-5 grid gap-5">
          <label className="grid gap-1">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Celebration name</span>
            <input
              name="name"
              required
              maxLength={120}
              autoFocus
              defaultValue={name}
              className="rounded-xl border border-cream/25 bg-cream/[0.06] px-4 py-2.5 font-display text-xl italic text-cream outline-none focus:border-brass"
            />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-1">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Celebration date</span>
              <input
                name="date"
                type="date"
                required
                defaultValue={date}
                className="rounded-xl border border-cream/25 bg-cream/[0.06] px-4 py-2.5 text-cream outline-none [color-scheme:dark] focus:border-brass"
              />
            </label>
            <label className="grid gap-1">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-brass">
                Gift amount <span className="normal-case tracking-normal text-cream/45">(optional)</span>
              </span>
              <input
                name="giftAmount"
                maxLength={40}
                defaultValue={giftAmount ?? ""}
                placeholder="₱500 / $25"
                className="rounded-xl border border-cream/25 bg-cream/[0.06] px-4 py-2.5 text-cream outline-none placeholder:text-cream/30 focus:border-brass"
              />
            </label>
          </div>
          {state?.error && <p className="rounded-lg bg-cranberry/20 px-4 py-2 text-sm text-cream">{state.error}</p>}
          <div className="flex items-center gap-4">
            <button type="submit" disabled={pending} className="btn px-5 py-2 text-[0.7rem]">
              {pending ? "Saving…" : "Save details"}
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
      ) : (
        <dl className="mt-5 grid gap-3 text-cream/85 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Name</dt>
            <dd className="mt-1 font-display text-xl italic text-cream">{name}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Date</dt>
            <dd className="mt-1">{dateLabel}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Gift amount</dt>
            <dd className="mt-1">{giftAmount ?? <span className="text-cream/45">No budget set</span>}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
