import {
  GitPullRequest,
  Lock,
  RefreshCw,
  ScanSearch,
} from "lucide-react";
import { Reveal } from "./Reveal";

const STEPS = [
  {
    n: "01",
    icon: ScanSearch,
    title: "Detect and bind",
    body: "renv init finds .env, JSON, YAML, TOML, Docker, and certificate candidates in your project. You confirm the files; a .renv/ folder binds the workspace to a repository, branch, and environment.",
    code: "renv init",
  },
  {
    n: "02",
    icon: Lock,
    title: "Encrypt and push",
    body: "Values are encrypted on your device and uploaded as ciphertext. Every push is a commit with an author and message — or a pull request where the branch requires review.",
    code: 'renv push -m "rotate db credentials"',
  },
  {
    n: "03",
    icon: GitPullRequest,
    title: "Review and merge",
    body: "DevOps sees variable names, intent, and change structure before approval. Decryption still requires a key grant, so reviewers can approve without holding production values.",
    code: "renv diff",
  },
  {
    n: "04",
    icon: RefreshCw,
    title: "Sync everywhere",
    body: "Teammates pull the same encrypted history to any enrolled device. renv run injects values into your dev server without writing plaintext files to disk.",
    code: "renv run -- npm run dev",
  },
];

export function Workflow() {
  return (
    <section id="workflow" aria-labelledby="workflow-heading" className="border-b border-line bg-surface">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <Reveal>
          <h2 id="workflow-heading" className="title max-w-3xl text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold text-ink">
            Configuration changes, handled like code.
          </h2>
          <p className="lede mt-5 max-w-[58ch] text-[1.0625rem] leading-relaxed text-ink-2">
            Four moves replace the group-chat relay: bind the project, push
            encrypted changes, review them, and pull the same truth on every
            machine.
          </p>
        </Reveal>

        <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <li key={step.n}>
                <Reveal delay={i * 0.08}>
                  <div className="border-t-2 border-line-strong pt-6">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[0.875rem] font-semibold text-pine">
                        {step.n}
                      </span>
                      <Icon size={20} strokeWidth={2} className="text-pine" />
                    </div>
                    <h3 className="mt-4 text-[1.125rem] font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 leading-relaxed text-ink-2">{step.body}</p>
                    <code className="mt-5 inline-block rounded-lg bg-surface-2 px-3 py-2 font-mono text-[0.8125rem] text-ink">
                      {step.code}
                    </code>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
