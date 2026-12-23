import { motion } from 'motion/react';

/** Ink ring accent layered behind the last hero word when stamped. */
export function ChalkMarkSplash({ active, stampKey }: { active: boolean; stampKey: number }) {
  if (!active) return null;

  return (
    <motion.span
      key={stampKey}
      aria-hidden="true"
      initial={{ scale: 0.45, opacity: 0, rotate: -14 }}
      animate={{ scale: 1, opacity: 0.88, rotate: -6 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute -right-5 -bottom-3 -z-10 h-28 w-28 select-none mix-blend-multiply sm:-right-8 sm:-bottom-5 sm:h-40 sm:w-40"
    >
      <svg viewBox="0 0 180 180" fill="none" className="h-full w-full">
        <circle cx="90" cy="90" r="62" stroke="#9A2818" strokeWidth="10" strokeDasharray="18 7 32 6 24 8" opacity="0.82" />
        <circle cx="90" cy="90" r="48" stroke="#9A2818" strokeWidth="3.2" opacity="0.72" />
        <circle cx="90" cy="90" r="74" stroke="#8A3E12" strokeWidth="2.5" strokeDasharray="4 14 22 10" opacity="0.58" />
        <circle cx="28" cy="46" r="5" fill="#9A2818" opacity="0.7" />
        <circle cx="152" cy="42" r="4" fill="#9A2818" opacity="0.65" />
        <circle cx="156" cy="128" r="6" fill="#9A2818" opacity="0.55" />
        <circle cx="34" cy="142" r="3.5" fill="#9A2818" opacity="0.65" />
        <circle cx="118" cy="18" r="3" fill="#9A2818" opacity="0.5" />
      </svg>
    </motion.span>
  );
}
