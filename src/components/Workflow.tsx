import { Reveal } from "./Reveal";

const STEPS = [
  {
    n: "01",
    title: "Detect and bind",
    body: "renv init finds .env, JSON, YAML, TOML, Docker, and certificate candidates in your project. You confirm the files; a .renv/ folder binds the workspace to a repository, branch, and environment.",
    code: "renv init",
  },
  {
    n: "02",
    title: "Encrypt and push",
    body: "Values are encrypted on your device and uploaded as ciphertext. Every push is a commit with an author and message — or a pull request where the branch requires review.",
    code: 'renv push -m "rotate db credentials"',
  },
  {
    n: "03",
    title: "Review and merge",
    body: "DevOps sees variable names, intent, and change structure before approval. Decryption still requires a key grant, so reviewers can approve without holding production values.",
    code: "renv diff",
  },
  {
    n: "04",
    title: "Sync everywhere",
    body: "Teammates pull the same encrypted history to any enrolled device. renv run injects values into your dev server without writing plaintext files to disk.",
    code: "renv run -- npm run dev",
  },
];

export function Workflow() {
  return (
    <section id="workflow" aria-labelledby="workflow-heading" className="border-b border-line">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <Reveal>
          <h2 id="workflow-heading" className="title max-w-3xl text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink">
            Configuration changes, handled like code.
          </h2>
          <p className="lede mt-4 max-w-[58ch] leading-relaxed text-ink-2">
            Four moves replace the group-chat relay: bind the project, push
            encrypted changes, review them, and pull the same truth on every
            machine.
          </p>
        </Reveal>

        <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.n}>
              <Reveal delay={i * 0.06}>
                <div className="border-t border-ink pt-5">
                  <span className="tnum font-mono text-xs text-ink-3">{step.n}</span>
                  <h3 className="mt-3 font-medium text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">
                    {step.body}
                  </p>
                  <code className="mt-4 inline-block rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-[0.75rem] text-ink">
                    {step.code}
                  </code>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
