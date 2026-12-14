"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  Terminal,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOutFirebase } from "@/lib/firebase";
import { clearVaultDek } from "@/lib/vault";
import { Logo } from "./Logo";

interface NavUser {
  id: string;
  email: string | null;
  displayName: string | null;
}

const LINKS: {
  label: string;
  href: string;
  internal?: boolean;
  external?: boolean;
}[] = [
  { label: "Product", href: "/#product" },
  { label: "Workflow", href: "/#workflow" },
  { label: "Matrix", href: "/#environments" },
  { label: "Security", href: "/#security" },
  { label: "CLI", href: "/cli", internal: true },
  {
    label: "Docs",
    href: "https://github.com/kingjethro999/renv/tree/main/docs",
    external: true,
  },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [authState, setAuthState] = useState<"loading" | "guest" | "authed">(
    "loading"
  );
  const [user, setUser] = useState<NavUser | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const isDark = pathname === "/cli";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { user?: NavUser };
      })
      .then((data) => {
        if (cancelled) return;
        if (data?.user) {
          setUser(data.user);
          setAuthState("authed");
        } else {
          setUser(null);
          setAuthState("guest");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setAuthState("guest");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        accountRef.current &&
        !accountRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      /* cookie may already be expired */
    }
    await signOutFirebase().catch(() => undefined);
    clearVaultDek();
    setUser(null);
    setAuthState("guest");
    setAccountOpen(false);
    setOpen(false);
    setSigningOut(false);
    router.refresh();
  };

  const displayLabel =
    user?.displayName?.trim().split(/\s+/)[0] ||
    user?.email?.split("@")[0] ||
    "Account";
  const initial = (user?.displayName || user?.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  const pillSurface = isDark
    ? scrolled
      ? "border-white/15 bg-night/90 text-night-ink shadow-[0_14px_38px_rgb(0_0_0/0.55)] backdrop-blur-xl"
      : "border-white/12 bg-night/78 text-night-ink shadow-[0_10px_32px_rgb(0_0_0/0.45),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-xl"
    : scrolled
      ? "border-ink/12 bg-white/92 text-ink shadow-[0_12px_34px_rgb(9_9_11/0.11)] backdrop-blur-xl"
      : "border-ink/10 bg-white/75 text-ink shadow-[0_8px_28px_rgb(9_9_11/0.07),inset_0_1px_0_rgb(255_255_255/0.85)] backdrop-blur-xl";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3.5 sm:px-6 sm:pt-4">
      <div
        className={`pointer-events-auto mx-auto flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full border pr-2 pl-3 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:pr-2 sm:pl-4 ${pillSurface}`}
      >
        <Link
          href="/"
          aria-label="Renv home"
          className="press inline-flex items-center"
        >
          <Logo size={24} dark={isDark} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((link) => {
            const active = link.internal && pathname === link.href;
            const cls = `rounded-full px-3 py-1.5 text-[0.8125rem] font-medium transition-colors duration-200 ${
              isDark
                ? active
                  ? "bg-white/12 text-night-ink"
                  : "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                : active
                  ? "bg-ink/8 text-ink"
                  : "text-ink-2 hover:bg-ink/5 hover:text-ink"
            }`;
            if (link.internal) {
              return (
                <Link key={link.href} href={link.href} className={cls}>
                  {link.label}
                </Link>
              );
            }
            return (
              <a
                key={link.href}
                href={link.href}
                {...(link.external
                  ? { target: "_blank", rel: "noreferrer" }
                  : {})}
                className={cls}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-1.5 sm:flex">
          <a
            href="https://github.com/kingjethro999/renv"
            target="_blank"
            rel="noreferrer"
            aria-label="Renv on GitHub"
            className={`press inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              isDark
                ? "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                : "text-ink-2 hover:bg-ink/5 hover:text-ink"
            }`}
          >
            <Image
              src="/integrations/github.svg"
              alt=""
              width={16}
              height={16}
              className={isDark ? "invert opacity-85" : ""}
            />
          </a>

          {authState === "loading" ? (
            <div aria-hidden="true" className="flex items-center gap-1.5">
              <span
                className={`h-8 w-20 animate-pulse rounded-full ${
                  isDark ? "bg-white/10" : "bg-ink/8"
                }`}
              />
              <span
                className={`h-8 w-24 animate-pulse rounded-full ${
                  isDark ? "bg-white/14" : "bg-ink/12"
                }`}
              />
            </div>
          ) : authState === "authed" && user ? (
            <>
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className={`press inline-flex h-8 items-center gap-1.5 rounded-full border pr-2.5 pl-1.5 text-[0.8125rem] font-medium transition-colors ${
                    isDark
                      ? "border-white/15 bg-white/8 text-night-ink hover:bg-white/14"
                      : "border-ink/12 bg-surface-2/80 text-ink hover:bg-surface-2"
                  }`}
                >
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                      isDark
                        ? "bg-mint text-ink"
                        : "bg-pine text-white"
                    }`}
                  >
                    {initial}
                  </span>
                  <span className="max-w-[110px] truncate">{displayLabel}</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-200 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className={`absolute right-0 mt-2.5 w-60 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl ${
                        isDark
                          ? "border-white/15 bg-night/95 text-night-ink shadow-[0_18px_42px_rgb(0_0_0/0.6)]"
                          : "border-ink/10 bg-white/95 text-ink shadow-[0_18px_42px_rgb(9_9_11/0.14)]"
                      }`}
                    >
                      <div
                        className={`border-b px-3 py-2 ${
                          isDark ? "border-white/10" : "border-line"
                        }`}
                      >
                        {user.displayName && (
                          <p className="truncate text-xs font-semibold">
                            {user.displayName}
                          </p>
                        )}
                        <p
                          className={`truncate font-mono text-[11px] ${
                            isDark ? "text-night-ink-2" : "text-ink-3"
                          }`}
                        >
                          {user.email ?? user.id}
                        </p>
                      </div>

                      <div className="py-1">
                        <Link
                          href="/app"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                            isDark
                              ? "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                              : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                          }`}
                        >
                          <LayoutGrid size={14} />
                          Workspace
                        </Link>
                        <Link
                          href="/app/audit"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                            isDark
                              ? "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                              : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                          }`}
                        >
                          <Activity size={14} />
                          Audit log
                        </Link>
                        <Link
                          href="/app/cli-auth"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                            isDark
                              ? "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                              : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                          }`}
                        >
                          <Terminal size={14} />
                          Authorize CLI
                        </Link>
                      </div>

                      <div
                        className={`border-t pt-1 ${
                          isDark ? "border-white/10" : "border-line"
                        }`}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSignOut()}
                          disabled={signingOut}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors disabled:opacity-50 ${
                            isDark
                              ? "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                              : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                          }`}
                        >
                          {signingOut ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <LogOut size={14} />
                          )}
                          Sign out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                href="/app"
                className={`press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8125rem] font-medium transition-opacity hover:opacity-88 ${
                  isDark ? "bg-white text-ink" : "bg-ink text-white"
                }`}
              >
                Open app
                <ArrowRight size={13} />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`rounded-full px-3 py-1.5 text-[0.8125rem] font-medium transition-colors ${
                  isDark
                    ? "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                    : "text-ink-2 hover:bg-ink/5 hover:text-ink"
                }`}
              >
                Sign in
              </Link>
              <Link
                href="/login"
                className={`press inline-flex items-center rounded-full px-3.5 py-1.5 text-[0.8125rem] font-medium transition-opacity hover:opacity-88 ${
                  isDark ? "bg-white text-ink" : "bg-ink text-white"
                }`}
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className={`press inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors lg:hidden ${
            isDark
              ? "text-night-ink hover:bg-white/10"
              : "text-ink hover:bg-ink/6"
          }`}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-auto mx-auto mt-2.5 max-w-4xl overflow-hidden rounded-3xl border p-4 backdrop-blur-xl lg:hidden ${
              isDark
                ? "border-white/12 bg-night/92 text-night-ink shadow-[0_20px_44px_rgb(0_0_0/0.6)]"
                : "border-ink/10 bg-white/95 text-ink shadow-[0_18px_40px_rgb(9_9_11/0.12)]"
            }`}
          >
            <div className="space-y-1">
              {LINKS.map((link, idx) => {
                const active = link.internal && pathname === link.href;
                const mobileCls = `block rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isDark
                    ? active
                      ? "bg-white/12 text-night-ink"
                      : "text-night-ink-2 hover:bg-white/8 hover:text-night-ink"
                    : active
                      ? "bg-ink/8 text-ink"
                      : "text-ink-2 hover:bg-ink/5 hover:text-ink"
                }`;
                return (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: idx * 0.045,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {link.internal ? (
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className={mobileCls}
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        onClick={() => setOpen(false)}
                        {...(link.external
                          ? { target: "_blank", rel: "noreferrer" }
                          : {})}
                        className={mobileCls}
                      >
                        {link.label}
                      </a>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {authState === "authed" && user ? (
              <div
                className={`mt-4 space-y-3 border-t pt-4 ${
                  isDark ? "border-white/12" : "border-ink/10"
                }`}
              >
                <div className="flex items-center gap-2.5 px-1">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                      isDark ? "bg-mint text-ink" : "bg-pine text-white"
                    }`}
                  >
                    {initial}
                  </span>
                  <div className="min-w-0 flex-1">
                    {user.displayName && (
                      <p className="truncate text-xs font-semibold">
                        {user.displayName}
                      </p>
                    )}
                    <p
                      className={`truncate font-mono text-[11px] ${
                        isDark ? "text-night-ink-2" : "text-ink-3"
                      }`}
                    >
                      {user.email ?? user.id}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/app"
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-medium ${
                      isDark ? "bg-white text-ink" : "bg-ink text-white"
                    }`}
                  >
                    Open app
                    <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signingOut}
                    className={`flex items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-sm font-medium disabled:opacity-50 ${
                      isDark
                        ? "border-white/15 bg-night-surface text-night-ink"
                        : "border-line bg-surface text-ink"
                    }`}
                  >
                    {signingOut ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <LogOut size={14} />
                    )}
                    Sign out
                  </button>
                </div>

                <div className="flex items-center justify-between px-1 text-xs">
                  <Link
                    href="/app/audit"
                    onClick={() => setOpen(false)}
                    className={
                      isDark
                        ? "text-night-ink-2 hover:text-night-ink"
                        : "text-ink-2 hover:text-ink"
                    }
                  >
                    Audit log
                  </Link>
                  <Link
                    href="/app/cli-auth"
                    onClick={() => setOpen(false)}
                    className={
                      isDark
                        ? "text-night-ink-2 hover:text-night-ink"
                        : "text-ink-2 hover:text-ink"
                    }
                  >
                    Authorize CLI
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={`mt-4 grid grid-cols-2 gap-2 border-t pt-4 ${
                  isDark ? "border-white/12" : "border-ink/10"
                }`}
              >
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-center rounded-full border px-3 py-2.5 text-sm font-medium ${
                    isDark
                      ? "border-white/15 bg-night-surface text-night-ink"
                      : "border-line bg-surface text-ink"
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-center rounded-full px-3 py-2.5 text-sm font-medium ${
                    isDark ? "bg-white text-ink" : "bg-ink text-white"
                  }`}
                >
                  Get started
                </Link>
              </div>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
