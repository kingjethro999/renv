"use client";

import { Check, Copy, Terminal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SplitHeading } from "./SplitHeading";

const PROMPT = `Set up Renv in this project:
1. Install the CLI with install.sh / install.ps1 from github.com/kingjethro999/renv
2. Run \`renv login\` and wait for me to finish sign-in
3. Run \`renv init\`, show me the detected files, and wait for my selection
4. Run \`renv pull\`, then \`renv diff\` (summarize variable names only, never print production values)`;

const POINTS = [
  {
    title: "You sign in, the agent doesn't",
    body: "Authentication is a human step. The skill forbids fabricating tokens or asking for secrets in chat.",
  },
  {
    title: "Inject, don't write",
    body: "Agents run your dev server through renv run, so plaintext never lands in project files or transcripts.",
  },
  {
    title: "Names, not values",
    body: "The skill instructs agents to report which variable names changed and stop whenever a value would be exposed.",
  },
];

export function AgentSkill() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROMPT);
    } catch {
      /* clipboard unavailable */
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-labelledby="agent-heading"
      className="border-b border-line bg-surface"
    >
      <div className="mx-auto grid w-full max-w-6xl items-start gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          <h2
            id="agent-heading"
            className="title text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold text-ink"
          >
            <SplitHeading text="Give your coding agent the instructions." />
          </h2>
          <p className="lede mt-4 max-w-[54ch] leading-relaxed text-ink-2">
            Renv ships a versioned agent skill so Claude Code, Codex, Cursor,
            and similar tools can install the CLI and sync a project inside
            guardrails that keep secrets out of transcripts.
          </p>

          <div className="mt-10">
            {POINTS.map((point) => (
              <div
                key={point.title}
                className="border-t border-line py-5 last:border-b"
              >
                <h3 className="font-medium text-ink">{point.title}</h3>
                <p className="mt-1 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-2">
                  {point.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bezel-frame-dark rounded-2xl border border-night-line p-2">
          <div className="overflow-hidden rounded-xl border border-night-line bg-night">
            <div className="flex h-11 items-center gap-2.5 border-b border-night-line px-4">
              <Terminal size={15} className="text-mint" />
              <span className="text-[0.8125rem] font-medium text-night-ink">
                Paste into your coding agent
              </span>
              <button
                type="button"
                onClick={copy}
                aria-label={copied ? "Copied" : "Copy prompt"}
                className="press ml-auto inline-flex items-center gap-1.5 rounded-md border border-night-line px-2.5 py-1.5 text-xs font-medium text-night-ink-2 transition-colors hover:border-night-ink-2 hover:text-night-ink"
              >
                {copied ? (
                  <Check size={13} strokeWidth={2.5} className="text-mint" />
                ) : (
                  <Copy size={13} strokeWidth={2} />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto px-4 py-5 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-night-ink-2">
              {PROMPT}
            </pre>
            <div className="border-t border-night-line px-4 py-3 text-[0.8125rem] text-night-ink-2/80">
              Published at{" "}
              <a
                href="https://github.com/kingjethro999/renv/blob/main/skills/renv/SKILL.md"
                target="_blank"
                rel="noreferrer"
                className="font-mono text-night-ink underline decoration-night-line underline-offset-4 hover:decoration-mint"
              >
                skills/renv/SKILL.md
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
