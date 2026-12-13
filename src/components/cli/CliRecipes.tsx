"use client";

import { Bot, GitPullRequest, Play, Server } from "lucide-react";
import { CopyCommand } from "@/components/CopyCommand";
import { SplitHeading } from "@/components/SplitHeading";
import { SpotlightCard } from "@/components/fx/SpotlightCard";

const RECIPES = [
  {
    icon: Play,
    tag: "Local dev",
    title: "Inject into memory with zero .env files",
    body: "Decrypt authorized development secrets into child process memory and forward SIGINT/SIGTERM cleanly. Leaving .env out of the working tree avoids accidental commits or editor leaks.",
    command: "renv run -- npm run dev",
  },
  {
    icon: Server,
    tag: "Headless CI",
    title: "Run non-interactively in pipelines",
    body: "Supply an API session token and vault passphrase via environment variables so build runners decrypt production values strictly in RAM without writing credentials.json.",
    command:
      'RENV_TOKEN="$TOKEN" RENV_PASSPHRASE="$PASS" renv run --env production -- ./deploy.sh',
  },
  {
    icon: GitPullRequest,
    tag: "Guarded branches",
    title: "Propose changes on protected branches",
    body: "Pass --pr explicitly, or let renv push fall back automatically when a protected branch rejects direct writes with HTTP 409.",
    command: 'renv push --branch main --env production --pr -m "rotate webhook key"',
  },
  {
    icon: Bot,
    tag: "Coding agents",
    title: "Pair with skills/renv/SKILL.md guardrails",
    body: "Coding agents run renv init, diff (names only), and renv run while human login and passphrases stay out of chat transcripts.",
    command: "renv diff && renv run -- npm test",
  },
];

export function CliRecipes() {
  return (
    <section
      id="recipes"
      aria-labelledby="recipes-heading"
      className="border-b border-line bg-canvas"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-pine uppercase">
              Recipes
            </p>
            <h2
              id="recipes-heading"
              className="title mt-2 text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold text-ink"
            >
              <SplitHeading text="Built for local shells, CI, and coding agents." />
            </h2>
          </div>
          <a
            href="https://github.com/kingjethro999/renv/blob/main/skills/renv/SKILL.md"
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-pine underline decoration-pine/30 underline-offset-4 hover:decoration-pine"
          >
            Read skills/renv/SKILL.md
          </a>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {RECIPES.map((recipe) => {
            const Icon = recipe.icon;
            return (
              <SpotlightCard
                key={recipe.title}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-line bg-surface p-5 sm:p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-canvas text-ink">
                      <Icon size={16} />
                    </span>
                    <span className="rounded-md bg-pine-soft px-2.5 py-0.5 font-mono text-[11px] font-medium text-pine">
                      {recipe.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink">
                    {recipe.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-2">
                    {recipe.body}
                  </p>
                </div>
                <CopyCommand command={recipe.command} className="mt-5" />
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
