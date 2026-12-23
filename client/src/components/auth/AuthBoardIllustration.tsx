/** Static hand-drawn chalkboard SVG shown on mobile, reduced motion, or WebGL fallback. */
export function AuthBoardIllustration() {
  return (
    <div className="mx-auto flex w-full max-w-[380px] items-center justify-center p-4">
      <svg
        viewBox="0 0 380 280"
        className="h-auto w-full"
        role="img"
        aria-label="Illustration of a green classroom chalkboard with chalk sticks and pinned paper notes"
      >
        {/* Board shadow */}
        <rect x="34" y="42" width="318" height="202" rx="14" fill="rgba(0,0,0,0.22)" />
        {/* Wooden frame */}
        <rect x="28" y="34" width="318" height="202" rx="12" fill="#7B5636" stroke="#1E2A28" strokeWidth="4" />
        {/* Board green interior */}
        <rect x="44" y="50" width="286" height="170" rx="6" fill="#1F3D36" stroke="#5A3D24" strokeWidth="3" />

        {/* Chalk doodles */}
        <path
          d="M66 86h94M66 108h66"
          stroke="#F2F4EF"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M68 152c14 10 26 22 36 32"
          stroke="#8CC7E8"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.8"
        />
        <circle cx="152" cy="176" r="18" stroke="#F6D35B" strokeWidth="3" strokeDasharray="6 6" fill="none" />

        {/* Pinned paper notes */}
        <g transform="translate(202 68) rotate(5)">
          <rect width="74" height="62" rx="4" fill="#FAFBF7" stroke="#1E2A28" strokeWidth="2.5" />
          <circle cx="37" cy="9" r="5" fill="#F08A8A" stroke="#1E2A28" strokeWidth="2" />
          <path d="M12 28h46M12 40h34" stroke="#1E2A28" strokeWidth="3" strokeLinecap="round" />
        </g>

        <g transform="translate(118 118) rotate(-6)">
          <rect width="84" height="66" rx="4" fill="#F6D35B" stroke="#1E2A28" strokeWidth="2.5" />
          <circle cx="42" cy="9" r="5" fill="#8CC7E8" stroke="#1E2A28" strokeWidth="2" />
          <path d="M14 30h50M14 44h38" stroke="#1E2A28" strokeWidth="3" strokeLinecap="round" />
        </g>

        <g transform="translate(232 146) rotate(4)">
          <rect width="68" height="54" rx="4" fill="#8CC7E8" stroke="#1E2A28" strokeWidth="2.5" />
          <circle cx="34" cy="8" r="4.5" fill="#F6D35B" stroke="#1E2A28" strokeWidth="2" />
          <path d="M12 26h40M12 37h28" stroke="#1E2A28" strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Wooden chalk tray */}
        <rect x="20" y="230" width="334" height="18" rx="6" fill="#5A3D24" stroke="#1E2A28" strokeWidth="3.5" />
        {/* Resting chalk sticks */}
        <rect x="70" y="220" width="44" height="10" rx="4" fill="#F2F4EF" stroke="#1E2A28" strokeWidth="2" />
        <rect x="126" y="221" width="38" height="9" rx="4" fill="#F6D35B" stroke="#1E2A28" strokeWidth="2" />
        <rect x="176" y="221" width="36" height="9" rx="4" fill="#F08A8A" stroke="#1E2A28" strokeWidth="2" />
        {/* Eraser */}
        <rect x="256" y="214" width="54" height="16" rx="3" fill="#3A2B1D" stroke="#1E2A28" strokeWidth="2.2" />
        <rect x="256" y="224" width="54" height="6" rx="2" fill="#D5D7CF" />
      </svg>
    </div>
  );
}
