"use client";

import {
  Activity,
  BookLock,
  Building2,
  ChevronDown,
  CornerDownLeft,
  Home,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
  Settings,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { signOutFirebase } from "@/lib/firebase";
import { clearVaultDek } from "@/lib/vault";

interface AppHeaderProps {
  email: string | null;
  displayName: string | null;
}

interface PaletteRepo {
  id: string;
  name: string;
  slug: string;
}

type PaletteEntry =
  | {
      key: string;
      group: "Repositories";
      label: string;
      sublabel: string;
      href: string;
    }
  | {
      key: string;
      group: "Actions";
      label: string;
      sublabel: string;
      href?: string;
      action?: "repository" | "organization";
    };

function contextTitle(pathname: string): string {
  if (pathname === "/app") return "Dashboard";
  if (pathname.startsWith("/app/audit")) return "Audit log";
  if (pathname.startsWith("/app/repos")) return "Repositories";
  if (pathname.startsWith("/app/orgs")) return "Organization";
  if (pathname.startsWith("/app/cli-auth")) return "Authorize CLI";
  if (pathname.startsWith("/app/settings")) return "Settings";
  return "Workspace";
}

export function AppHeader({ email, displayName }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [paletteRepos, setPaletteRepos] = useState<PaletteRepo[] | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const paletteLoading = paletteOpen && paletteRepos === null;

  const [plusOpen, setPlusOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const plusRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  const handle = email?.split("@")[0] ?? displayName ?? "you";
  const initial = (displayName || email || "U").trim().charAt(0).toUpperCase();
  const showUnderlineNav = !pathname.startsWith("/app/repos/");

  const closeMenus = useCallback(() => {
    setPlusOpen(false);
    setAvatarOpen(false);
  }, []);

  const openPalette = useCallback(() => {
    closeMenus();
    setPaletteQuery("");
    setSelectedIndex(0);
    setPaletteOpen(true);
  }, [closeMenus]);

  useEffect(() => {
    if (!paletteOpen || paletteRepos !== null) return;
    let cancelled = false;
    fetch("/api/repos")
      .then(async (res) => {
        if (!res.ok) return [];
        const data = (await res.json()) as { repositories?: PaletteRepo[] };
        return data.repositories ?? [];
      })
      .then((repos) => {
        if (!cancelled) setPaletteRepos(repos);
      })
      .catch(() => {
        if (!cancelled) setPaletteRepos([]);
      });
    return () => {
      cancelled = true;
    };
  }, [paletteOpen, paletteRepos]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPlusOpen(false);
        setAvatarOpen(false);
        setPaletteOpen(false);
        return;
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        openPalette();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const node = e.target as Node;
      if (plusRef.current && !plusRef.current.contains(node)) {
        setPlusOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(node)) {
        setAvatarOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [openPalette]);

  const openNew = useCallback(
    (kind: "repository" | "organization") => {
      closeMenus();
      setPaletteOpen(false);
      if (pathname === "/app") {
        window.dispatchEvent(new CustomEvent("renv:new", { detail: kind }));
      } else {
        router.push(`/app?new=${kind}`);
      }
    },
    [closeMenus, pathname, router]
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      /* cookie may already be gone */
    }
    await signOutFirebase().catch(() => undefined);
    clearVaultDek();
    setAvatarOpen(false);
    router.push("/login");
    router.refresh();
  };

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = paletteQuery.trim().toLowerCase();
    const repoItems: PaletteEntry[] = (paletteRepos ?? [])
      .filter(
        (r) =>
          !q ||
          r.slug.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q)
      )
      .slice(0, 8)
      .map((r) => ({
        key: `repo-${r.id}`,
        group: "Repositories",
        label: r.slug,
        sublabel: r.name,
        href: `/app/repos/${r.id}`,
      }));

    const baseActions: PaletteEntry[] = [
      {
        key: "act-new-repo",
        group: "Actions",
        label: "New repository",
        sublabel: "Create an encrypted secret repository",
        action: "repository",
      },
      {
        key: "act-new-org",
        group: "Actions",
        label: "New organization",
        sublabel: "Group repositories and team members",
        action: "organization",
      },
      {
        key: "act-audit",
        group: "Actions",
        label: "Audit log",
        sublabel: "Review metadata events across repositories",
        href: "/app/audit",
      },
      {
        key: "act-cli-auth",
        group: "Actions",
        label: "Authorize CLI device",
        sublabel: "Approve a pending RENV-XXXX terminal code",
        href: "/app/cli-auth",
      },
      {
        key: "act-settings",
        group: "Actions",
        label: "Account settings",
        sublabel: "Profile, vault passphrase rotation, and active sessions",
        href: "/app/settings",
      },
      {
        key: "act-cli-docs",
        group: "Actions",
        label: "CLI reference",
        sublabel: "Commands, binary checksums, and wire format",
        href: "/cli",
      },
    ];
    const actions = baseActions.filter(
      (a) =>
        !q ||
        a.label.toLowerCase().includes(q) ||
        a.sublabel.toLowerCase().includes(q)
    );

    return [...repoItems, ...actions];
  }, [paletteQuery, paletteRepos]);

  const activateEntry = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    setPaletteOpen(false);
    if ("action" in entry && entry.action) {
      openNew(entry.action);
      return;
    }
    if (entry.href) {
      router.push(entry.href);
    }
  };

  const repoEntries = entries.filter((e) => e.group === "Repositories");
  const actionEntries = entries.filter((e) => e.group === "Actions");

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-night-line bg-night text-night-ink">
        <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
          <Link
            href="/app"
            aria-label="Renv dashboard"
            className="press inline-flex shrink-0 items-center"
          >
            <LogoMark size={30} dark />
          </Link>

          <span className="truncate text-sm font-semibold text-night-ink">
            {contextTitle(pathname)}
          </span>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={openPalette}
              className="hidden h-8 w-[260px] items-center gap-2 rounded-md border border-night-line bg-night-surface pr-1.5 pl-2.5 text-sm text-night-ink-2 transition-colors hover:border-night-ink-2 md:flex lg:w-[340px]"
            >
              <Search size={14} className="shrink-0" />
              <span className="truncate">Type / to search</span>
              <kbd className="ml-auto rounded border border-night-line px-1.5 font-mono text-[11px] text-night-ink-2">
                /
              </kbd>
            </button>

            <button
              type="button"
              onClick={openPalette}
              aria-label="Search repositories and commands"
              title="Search (/)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-night-line text-night-ink-2 transition-colors hover:bg-night-surface hover:text-night-ink md:hidden"
            >
              <Search size={15} />
            </button>

            <span aria-hidden="true" className="h-5 w-px bg-night-line" />

            <div ref={plusRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAvatarOpen(false);
                  setPlusOpen((v) => !v);
                }}
                aria-expanded={plusOpen}
                aria-haspopup="menu"
                aria-label="Create new..."
                title="Create new..."
                className="inline-flex h-8 items-center gap-0.5 rounded-md border border-night-line px-1.5 text-night-ink-2 transition-colors hover:bg-night-surface hover:text-night-ink"
              >
                <Plus size={15} />
                <ChevronDown size={12} />
              </button>

              {plusOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-lg border border-line bg-surface py-1.5 text-ink shadow-pop"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openNew("repository")}
                    className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm text-ink transition-colors hover:bg-surface-2"
                  >
                    <BookLock size={15} className="text-ink-3" />
                    New repository
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openNew("organization")}
                    className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm text-ink transition-colors hover:bg-surface-2"
                  >
                    <Building2 size={15} className="text-ink-3" />
                    New organization
                  </button>
                  <div className="my-1.5 border-t border-line" />
                  <Link
                    href="/app/cli-auth"
                    role="menuitem"
                    onClick={closeMenus}
                    className="flex w-full items-center gap-2.5 px-3 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                  >
                    <Terminal size={15} className="text-ink-3" />
                    Authorize a CLI device
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/app/audit"
              aria-label="Audit log"
              title="Audit log"
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-night-line text-night-ink-2 transition-colors hover:bg-night-surface hover:text-night-ink sm:inline-flex"
            >
              <Activity size={15} />
            </Link>

            <Link
              href="/cli"
              aria-label="CLI reference"
              title="CLI reference"
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-night-line text-night-ink-2 transition-colors hover:bg-night-surface hover:text-night-ink sm:inline-flex"
            >
              <Terminal size={15} />
            </Link>

            <div ref={avatarRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setPlusOpen(false);
                  setAvatarOpen((v) => !v);
                }}
                aria-expanded={avatarOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="press inline-flex h-8 w-8 items-center justify-center rounded-full bg-mint font-mono text-sm font-semibold text-ink transition-opacity hover:opacity-90"
              >
                {initial}
              </button>

              {avatarOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-lg border border-line bg-surface py-1.5 text-ink shadow-pop"
                >
                  <div className="border-b border-line px-3.5 py-2">
                    <p className="text-xs text-ink-3">Signed in as</p>
                    <p className="truncate text-sm font-semibold text-ink">
                      {email ?? handle}
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/app"
                      role="menuitem"
                      onClick={closeMenus}
                      className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      <LayoutGrid size={15} className="text-ink-3" />
                      Dashboard
                    </Link>
                    <Link
                      href="/app/audit"
                      role="menuitem"
                      onClick={closeMenus}
                      className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      <Activity size={15} className="text-ink-3" />
                      Audit log
                    </Link>
                    <Link
                      href="/app/cli-auth"
                      role="menuitem"
                      onClick={closeMenus}
                      className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      <Terminal size={15} className="text-ink-3" />
                      Authorize CLI
                    </Link>
                    <Link
                      href="/app/settings"
                      role="menuitem"
                      onClick={closeMenus}
                      className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      <Settings size={15} className="text-ink-3" />
                      Settings
                    </Link>
                    <Link
                      href="/cli"
                      role="menuitem"
                      onClick={closeMenus}
                      className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      <BookLock size={15} className="text-ink-3" />
                      CLI reference
                    </Link>
                    <Link
                      href="/"
                      role="menuitem"
                      onClick={closeMenus}
                      className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm text-ink transition-colors hover:bg-surface-2"
                    >
                      <Home size={15} className="text-ink-3" />
                      Renv home
                    </Link>
                  </div>
                  <div className="border-t border-line pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 px-3.5 py-1.5 text-left text-sm text-ink transition-colors hover:bg-surface-2 disabled:opacity-50"
                    >
                      {signingOut ? (
                        <Loader2 size={15} className="animate-spin text-ink-3" />
                      ) : (
                        <LogOut size={15} className="text-ink-3" />
                      )}
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {showUnderlineNav && (
          <nav
            aria-label="Workspace"
            className="flex h-11 items-end gap-1 overflow-x-auto px-4 lg:px-6"
          >
            {[
              {
                href: "/app",
                label: "Overview",
                icon: LayoutGrid,
                active:
                  pathname === "/app" || pathname.startsWith("/app/orgs"),
              },
              {
                href: "/app/audit",
                label: "Audit log",
                icon: Activity,
                active: pathname.startsWith("/app/audit"),
              },
              {
                href: "/app/cli-auth",
                label: "Authorize CLI",
                icon: Terminal,
                active: pathname.startsWith("/app/cli-auth"),
              },
              {
                href: "/app/settings",
                label: "Settings",
                icon: Settings,
                active: pathname.startsWith("/app/settings"),
              },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`relative mb-1.5 inline-flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-night-surface ${
                    tab.active
                      ? "font-semibold text-night-ink"
                      : "text-night-ink-2 hover:text-night-ink"
                  }`}
                >
                  <Icon
                    size={15}
                    className={tab.active ? "text-night-ink" : "text-night-ink-2"}
                  />
                  {tab.label}
                  {tab.active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1 -bottom-1.5 h-0.5 rounded-full bg-mint"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[10vh]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPaletteOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="w-full max-w-[640px] overflow-hidden rounded-xl border border-line bg-surface text-ink shadow-pop"
          >
            <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
              <Search size={16} className="shrink-0 text-ink-3" />
              <input
                type="text"
                autoFocus
                value={paletteQuery}
                onChange={(e) => {
                  setPaletteQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIndex((i) =>
                      entries.length === 0 ? 0 : (i + 1) % entries.length
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIndex((i) =>
                      entries.length === 0
                        ? 0
                        : (i - 1 + entries.length) % entries.length
                    );
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    activateEntry(entries[selectedIndex]);
                  }
                }}
                placeholder="Jump to repository or run a command..."
                aria-label="Jump to repository or run a command"
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-3 focus:outline-none"
              />
            </div>

            <div className="max-h-[360px] overflow-y-auto py-2">
              {paletteLoading && paletteRepos === null && (
                <p className="px-4 py-2 font-mono text-xs text-ink-3">
                  Loading repositories...
                </p>
              )}

              {entries.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-ink-3">
                  No matching repositories or commands.
                </p>
              ) : (
                <>
                  {repoEntries.length > 0 && (
                    <div>
                      <p className="px-4 py-1.5 font-mono text-[11px] font-medium text-ink-3 uppercase">
                        Repositories
                      </p>
                      {repoEntries.map((item) => {
                        const idx = entries.indexOf(item);
                        const active = idx === selectedIndex;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onMouseEnter={() => setSelectedIndex(idx)}
                            onClick={() => activateEntry(item)}
                            className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors ${
                              active ? "bg-surface-2 text-ink" : "text-ink-2"
                            }`}
                          >
                            <Lock size={14} className="shrink-0 text-pine" />
                            <span className="font-mono font-medium text-ink">
                              {item.label}
                            </span>
                            <span className="ml-auto truncate text-xs text-ink-3">
                              {item.sublabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {actionEntries.length > 0 && (
                    <div className={repoEntries.length > 0 ? "mt-2" : ""}>
                      <p className="px-4 py-1.5 font-mono text-[11px] font-medium text-ink-3 uppercase">
                        Actions
                      </p>
                      {actionEntries.map((item) => {
                        const idx = entries.indexOf(item);
                        const active = idx === selectedIndex;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onMouseEnter={() => setSelectedIndex(idx)}
                            onClick={() => activateEntry(item)}
                            className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors ${
                              active ? "bg-surface-2 text-ink" : "text-ink-2"
                            }`}
                          >
                            <Terminal size={14} className="shrink-0 text-ink-3" />
                            <span className="font-medium text-ink">
                              {item.label}
                            </span>
                            <span className="ml-auto truncate text-xs text-ink-3">
                              {item.sublabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-canvas px-4 py-2 font-mono text-[11px] text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <CornerDownLeft size={12} />
                to select
              </span>
              <span>esc to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
