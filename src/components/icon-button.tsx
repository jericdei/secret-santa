"use client";

import { useTransition } from "react";

export function IconButton({
  action,
  label,
  tone = "dark",
  confirm,
}: {
  action: () => Promise<void>;
  label: string;
  tone?: "dark" | "light";
  confirm?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(() => action());
      }}
      className={`grid size-8 flex-none place-items-center rounded-full text-lg leading-none transition disabled:opacity-40 ${
        tone === "dark" ? "text-ink/40 hover:bg-cranberry/10 hover:text-cranberry" : "text-cream/40 hover:bg-cream/10 hover:text-cream"
      }`}
    >
      ×
    </button>
  );
}
