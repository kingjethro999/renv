"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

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
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div
        className={`mx-auto flex h-13 w-full max-w-5xl items-center justify-between gap-4 rounded-2xl border px-3.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-4 ${
          scrolled
            ? "border-line-strong/80 bg-surface/90 shadow-[0_10px_30px_rgb(9_9_11/0.07)] backdrop-blur-md"
            : "border-line/70 bg-surface/75 backdrop-blur-md"
        }`}
      >
        <Link href="/" aria-label="Renv home" className="press inline-flex items-center">
          <Logo size={26} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((link) => {
            const active = link.internal && pathname === link.href;
            const cls = `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-200 ${
              active
                ? "bg-surface-2 text-ink"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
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
            className="press inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Image src="/integrations/github.svg" alt="" width={17} height={17} />
          </a>
          <Link
            href="/login"
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:text-ink"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="press inline-flex items-center rounded-lg bg-ink px-3.5 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-85"
          >
            Get started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="press inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-2 lg:hidden"
        >
          {open ? <X size={19} /> : <Menu size={19} />}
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
            className="mx-auto mt-2 max-w-5xl overflow-hidden rounded-2xl border border-line bg-surface/95 p-4 shadow-[0_18px_40px_rgb(9_9_11/0.12)] backdrop-blur-lg lg:hidden"
          >
            <div className="space-y-1">
              {LINKS.map((link, idx) => {
                const active = link.internal && pathname === link.href;
                const mobileCls = `block rounded-lg px-3 py-2.5 text-base font-medium transition-colors ${
                  active
                    ? "bg-surface-2 text-ink"
                    : "text-ink-2 hover:bg-surface-2 hover:text-ink"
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
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center rounded-lg border border-line bg-surface px-3 py-2.5 text-sm font-medium text-ink"
              >
                Sign in
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center rounded-lg bg-ink px-3 py-2.5 text-sm font-medium text-white"
              >
                Get started
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
