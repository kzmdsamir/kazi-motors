/**
 * KZ MOTORS logo — original circular tachometer badge.
 *
 * Designed for this project (Dec 2026): an obsidian disc, a metallic
 * tick ring with a crimson redline arc, a white needle pointing at the
 * redline, and bold "KZ" at the centre. It is NOT copied from any
 * existing logo or trademark — no borrowed mark, no stock icon.
 * Used in the header, footer, favicon (public/favicon.svg) and OG image.
 */
export function LogoMark({
  size = 40,
  className,
  title = "KZ MOTORS",
}: {
  size?: number;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={title}
    >
      {/* Obsidian disc */}
      <circle cx="50" cy="50" r="48" fill="#0B0D10" />
      <circle
        cx="50"
        cy="50"
        r="48"
        fill="none"
        stroke="#262B35"
        strokeWidth="2"
      />
      {/* Outer crimson ring */}
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke="#E61E2A"
        strokeWidth="3"
      />
      {/* Tick ring: white ticks, crimson redline zone (top-right) */}
      <g strokeLinecap="round" strokeWidth="3">
        {[
          { a: -210, c: "#F8FAFC" },
          { a: -180, c: "#F8FAFC" },
          { a: -150, c: "#F8FAFC" },
          { a: -120, c: "#F8FAFC" },
          { a: -90, c: "#F8FAFC" },
          { a: -60, c: "#F8FAFC" },
          { a: -30, c: "#E61E2A" },
          { a: 0, c: "#E61E2A" },
          { a: 30, c: "#E61E2A" },
        ].map(({ a, c }) => {
          const rad = (a * Math.PI) / 180;
          const x1 = 50 + 34 * Math.cos(rad);
          const y1 = 50 + 34 * Math.sin(rad);
          const x2 = 50 + 40 * Math.cos(rad);
          const y2 = 50 + 40 * Math.sin(rad);
          return (
            <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} />
          );
        })}
      </g>
      {/* Redline arc (top-right quadrant) */}
      <path
        d="M 81.8 26.5 A 38 38 0 0 1 88 50"
        fill="none"
        stroke="#E61E2A"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Needle pointing into the redline */}
      <line
        x1="50"
        y1="50"
        x2="76"
        y2="30"
        stroke="#F8FAFC"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="6" fill="#E61E2A" />
      <circle cx="50" cy="50" r="2.5" fill="#F8FAFC" />
      {/* KZ wordmark */}
      <text
        x="50"
        y="82"
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="17"
        fontWeight="800"
        fill="#F8FAFC"
        letterSpacing="1"
      >
        KZ
      </text>
    </svg>
  );
}
