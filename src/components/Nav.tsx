"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Logo } from "./Logo";

const LINKS = [
  { label: "Product", href: "#product" },
  { label: "Workflow", href: "#workflow" },
  { label: "Environments", href: "#environments" },
  { label: "Security", href: "#security" },
  { label: "CLI", href: "#cli" },
  { label: "Docs", href: "https://github.com/kingjethro999/renv/tree/main/docs" },
];

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="#top" aria-label="Renv home" className="press inline-flex">
          <Logo size={28} />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-1.5 sm:flex">
          <a
            href="https://github.com/kingjethro999/renv"
            target="_blank"
            rel="noreferrer"
            aria-label="Renv on GitHub"
            className="press inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Image src="/integrations/github.svg" alt="" width="18" height="18" />
          </a>
          <a
            href="/login"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:text-ink"
          >
            Sign in
          </a>
          <a
            href="/login"
            className="press inline-flex items-center rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-85"
          >
            Get started
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="press inline-flex h-9 w-9 items-center justify-center rounded-md text-ink transition-colors hover:bg-surface-2 lg:hidden"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            className="overflow-hidden border-t border-line lg:hidden"
          >
            <div className="space-y-0.5 px-4 py-3">
              {LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="/login"
                onClick={() => setOpen(false)}
                className="block rounded-md px-3 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
              >
                Sign in
              </a>
              <a
                href="/login"
                onClick={() => setOpen(false)}
                className="mt-2 flex items-center justify-center rounded-md bg-ink px-3.5 py-2.5 text-sm font-medium text-white"
              >
                Get started
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
