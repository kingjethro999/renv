"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Menu, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Logo } from "./Logo";

const LINKS = [
  { label: "Product", href: "#product" },
  { label: "Workflow", href: "#workflow" },
  { label: "Environments", href: "#environments" },
  { label: "Security", href: "#security" },
  { label: "CLI", href: "#cli" },
];

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="material-bar sticky top-0 z-50 border-b border-line/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" aria-label="Renv home" className="press inline-flex">
          <Logo />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[0.95rem] font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          <a
            href="https://github.com/kingjethro999/renv"
            target="_blank"
            rel="noreferrer"
            aria-label="Renv on GitHub"
            className="press inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Image src="/integrations/github.svg" alt="" width="20" height="20" />
          </a>
          <a
            href="/login"
            className="rounded-full px-4 py-2 text-[0.95rem] font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            Sign in
          </a>
          <a
            href="/login"
            className="press inline-flex items-center gap-1.5 rounded-full bg-pine px-4.5 py-2.5 text-[0.95rem] font-semibold text-white transition-colors hover:bg-pine-strong"
          >
            Get started
            <ArrowRight size={16} strokeWidth={2.25} />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          className="press inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 lg:hidden"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            className="overflow-hidden border-t border-line/70 lg:hidden"
          >
            <div className="space-y-1 px-5 py-4">
              {LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2.5 font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="/login"
                onClick={() => setOpen(false)}
                className="mt-3 flex items-center justify-center gap-2 rounded-full bg-pine px-4 py-3 font-semibold text-white transition-colors hover:bg-pine-strong"
              >
                Get started
                <ArrowRight size={16} strokeWidth={2.25} />
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
