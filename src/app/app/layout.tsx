import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app/AppHeader";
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
      <AppHeader email={user.email} displayName={user.display_name} />
      <main id="main" className="w-full">
        {children}
      </main>
    </div>
  );
}
