import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { resetPasswordAction } from "@/app/actions";
import { findPasswordReset, isAdminUsername } from "@/lib/auth";
import { ResetPasswordForm } from "@/components/reset-password-form";

export const metadata: Metadata = { title: "Reset password · Secret Santa", robots: { index: false } };

export default function ResetPage({ params }: PageProps<"/reset/[token]">) {
  return (
    <Suspense fallback={<p className="animate-pulse py-32 text-center font-display text-2xl italic text-cream/70">Checking the list twice…</p>}>
      <Reset params={params} />
    </Suspense>
  );
}

async function Reset({ params }: { params: PageProps<"/reset/[token]">["params"] }) {
  const { token } = await params;
  await io();
  const reset = findPasswordReset(token);
  const valid = reset && !isAdminUsername(reset.username);

  return (
    <div className="fade-up mx-auto max-w-lg pt-10">
      <div className="tag-wrap -rotate-1">
        <div className="tag">
          {valid ? (
            <>
              <p className="field-label text-center">@{reset.username}</p>
              <h1 className="mt-2 text-center font-display text-3xl italic">Choose a new password</h1>
              <p className="mt-3 text-center text-ink/65">This link works once. You&rsquo;ll be signed out of every other device.</p>
              <ResetPasswordForm action={resetPasswordAction.bind(null, token)} />
            </>
          ) : (
            <>
              <h1 className="mt-2 text-center font-display text-3xl italic">This link has expired</h1>
              <p className="mt-4 text-center text-ink/70">Reset links work once and only for 24 hours. Ask the admin for a new one.</p>
              <Link href="/" className="btn mt-8 w-full">
                Go home
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
