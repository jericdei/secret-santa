import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Fraunces, Instrument_Sans, DM_Mono } from "next/font/google";
import "./globals.css";
import { AccountMenu } from "@/components/account-menu";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
});
const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});
const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Secret Santa · The Midnight Workshop",
  description: "Draw names, share wish lists, keep the secret.",
  openGraph: {
    type: "website",
    siteName: "Secret Santa",
    title: "Secret Santa · The Midnight Workshop",
    description: "Draw names, share wish lists, keep the secret.",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${instrument.variable} ${dmMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="snow" aria-hidden />
        <div className="knit relative z-10" aria-hidden />
        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-6 sm:px-8">
          <Link href="/" className="group inline-flex items-baseline gap-3">
            <span className="font-display text-2xl italic text-cream [font-variation-settings:'SOFT'_100,'WONK'_1]">
              Secret Santa
            </span>
            <span className="font-mono text-[0.65rem] uppercase tracking-[0.25em] text-brass">
              The Midnight Workshop
            </span>
          </Link>
          <Suspense fallback={null}>
            <AccountMenu />
          </Suspense>
        </header>
        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-10 sm:px-8">
          {children}
        </main>
        <footer className="relative z-10 pb-8 text-center font-mono text-[0.65rem] uppercase tracking-[0.25em] text-cream/40">
          ✶ Created by <a href="https://jericdei.dev">Dei</a> ✶
        </footer>
      </body>
    </html>
  );
}
