import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CreateForm } from "@/components/create-form";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";
import { getBaseUrl } from "@/lib/url";

// The og:image URL needs the public origin, which is only known per request (unless APP_URL is set).
export async function generateMetadata(): Promise<Metadata> {
  return { metadataBase: new URL(await getBaseUrl()) };
}

/** Lets the page shell stay prerendered while the metadata above is resolved at request time. */
async function DynamicMarker() {
  await connection();
  return null;
}

export default function Home() {
  return (
    <div className="grid items-start gap-16 pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <section className="fade-up lg:sticky lg:top-16">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-brass">Est. North Pole · Night shift</p>
        <h1 className="mt-5 font-display text-5xl leading-[0.95] text-cream sm:text-7xl [font-variation-settings:'SOFT'_100,'WONK'_1]">
          Draw names,
          <br />
          <em className="text-cranberry [text-shadow:0_2px_0_#f7f0e1]">not straws.</em>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-cream/75">
          Set up a gift exchange in a minute. Share one link or a QR code, let everyone add their wish lists, and we&rsquo;ll keep
          who-got-who under lock and ribbon.
        </p>

        <ol className="mt-10 grid max-w-md gap-4">
          {[
            ["I", "Name your celebration and set a budget."],
            ["II", "Share the link. Friends add their names and wish lists."],
            ["III", "Open the drawing. Everyone draws their own name in secret."],
          ].map(([n, text]) => (
            <li key={n} className="flex items-start gap-4">
              <span className="grid size-9 flex-none place-items-center rounded-full border border-brass/60 font-display text-sm italic text-brass">
                {n}
              </span>
              <span className="pt-1.5 text-cream/80">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="fade-up [animation-delay:120ms] pt-10">
        <div className="tag-wrap rotate-[1.2deg]">
          <div className="tag">
            <p className="field-label text-center">To: Everyone · From: You</p>
            <h2 className="mt-2 text-center font-display text-3xl italic">Start a celebration</h2>
            <Suspense fallback={<p className="mt-8 animate-pulse text-center text-ink/50">Checking the list twice…</p>}>
              <CreateOrSignIn />
            </Suspense>
          </div>
        </div>
      </section>
    </div>
  );
}

async function CreateOrSignIn() {
  if (await getCurrentUser()) return <CreateForm />;
  return (
    <>
      <p className="mt-3 text-center text-ink/65">Create an account (or sign in) first, so you can come back to it from any device.</p>
      <AuthForm />
    </>
  );
}
