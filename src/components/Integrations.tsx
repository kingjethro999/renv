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
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <Reveal>
          <div className="max-w-2xl">
            <h2
              id="integrations-heading"
              className="title text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-ink"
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

        <Reveal delay={0.06}>
          <ul
            className="mt-12 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-5"
            aria-label="Planned integrations"
          >
            {TARGETS.map((target) => (
              <li
                key={target.file}
                className="group flex flex-col items-center justify-center gap-2.5 bg-canvas px-4 py-8"
              >
                <Image
                  src={`/integrations/${target.file}.svg`}
                  alt=""
                  width="26"
                  height="26"
                  className="h-6 w-6 object-contain opacity-50 grayscale transition-all group-hover:opacity-100 group-hover:grayscale-0"
                  loading="lazy"
                />
                <span className="text-sm font-medium text-ink-2">{target.name}</span>
                <span className="font-mono text-[10px] tracking-wide text-ink-3 uppercase">
                  Planned
                </span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="mt-5 text-[0.8125rem] text-ink-3">
            Brand marks belong to their owners and are shown to name planned
            integrations. Nothing is synced anywhere until you connect it.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
