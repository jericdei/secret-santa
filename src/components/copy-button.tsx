"use client";

import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          window.prompt("Copy this link:", text);
          return;
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className="flex-none rounded-full border border-brass/50 px-3 py-1 font-mono text-[0.6rem] uppercase tracking-[0.15em] text-brass transition hover:bg-brass/10"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
