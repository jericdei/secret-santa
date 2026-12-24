"use client";

import { useActionState, useId, useState } from "react";
import { authAction } from "@/app/actions";

/**
 * Sign in or create an account. `link` (a celebration id) also ties this browser's pre-account
 * spot in that celebration to the account.
 *
 * The mode tabs are real radio buttons and CSS hides the confirm field, so the form still works
 * where the page's JavaScript never runs (browsers older than Next.js supports, like Safari 15).
 * React state only refines things once it does run (autocomplete hints, button text).
 */
export function AuthForm({ link, defaultMode = "signup" }: { link?: string; defaultMode?: "signup" | "signin" }) {
  const [mode, setMode] = useState(defaultMode);
  const [state, action, pending] = useActionState(authAction, undefined);
  const id = useId();
  const signup = mode === "signup";

  return (
    <form action={action} className="auth-form mt-6 grid gap-5">
      {(["signup", "signin"] as const).map((m) => (
        <input
          key={m}
          type="radio"
          name="mode"
          value={m}
          id={`${id}-${m}`}
          defaultChecked={m === defaultMode}
          onChange={() => setMode(m)}
          className={`auth-mode-${m} sr-only`}
        />
      ))}
      <div className="auth-tabs grid grid-cols-2 rounded-full bg-pine/[0.06] p-1 font-mono text-[0.65rem] uppercase tracking-[0.15em]">
        <label htmlFor={`${id}-signup`} className="auth-tab-signup cursor-pointer rounded-full px-3 py-2 text-center transition">
          Create account
        </label>
        <label htmlFor={`${id}-signin`} className="auth-tab-signin cursor-pointer rounded-full px-3 py-2 text-center transition">
          Sign in
        </label>
      </div>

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
        <input name="password" type="password" required autoComplete={signup ? "new-password" : "current-password"} className="field" />
      </label>
      {/* Not `required`: it's hidden when signing in. The server checks it on sign-up. */}
      <label className="auth-signup-only grid gap-1">
        <span className="field-label">Confirm password</span>
        <input name="confirm" type="password" autoComplete="new-password" className="field" />
      </label>

      {state?.error && <p className="rounded-lg bg-cranberry/10 px-4 py-2 text-sm text-cranberry-dark">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn w-full">
        {pending ? (
          signup ? "Creating your account…" : "Signing in…"
        ) : (
          <>
            <span className="auth-signup-only">Create account</span>
            <span className="auth-signin-only">Sign in</span>
          </>
        )}
      </button>
    </form>
  );
}
