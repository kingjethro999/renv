/**
 * Renv mark: a branch node drawn as geometry — main line, two nodes, one
 * diverging branch. Pine field, white strokes. Authored SVG, no raster.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label="Renv logo"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" className="fill-pine" />
      <g
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M11 10.4v11.2" />
        <path d="M11 16c3.6 0 8-1.9 8-5.4" />
      </g>
      <circle cx="11" cy="8" r="2.5" fill="#ffffff" />
      <circle cx="11" cy="24" r="2.5" fill="#ffffff" />
      <circle cx="19" cy="8" r="2.5" fill="#ffffff" />
    </svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-display text-[1.35rem] font-bold tracking-[-0.02em] text-ink">
        renv
      </span>
    </span>
  );
}
