"use client";

import { useState, type ReactNode } from "react";

export function Envelope({ santaName, gifteeName, children }: { santaName: string; gifteeName: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="fade-up">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.3em] text-brass">A letter for {santaName}</p>
      <div className={`envelope relative ${open ? "open" : ""}`}>
        <div className="envelope-stage relative mx-auto max-w-xl pt-16">
          {/* letter */}
          <div className="envelope-letter relative z-10 mx-5 rounded-t-xl bg-paper p-6 pb-24 text-ink shadow-lg sm:mx-8 sm:p-8 sm:pb-28">
            <p className="field-label">You are the Secret Santa for</p>
            <p className="mt-2 font-display text-4xl italic text-cranberry sm:text-5xl [font-variation-settings:'SOFT'_100,'WONK'_1]">
              {open ? gifteeName : "• • • • •"}
            </p>
            <div className={`mt-5 transition-opacity duration-500 ${open ? "opacity-100 delay-700" : "opacity-0"}`}>
              <p className="field-label mb-2">Their wish list</p>
              {open && children}
            </div>
          </div>

          {/* envelope body */}
          <div className="absolute inset-x-0 bottom-0 z-20 h-36 overflow-hidden rounded-b-2xl bg-cranberry shadow-[0_20px_40px_rgba(0,0,0,0.4)] sm:h-40">
            <div className="absolute inset-0 bg-[linear-gradient(155deg,transparent_49.5%,rgba(0,0,0,0.12)_50%),linear-gradient(205deg,transparent_49.5%,rgba(0,0,0,0.12)_50%)]" />
          </div>

          {/* flap */}
          <div className="envelope-flap absolute inset-x-0 bottom-8 z-30 h-28 bg-cranberry-dark sm:h-32" style={{ zIndex: open ? 0 : 30 }} />

          {!open && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="seal absolute left-1/2 bottom-2 z-40 grid size-24 -translate-x-1/2 place-items-center rounded-full font-mono text-[0.6rem] uppercase leading-tight tracking-[0.15em] text-cream transition hover:scale-105"
            >
              Tear
              <br />
              open
            </button>
          )}
        </div>
        {open && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mx-auto mt-4 block font-mono text-xs uppercase tracking-[0.2em] text-cream/50 underline underline-offset-4 hover:text-cream"
          >
            Seal it back up
          </button>
        )}
      </div>
    </section>
  );
}
