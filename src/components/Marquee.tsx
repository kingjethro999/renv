const ITEMS = [
  "Encrypted on your device",
  "Zero-knowledge",
  "Branches + environments",
  "Pull requests",
  "Append-only rollback",
  "IAM policies",
  "CLI + agent skill",
  "MIT licensed",
];

/**
 * Infinite mono marquee divider with edge fade masks and pause-on-hover.
 * Decorative duplicate content is hidden from assistive tech.
 */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <section
      aria-hidden="true"
      className="renv-marquee-wrap relative overflow-hidden border-b border-line bg-surface py-3.5 select-none"
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-surface to-transparent"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-surface to-transparent"
      />
      <div className="renv-marquee-track flex w-max items-center">
        {row.map((item, i) => (
          <span key={i} className="flex items-center whitespace-nowrap">
            <span className="px-5 font-mono text-xs tracking-[0.14em] text-ink-3 uppercase">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-pine/70" />
          </span>
        ))}
      </div>
    </section>
  );
}
