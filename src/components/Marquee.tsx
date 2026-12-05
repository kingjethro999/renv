const ITEMS = [
  "Encrypted on your device",
  "Zero-knowledge",
  "Branches + environments",
  "Pull requests",
  "Rollback",
  "IAM policies",
  "CLI + agent skill",
  "MIT licensed",
];

/**
 * Infinite mono marquee divider (react-bits style loop, CSS-driven).
 * Decorative duplicate content is hidden from assistive tech.
 */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <section
      aria-hidden="true"
      className="overflow-hidden border-b border-line bg-surface py-3.5 select-none"
    >
      <div className="renv-marquee-track flex w-max items-center">
        {row.map((item, i) => (
          <span key={i} className="flex items-center whitespace-nowrap">
            <span className="px-5 font-mono text-xs tracking-[0.14em] text-ink-3 uppercase">
              {item}
            </span>
            <span className="text-line-strong">/</span>
          </span>
        ))}
      </div>
    </section>
  );
}
