import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SignOutButton } from "@/components/SignOutButton";
import { getSessionUser } from "@/lib/server/session";

// Authenticated shell blocks on the server per request (Cache Components
// migration opt-out): session reads must never enter the static shell.
export const instant = false;

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Authenticated shell is per-request dynamic by design (never prerendered).
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/app" aria-label="Renv app home" className="press inline-flex">
            <Logo size={28} />
          </Link>
          <nav aria-label="App" className="flex items-center gap-1">
            <Link
              href="/app"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
            >
              Repositories
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-[220px] truncate text-sm text-ink-3 md:inline">
              {user.email ?? "Signed in"}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
