"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import type { WishlistItem } from "@/lib/db";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

/** Adds a wish, or edits `initial` when given (then `onDone` closes the editor on save or cancel). */
export function WishForm({
  action,
  initial,
  onDone,
}: {
  action: Action;
  initial?: Pick<WishlistItem, "name" | "url" | "note">;
  onDone?: () => void;
}) {
  const editing = Boolean(initial);
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const result = await action(prev, fd);
    if (!result?.error) onDone?.();
    return result;
  }, undefined);

  return (
    <form
      action={formAction}
      onKeyDown={(e) => editing && e.key === "Escape" && onDone?.()}
      className={`grid gap-5 rounded-2xl bg-pine/[0.05] p-5 ${editing ? "" : "mt-8"}`}
    >
      <label className="grid gap-1">
        <span className="field-label">I wish for…</span>
        <input
          name="item"
          required
          maxLength={120}
          autoFocus={editing}
          defaultValue={initial?.name}
          placeholder="A cozy knitted scarf"
          className="field"
        />
      </label>
      <label className="grid gap-1">
        <span className="field-label">
          Link <span className="normal-case tracking-normal text-ink/50">(if applicable)</span>
        </span>
        <input
          name="url"
          type="text"
          inputMode="url"
          maxLength={2000}
          defaultValue={initial?.url ?? ""}
          placeholder="https://…"
          className="field text-base not-italic"
        />
      </label>
      <label className="grid gap-1">
        <span className="field-label">
          Notes <span className="normal-case tracking-normal text-ink/50">(optional)</span>
        </span>
        <textarea
          name="note"
          rows={2}
          maxLength={300}
          defaultValue={initial?.note ?? ""}
          placeholder="Size M, any color but yellow, the blue one if they have it…"
          className="field resize-y text-base not-italic"
        />
      </label>
      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="btn justify-self-start">
          {editing ? (pending ? "Saving…" : "Save wish") : pending ? "Writing…" : "+ Add to list"}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onDone}
            className="font-mono text-xs uppercase tracking-[0.18em] text-ink/50 underline underline-offset-4 hover:text-ink"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
