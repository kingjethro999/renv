import {
  EyeOff,
  History,
  MessagesSquare,
  UserRoundPlus,
} from "lucide-react";
import { Reveal } from "./Reveal";

const PAINS = [
  {
    icon: MessagesSquare,
    title: "Scattered forever",
    body: "Chat history is searchable, forwardable, and impossible to recall. A secret pasted once lives in every export, screenshot, and new-hire DM thread.",
  },
  {
    icon: History,
    title: "No history, no rollback",
    body: "Nobody knows which database URL staging used last Tuesday, or who changed the JWT secret last deploy. Drift is discovered in production.",
  },
  {
    icon: EyeOff,
    title: "No review, no guardrails",
    body: "Anyone can paste the production value into a development chat. There is no diff, no approval, and no branch protection for configuration.",
  },
  {
    icon: UserRoundPlus,
    title: "Onboarding by DM",
    body: "Every new teammate waits for someone to assemble a .env from fragments. Revoking one person's access means rotating secrets nobody can enumerate.",
  },
];

const MESSAGES = [
  {
    initials: "M",
    name: "Maya · DevOps",
    time: "09:41",
    body: "new prod db is live, use this:",
    code: "DATABASE_URL=postgres://app:••••••••@db.internal:5432/prod",
  },
  {
    initials: "L",
    name: "Leo · Frontend",
    time: "09:44",
    body: "what redis does staging use??",
    code: "REDIS_URL=redis://cache.staging.internal:6379/2",
  },
  {
    initials: "Y",
    name: "You",
    time: "10:02",
    body: "rotated JWT_SECRET — new value in your DMs",
    code: "JWT_SECRET=••••••••••••••••",
    mine: true,
  },
];

export function Problem() {
  return (
    <section aria-labelledby="problem-heading" className="border-b border-line">
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
        <div>
          <Reveal>
            <h2 id="problem-heading" className="title text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink">
              Secrets don&rsquo;t belong in chat.
            </h2>
            <p className="lede mt-5 max-w-[56ch] text-[1.0625rem] leading-relaxed text-ink-2">
              Teams ship every day, and every ship can add a variable. When the
              update travels through a group chat, the copy drifts, the review
              never happens, and the secret outlives everyone&rsquo;s access.
            </p>
          </Reveal>

          <div className="mt-10">
            {PAINS.map((pain, i) => {
              const Icon = pain.icon;
              return (
                <Reveal key={pain.title} delay={i * 0.06}>
                  <div className="flex gap-4 border-t border-line py-6 last:border-b">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-pine">
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div>
                      <h3 className="font-semibold text-ink">{pain.title}</h3>
                      <p className="mt-1 max-w-[52ch] leading-relaxed text-ink-2">
                        {pain.body}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>

        <Reveal delay={0.1} y={32}>
          <div className="rounded-[20px] border border-line bg-surface shadow-card">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
              <MessagesSquare size={17} className="text-pine" />
              <span className="font-semibold text-ink">#general</span>
              <span className="text-[0.8125rem] text-ink-3">team chat</span>
              <span className="ml-auto rounded-full bg-surface-2 px-2.5 py-1 text-[0.75rem] font-medium text-ink-3">
                Illustrative
              </span>
            </div>
            <div className="space-y-5 px-5 py-6">
              {MESSAGES.map((m) => (
                <div key={m.name} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-bold ${
                      m.mine ? "bg-pine text-white" : "bg-surface-2 text-ink-2"
                    }`}
                  >
                    {m.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.875rem]">
                      <span className="font-semibold text-ink">{m.name}</span>{" "}
                      <span className="text-ink-3">{m.time}</span>
                    </p>
                    <p className="mt-0.5 text-ink-2">{m.body}</p>
                    <code className="mt-2 block overflow-x-auto rounded-lg bg-surface-2 px-3 py-2 font-mono text-[0.75rem] whitespace-nowrap text-ink-2">
                      {m.code}
                    </code>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-5 py-3.5 text-[0.8125rem] text-ink-3">
              Every one of these messages is still searchable today.
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
