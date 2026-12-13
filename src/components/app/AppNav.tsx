"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, FolderGit2, Home } from "lucide-react";

const ITEMS = [
  { href: "/app", label: "Repositories", icon: FolderGit2, exact: true },
  { href: "/app/audit", label: "Audit log", icon: Activity, exact: false },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="App" className="flex items-center gap-1">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href || pathname.startsWith("/app/repos") || pathname.startsWith("/app/orgs")
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              active
                ? "bg-surface-2 text-ink"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <Icon size={14} className={active ? "text-pine" : "text-ink-3"} />
            {item.label}
          </Link>
        );
      })}
      <Link
        href="/"
        className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink sm:inline-flex"
      >
        <Home size={14} />
        Home
      </Link>
    </nav>
  );
}
