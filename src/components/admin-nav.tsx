import Link from "next/link";

const TABS = [
  { href: "/admin", label: "Users" },
  { href: "/admin/celebrations", label: "Celebrations" },
] as const;

export function AdminNav({ active }: { active: (typeof TABS)[number]["label"] }) {
  return (
    <nav className="flex items-center gap-2 font-mono text-[0.65rem] uppercase tracking-[0.2em]">
      <span className="mr-2 text-brass">Admin</span>
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.label === active ? "page" : undefined}
          className={`rounded-full border px-3 py-1 transition ${
            t.label === active ? "border-brass/60 bg-brass/10 text-brass" : "border-cream/20 text-cream/55 hover:border-brass/50 hover:text-brass"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
