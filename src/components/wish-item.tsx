"use client";

import { useState } from "react";
import type { FormState } from "@/app/actions";
import type { WishlistItem } from "@/lib/db";
import { IconButton } from "@/components/icon-button";
import { WishForm } from "@/components/wish-form";

export function WishItem({
  wish,
  index,
  updateAction,
  removeAction,
}: {
  wish: WishlistItem;
  index: number;
  updateAction: (prev: FormState, fd: FormData) => Promise<FormState>;
  removeAction: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const number = <span className="w-6 flex-none font-mono text-xs text-cranberry">{String(index + 1).padStart(2, "0")}</span>;

  if (editing) {
    return (
      <li className="flex items-start gap-3 border-b border-dashed border-ink/15 py-3">
        <span className="pt-6">{number}</span>
        <div className="min-w-0 flex-1">
          <WishForm action={updateAction} initial={wish} onDone={() => setEditing(false)} />
        </div>
      </li>
    );
  }

  return (
    <li className="group flex items-center gap-3 border-b border-dashed border-ink/15 py-2">
      {number}
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg italic">{wish.name}</p>
        {wish.url && (
          <a href={wish.url} target="_blank" rel="noopener noreferrer nofollow" className="block truncate font-mono text-xs text-pine-3 underline underline-offset-2">
            {wish.url.replace(/^https?:\/\//, "")}
          </a>
        )}
        {wish.note && <p className="mt-0.5 whitespace-pre-line text-sm text-ink/60">{wish.note}</p>}
      </div>
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label={`Edit ${wish.name}`}
        title={`Edit ${wish.name}`}
        className="grid size-8 flex-none place-items-center rounded-full text-base leading-none text-ink/40 transition hover:bg-pine/10 hover:text-pine-3"
      >
        ✎
      </button>
      <IconButton action={removeAction} label={`Remove ${wish.name}`} />
    </li>
  );
}
