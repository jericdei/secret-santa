import Link from "next/link";
import { signOutAction } from "@/app/actions";
import { getCurrentUser } from "@/lib/auth";

export async function AccountMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <form action={signOutAction} className="flex items-center gap-3 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cream/55">
      <span className="hidden normal-case tracking-normal sm:inline">@{user.username}</span>
      {user.isAdmin && (
        <Link href="/admin" className="rounded-full border border-brass/50 px-3 py-1 text-brass transition hover:bg-brass/10">
          Users
        </Link>
      )}
      <button type="submit" className="rounded-full border border-cream/20 px-3 py-1 transition hover:border-brass/60 hover:text-brass">
        Sign out
      </button>
    </form>
  );
}
