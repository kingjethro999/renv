import Image from "next/image";
import { Reveal } from "./Reveal";

const TARGETS = [
  { file: "vercel", name: "Vercel" },
  { file: "netlify", name: "Netlify" },
  { file: "amazonaws", name: "AWS" },
  { file: "docker", name: "Docker" },
  { file: "github", name: "GitHub" },
];

export function Integrations() {
  return (
    <section aria-labelledby="integrations-heading" className="border-b border-line">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
        <Reveal>
          <div className="max-w-2xl">
            <h2
              id="integrations-heading"
              className="title text-[clamp(1.7rem,3vw,2.375rem)] font-bold text-ink"
            >
              From Renv to your deploy target.
            </h2>
            <p className="lede mt-4 leading-relaxed text-ink-2">
              One-click sync to the platforms teams already ship on is planned
              right after the core loop — push encrypted values, land them
              where the deploy reads them, and keep one source of truth.
            </p>
          </div>
        </Reveal>

        <ul className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" aria-label="Planned integrations">
          {TARGETS.map((target, i) => (
            <li key={target.file}>
              <Reveal delay={i * 0.06}>
                <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface px-4 py-7 shadow-card transition-transform duration-300 hover:-translate-y-0.5">
                  <Image
                    src={`/integrations/${target.file}.svg`}
                    alt=""
                    width="32"
                    height="32"
                    className="h-8 w-8 object-contain opacity-80"
                    loading="lazy"
                  />
                  <span className="font-semibold text-ink">{target.name}</span>
                  <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-ink-3 uppercase">
                    Planned
                  </span>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal delay={0.1}>
          <p className="mt-6 text-[0.8125rem] text-ink-3">
            Brand marks belong to their owners and are shown to name planned
            integrations. Nothing is synced anywhere until you connect it.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
