import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SignOutButton } from "@/components/SignOutButton";
import { AppNav } from "@/components/app/AppNav";
import { getSessionUser } from "@/lib/server/session";

// Authenticated shell blocks on the server per request: session reads must
// never enter the static shell under Next.js cacheComponents.
export const instant = false;

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/app" aria-label="Renv app home" className="press inline-flex">
              <Logo size={26} />
            </Link>
            <AppNav />
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-[220px] truncate rounded-md border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2 md:inline">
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
