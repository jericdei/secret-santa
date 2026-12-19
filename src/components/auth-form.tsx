"use client";

import { useActionState, useState } from "react";
import { authAction } from "@/app/actions";

/**
 * Sign in or create an account. `link` (a celebration id) also ties this browser's pre-account
 * spot in that celebration to the account.
 */
export function AuthForm({ link, defaultMode = "signup" }: { link?: string; defaultMode?: "signup" | "signin" }) {
  const [mode, setMode] = useState(defaultMode);
  const [state, action, pending] = useActionState(authAction, undefined);
  const signup = mode === "signup";

  return (
    <form action={action} className="mt-6 grid gap-5">
      <div className="grid grid-cols-2 rounded-full bg-pine/[0.06] p-1 font-mono text-[0.65rem] uppercase tracking-[0.15em]">
        {(["signup", "signin"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`rounded-full px-3 py-2 transition ${mode === m ? "bg-cream text-ink shadow-sm" : "text-ink/50 hover:text-ink"}`}
          >
            {m === "signup" ? "Create account" : "Sign in"}
          </button>
        ))}
      </div>

      <input type="hidden" name="mode" value={mode} />
      {link && <input type="hidden" name="link" value={link} />}

      <label className="grid gap-1">
        <span className="field-label">Username</span>
        <input
          key={state?.username ?? ""}
          name="username"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={30}
          defaultValue={state?.username}
          className="field"
        />
      </label>
      <label className="grid gap-1">
        <span className="field-label">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={signup ? 8 : undefined}
          autoComplete={signup ? "new-password" : "current-password"}
          className="field"
        />
      </label>
      {signup && (
        <label className="grid gap-1">
          <span className="field-label">Confirm password</span>
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
        </label>
      )}

      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? (signup ? "Creating your account…" : "Signing in…") : signup ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
