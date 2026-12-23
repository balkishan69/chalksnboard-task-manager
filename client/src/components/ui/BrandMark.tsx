export function BrandMark({
  size = 34,
  discColor = '#9A2818',
  ringColor = '#E0B65E',
  inkColor = '#FAFAF7',
}: {
  size?: number;
  discColor?: string;
  ringColor?: string;
  inkColor?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="30" fill={discColor} />
      <circle cx="32" cy="32" r="24" stroke={ringColor} strokeWidth="1.5" />
      <path d="M21 44L32 17L43 44" stroke={inkColor} strokeWidth="2.5" strokeLinecap="square" />
      <line x1="25" y1="36" x2="39" y2="36" stroke={ringColor} strokeWidth="2" />
    </svg>
  );
}

/** Original curved circular monogram emblem used in the footer */
export function CircularStampSeal({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 180"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <path
          id="cnb-seal-arc"
          d="M 90, 90 m -66, 0 a 66,66 0 1,1 132,0 a 66,66 0 1,1 -132,0"
        />
      </defs>
      <circle cx="90" cy="90" r="84" stroke="#E0B65E" strokeWidth="1" strokeDasharray="3 4" />
      <circle cx="90" cy="90" r="52" stroke="#E0B65E" strokeWidth="1.2" />
      <text
        fill="#CFE6DD"
        fontSize="9.8"
        fontFamily="IBM Plex Mono, monospace"
        letterSpacing="2.8"
      >
        <textPath href="#cnb-seal-arc" startOffset="2%">
          CHALKSNBOARD · FOCUS DRAFTED · EST. 2026 ·
        </textPath>
      </text>
      <path d="M74 108L90 66L106 108" stroke="#FAFAF7" strokeWidth="3.2" strokeLinecap="square" />
      <line x1="79" y1="96" x2="101" y2="96" stroke="#E0B65E" strokeWidth="2.5" />
    </svg>
  );
}
