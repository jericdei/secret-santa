import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid place-items-center py-28 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-brass">Error 404 · Lost in the snow</p>
      <h1 className="mt-4 font-display text-5xl italic text-cream">This celebration melted away.</h1>
      <p className="mt-4 text-cream/65">Double-check the link from your host, or start a new one.</p>
      <Link href="/" className="btn mt-8">
        Start a celebration
      </Link>
    </div>
  );
}
