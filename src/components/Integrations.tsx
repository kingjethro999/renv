import Image from "next/image";
import { SplitHeading } from "./SplitHeading";
import { SpotlightCard } from "./fx/SpotlightCard";

const TARGETS = [
  { file: "vercel", name: "Vercel", kind: "Serverless env sync" },
  { file: "netlify", name: "Netlify", kind: "Build & edge env" },
  { file: "amazonaws", name: "AWS", kind: "SSM & Secrets Manager" },
  { file: "docker", name: "Docker", kind: "Compose & runtime inject" },
  { file: "github", name: "GitHub", kind: "Actions & Dependabot" },
];

export function Integrations() {
  return (
    <section
      aria-labelledby="integrations-heading"
      className="border-b border-line"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="max-w-2xl">
          <h2
            id="integrations-heading"
            className="title text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold text-ink"
          >
            <SplitHeading text="From Renv to your deploy target." />
          </h2>
          <p className="lede mt-4 leading-relaxed text-ink-2">
            One-click sync to the platforms teams ship on is planned right after
            the core sync loop. Push encrypted values, land them where your
            deploy reads them, and keep a single source of truth.
          </p>
        </div>

        <ul
          className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
          aria-label="Planned integrations"
        >
          {TARGETS.map((target) => (
            <li key={target.file}>
              <SpotlightCard className="p-5 text-center">
                <div className="flex flex-col items-center justify-center gap-2.5 py-2">
                  <Image
                    src={`/integrations/${target.file}.svg`}
                    alt={target.name}
                    width={26}
                    height={26}
                    className="h-6 w-6 object-contain opacity-60 grayscale transition-all duration-300 group-hover:opacity-100 group-hover:grayscale-0"
                    loading="lazy"
                  />
                  <span className="text-sm font-medium text-ink">
                    {target.name}
                  </span>
                  <span className="text-xs text-ink-3">{target.kind}</span>
                  <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-ink-3 uppercase">
                    Planned
                  </span>
                </div>
              </SpotlightCard>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-[0.8125rem] text-ink-3">
          Brand marks belong to their owners and name planned integrations.
          Nothing syncs anywhere until you connect a target.
        </p>
      </div>
    </section>
  );
}
