/**
 * Renv mark: a branch node drawn as geometry with a main line, two nodes, and one
 * diverging branch.
 */
export function LogoMark({
  size = 32,
  dark = false,
}: {
  size?: number;
  dark?: boolean;
}) {
  const fg = dark ? "#09090b" : "#ffffff";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label="Renv logo"
      className="shrink-0"
    >
      <rect
        width="32"
        height="32"
        rx="6"
        className={dark ? "fill-white" : "fill-ink"}
      />
      <g fill="none" stroke={fg} strokeWidth="2" strokeLinecap="round">
        <path d="M11 10.4v11.2" />
        <path d="M11 16c3.6 0 8-1.9 8-5.4" />
      </g>
      <circle cx="11" cy="8" r="2.5" fill={fg} />
      <circle cx="11" cy="24" r="2.5" fill={fg} />
      <circle cx="19" cy="8" r="2.5" fill={fg} />
    </svg>
  );
}

export function Logo({
  size = 32,
  dark = false,
}: {
  size?: number;
  dark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} dark={dark} />
      <span
        className={`text-[1.0625rem] font-semibold tracking-[-0.02em] ${
          dark ? "text-night-ink" : "text-ink"
        }`}
      >
        renv
      </span>
    </span>
  );
}
