import type { ReactNode } from "react";

/**
 * The reveal works without JavaScript: tapping the seal (a <label>) ticks a hidden checkbox and CSS
 * does the rest. Browsers older than what Next.js supports (e.g. Safari 15 on an iPhone 6s) never run
 * the page's JS, so a JS click handler here would leave those people unable to see who they drew.
 */
export function Envelope({ santaName, gifteeName, children }: { santaName: string; gifteeName: string; children: ReactNode }) {
  return (
    <section className="fade-up">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.3em] text-brass">A letter for {santaName}</p>
      <div className="envelope relative">
        <input type="checkbox" id="envelope-toggle" className="envelope-toggle sr-only" aria-label="Open the envelope" />
        <div className="envelope-stage relative mx-auto max-w-xl pt-16">
          {/* letter */}
          <div className="envelope-letter relative z-10 mx-5 rounded-t-xl bg-paper p-6 pb-24 text-ink shadow-lg sm:mx-8 sm:p-8 sm:pb-28">
            <p className="field-label">You are the Secret Santa for</p>
            <p className="mt-2 font-display text-4xl italic text-cranberry sm:text-5xl [font-variation-settings:'SOFT'_100,'WONK'_1]">
              <span className="envelope-closed-only">• • • • •</span>
              <span className="envelope-open-only">{gifteeName}</span>
            </p>
            <div className="envelope-wishes mt-5">
              <p className="field-label mb-2">Their wish list</p>
              {children}
            </div>
          </div>

          {/* envelope body */}
          <div className="absolute inset-x-0 bottom-0 z-20 h-36 overflow-hidden rounded-b-2xl bg-cranberry shadow-[0_20px_40px_rgba(0,0,0,0.4)] sm:h-40">
            <div className="absolute inset-0 bg-[linear-gradient(155deg,transparent_49.5%,rgba(0,0,0,0.12)_50%),linear-gradient(205deg,transparent_49.5%,rgba(0,0,0,0.12)_50%)]" />
          </div>

          {/* flap */}
          <div className="envelope-flap absolute inset-x-0 bottom-8 h-28 bg-cranberry-dark sm:h-32" />

          <label
            htmlFor="envelope-toggle"
            className="envelope-seal seal absolute left-1/2 bottom-2 z-40 -ml-12 grid size-24 cursor-pointer select-none place-items-center rounded-full text-center font-mono text-[0.6rem] uppercase leading-tight tracking-[0.15em] text-cream transition-transform hover:scale-105"
          >
            <span>
              Tear
              <br />
              open
            </span>
          </label>
        </div>
        <label
          htmlFor="envelope-toggle"
          className="envelope-open-only mx-auto mt-4 w-fit cursor-pointer font-mono text-xs uppercase tracking-[0.2em] text-cream/50 underline underline-offset-4 hover:text-cream"
        >
          Seal it back up
        </label>
      </div>
    </section>
  );
}
