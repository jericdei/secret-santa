"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link:", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Join our Secret Santa", url });
      } catch {}
    } else copy();
  }

  return (
    <div className="mt-4 grid gap-3">
      <div className="truncate rounded-xl border-2 border-dashed border-pine/25 bg-paper px-3 py-2 font-mono text-xs text-pine">{url}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className="btn px-4 py-2 text-[0.7rem]">
          {copied ? "Copied ✓" : "Copy link"}
        </button>
        <button type="button" onClick={share} className="btn btn-ghost px-4 py-2 text-[0.7rem]">
          Share…
        </button>
      </div>
    </div>
  );
}
