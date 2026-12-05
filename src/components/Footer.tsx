import Image from "next/image";
import pkg from "../../package.json";
import { LogoMark } from "./Logo";
import { Reveal } from "./Reveal";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: "#product" },
      { label: "Workflow", href: "#workflow" },
      { label: "Security model", href: "#security" },
      { label: "CLI", href: "#cli" },
    ],
  },
  {
    title: "Resources",
    links: [
      {
        label: "Documentation",
        href: "https://github.com/kingjethro999/renv/tree/main/docs",
      },
      {
        label: "Roadmap",
        href: "https://github.com/kingjethro999/renv/blob/main/docs/roadmap.md",
      },
      {
        label: "Agent skill",
        href: "https://github.com/kingjethro999/renv/blob/main/skills/renv/SKILL.md",
      },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "GitHub repository", href: "https://github.com/kingjethro999/renv" },
      {
        label: "Contributing",
        href: "https://github.com/kingjethro999/renv/blob/main/CONTRIBUTING.md",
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
    <footer className="bg-night text-night-ink">
      <div className="mx-auto w-full max-w-6xl px-4 pt-20 pb-10 sm:px-6">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="display text-[clamp(2rem,4.4vw,3.25rem)] font-semibold">
              Your next deploy shouldn&rsquo;t need a group chat.
            </h2>
            <p className="lede mt-4 max-w-[56ch] leading-relaxed text-night-ink-2">
              Create a private repository, bind your project with{" "}
              <code className="font-mono text-[0.9375rem] text-night-ink">renv init</code>, and
              let configuration travel like code from now on.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a
                href="/login"
                className="press inline-flex items-center rounded-md bg-white px-5 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-85"
              >
                Get started
              </a>
              <a
                href="https://github.com/kingjethro999/renv"
                target="_blank"
                rel="noreferrer"
                className="press inline-flex items-center gap-2 rounded-md border border-night-line px-5 py-2.5 text-sm font-medium text-night-ink transition-colors hover:border-night-ink-2"
              >
                <Image
                  src="/integrations/github.svg"
                  alt=""
                  width="16"
                  height="16"
                  className="invert"
                />
                Star on GitHub
              </a>
            </div>
          </div>
        </Reveal>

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
              device; readable by no one you didn&rsquo;t grant.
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
                    <a
                      href={link.href}
                      className="text-sm text-night-ink-2 transition-colors hover:text-night-ink"
                      {...(link.href.startsWith("http")
                        ? { target: "_blank", rel: "noreferrer" }
                        : {})}
                    >
                      {link.label}
                    </a>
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
