"use client";

import { Check, Copy, EyeOff, Terminal, UserRoundCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "./Reveal";

const PROMPT = `Set up Renv in this project:
1. Install the CLI with install.sh / install.ps1 from github.com/kingjethro999/renv
2. Run \`renv login\` and wait for me to finish sign-in
3. Run \`renv init\`, show me the detected files, and wait for my selection
4. Run \`renv pull\`, then \`renv diff\` — summarize variable names only, never print production values`;

const POINTS = [
  {
    icon: UserRoundCheck,
    title: "You sign in, the agent doesn't",
    body: "Authentication is a human step. The skill forbids fabricating tokens or asking for secrets in chat.",
  },
  {
    icon: Terminal,
    title: "Inject, don't write",
    body: "Agents run your dev server through renv run, so plaintext never lands in project files or transcripts.",
  },
  {
    icon: EyeOff,
    title: "Names, not values",
    body: "The skill teaches agents to report which variables changed — and to stop whenever a value would be exposed.",
  },
];

export function AgentSkill() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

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
    <section aria-labelledby="agent-heading" className="border-b border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:py-28">
        <div>
          <Reveal>
            <h2
              id="agent-heading"
              className="title text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink"
            >
              Give your coding agent the instructions.
            </h2>
            <p className="lede mt-5 max-w-[54ch] text-[1.0625rem] leading-relaxed text-ink-2">
              Renv ships a versioned agent skill so Claude Code, Codex, Cursor,
              and similar tools can install the CLI and sync a project —
              inside guardrails that keep secrets out of the transcript.
            </p>
          </Reveal>
          <div className="mt-10 space-y-7">
            {POINTS.map((point, i) => {
              const Icon = point.icon;
              return (
                <Reveal key={point.title} delay={i * 0.07}>
                  <div className="flex gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pine-soft text-pine">
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div>
                      <h3 className="font-semibold text-ink">{point.title}</h3>
                      <p className="mt-1 max-w-[50ch] leading-relaxed text-ink-2">
                        {point.body}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        <Reveal delay={0.1} y={32}>
          <div className="overflow-hidden rounded-[20px] border border-night-line bg-night shadow-pop">
            <div className="flex items-center gap-2.5 border-b border-night-line px-5 py-3.5">
              <Terminal size={16} className="text-mint" />
              <span className="text-[0.875rem] font-medium text-night-ink">
                Paste into your coding agent
              </span>
              <button
                type="button"
                onClick={copy}
                aria-label={copied ? "Copied" : "Copy prompt"}
                className="press ml-auto inline-flex items-center gap-1.5 rounded-full bg-night-surface-2 px-3.5 py-2 text-[0.8125rem] font-semibold text-night-ink-2 transition-colors hover:text-night-ink"
              >
                {copied ? (
                  <Check size={14} strokeWidth={2.5} className="text-mint" />
                ) : (
                  <Copy size={14} strokeWidth={2.25} />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto px-5 py-6 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-night-ink-2">
              {PROMPT}
            </pre>
            <div className="border-t border-night-line px-5 py-3.5 text-[0.8125rem] text-night-ink-2/80">
              Published at{" "}
              <a
                href="https://github.com/kingjethro999/renv/blob/main/skills/renv/SKILL.md"
                target="_blank"
                rel="noreferrer"
                className="font-mono text-night-ink underline decoration-mint/50 underline-offset-4 hover:text-mint"
              >
                skills/renv/SKILL.md
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
