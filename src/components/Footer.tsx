import Image from "next/image";
import Link from "next/link";
import pkg from "../../package.json";
import { LogoMark } from "./Logo";
import { SplitHeading } from "./SplitHeading";
import { CipherParticleField } from "./fx/CipherParticleField";
import { MagneticButton } from "./fx/MagneticButton";

const COLUMNS: {
  title: string;
  links: { label: string; href: string; internal?: boolean }[];
}[] = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: "/#product" },
      { label: "Workflow", href: "/#workflow" },
      { label: "Matrix", href: "/#environments" },
      { label: "Security model", href: "/#security" },
      { label: "CLI", href: "/cli", internal: true },
    ],
  },
  {
    title: "Workspace",
    links: [
      { label: "Sign in", href: "/login", internal: true },
      { label: "Repositories", href: "/app", internal: true },
      { label: "Audit log", href: "/app/audit", internal: true },
      {
        label: "Agent skill",
        href: "https://github.com/kingjethro999/renv/blob/main/skills/renv/SKILL.md",
      },
    ],
  },
  {
    title: "Project",
    links: [
      {
        label: "GitHub repository",
        href: "https://github.com/kingjethro999/renv",
      },
      {
        label: "Documentation",
        href: "https://github.com/kingjethro999/renv/tree/main/docs",
      },
      {
        label: "Security policy",
        href: "https://github.com/kingjethro999/renv/blob/main/SECURITY.md",
      },
      {
        label: "License (MIT)",
        href: "https://github.com/kingjethro999/renv/blob/main/LICENSE",
      },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-night text-night-ink">
      <CipherParticleField theme="dark" density={36} className="opacity-50" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-20 pb-10 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="display text-[clamp(2rem,4.4vw,3.25rem)] font-semibold">
            <SplitHeading text="Your next deploy shouldn't need a group chat." />
          </h2>
          <p className="lede mt-4 max-w-[56ch] leading-relaxed text-night-ink-2">
            Create a private repository, bind your project with{" "}
            <code className="font-mono text-[0.9375rem] text-night-ink">
              renv init
            </code>
            , and let configuration travel like code.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <MagneticButton>
              <Link
                href="/login"
                className="press inline-flex items-center rounded-full bg-white px-6 py-3 text-sm font-medium text-ink transition-opacity hover:opacity-90"
              >
                Create repository
              </Link>
            </MagneticButton>
            <a
              href="https://github.com/kingjethro999/renv"
              target="_blank"
              rel="noreferrer"
              className="press inline-flex items-center gap-2 rounded-full border border-night-line bg-night-surface px-5 py-3 text-sm font-medium text-night-ink transition-colors hover:border-night-ink-2"
            >
              <Image
                src="/integrations/github.svg"
                alt=""
                width={16}
                height={16}
                className="invert"
              />
              Star on GitHub
            </a>
          </div>
        </div>

        <div className="mt-20 grid gap-12 border-t border-night-line pt-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2">
              <LogoMark size={28} />
              <span className="text-[1.0625rem] font-semibold tracking-[-0.02em]">
                renv
              </span>
            </span>
            <p className="mt-4 max-w-[36ch] text-[0.9375rem] leading-relaxed text-night-ink-2">
              Private, Git-style environment variables. Encrypted on your
              device; readable only with your grant.
            </p>
            <span className="tnum mt-5 inline-flex items-center rounded border border-night-line px-2 py-1 font-mono text-[11px] text-night-ink-2">
              v{pkg.version}
            </span>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-mono text-[11px] font-medium tracking-[0.08em] text-night-ink-2 uppercase">
                {col.title}
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.internal ? (
                      <Link
                        href={link.href}
                        className="text-sm text-night-ink-2 transition-colors hover:text-night-ink"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-sm text-night-ink-2 transition-colors hover:text-night-ink"
                        {...(link.href.startsWith("http")
                          ? { target: "_blank", rel: "noreferrer" }
                          : {})}
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-night-line pt-7 text-[0.8125rem] text-night-ink-2/80">
          <span>© 2026 King Jethro · MIT License</span>
          <span aria-hidden="true">·</span>
          <span>Built in public, one commit at a time.</span>
          <span className="ml-auto font-mono text-xs">
            github.com/kingjethro999/renv
          </span>
        </div>
      </div>
    </footer>
  );
}
