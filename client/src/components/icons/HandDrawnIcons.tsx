import type { TaskPriority } from '../../lib/types';

interface IconProps {
  className?: string;
}

const baseProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

/** Hand-drawn clock for Pending */
export function ClockIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M12.2 3.1c4.9-.2 8.9 3.7 8.9 8.7 0 5-4 9.1-9.1 9.1-5.1 0-9.1-4.1-8.9-9 .2-4.6 3.9-8.6 9.1-8.8Z" />
      <path d="M11.9 7.4l.1 4.9 3.4 2.1" />
    </svg>
  );
}

/** Hand-drawn pencil for In Progress / Edit */
export function PencilIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M4.2 19.8l.9-4.1L15.6 5.1c.9-.8 2.2-.8 3 .1l.3.3c.8.9.8 2.2-.1 3L8.3 19l-4.1.8Z" />
      <path d="M13.4 7.3l3.3 3.3" />
      <path d="M4.8 15.6l3.5 3.3" />
    </svg>
  );
}

/** Hand-drawn tick for Completed */
export function TickIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M4.4 12.7c1.6 1.5 3.2 3.3 4.8 5.2 3.2-4.2 6.8-8.1 10.6-11.6" />
    </svg>
  );
}

/** Hand-drawn alarm bell for Overdue */
export function AlarmBellIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M6.2 16.5c.8-1.4 1-3.3 1-5.3 0-2.9 2.1-5.2 4.8-5.2s4.8 2.3 4.8 5.2c0 2 .3 3.9 1.1 5.3H6.2Z" />
      <path d="M10.1 18.8c.5.9 1.1 1.3 1.9 1.3s1.4-.4 1.9-1.3" />
      <path d="M12 4.2V6" />
      <path d="M4.2 7.2c.6-1.3 1.4-2.3 2.5-3" />
      <path d="M19.8 7.2c-.6-1.3-1.4-2.3-2.5-3" />
    </svg>
  );
}

/** Hand-drawn chalkboard eraser for Delete */
export function EraserIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M5.4 19.2L15.1 9.4l4.1 4.1-7.4 5.7H5.4Z" />
      <path d="M15.1 9.4l2.1-2.1c.8-.8 2.1-.8 2.9 0l1.1 1.1c.8.8.8 2.1 0 2.9l-2 2.2" />
      <path d="M4.2 19.2h15.2" />
      <path d="M7.6 13.6l3.9 3.9" />
    </svg>
  );
}

/** Hand-drawn board mark for header logo (original classroom frame) */
export function ChalkBoardMark({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect
        x="3"
        y="5"
        width="30"
        height="24"
        rx="4"
        fill="#1F3D36"
        stroke="#F6D35B"
        strokeWidth="2.4"
      />
      <path
        d="M10.5 17.5c1.8 1.6 3.2 3.2 4.6 4.7 3.2-4 6.6-7.6 10.4-10.6"
        stroke="#F2F4EF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7 29.5h22" stroke="#D9A875" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="20" y="25.5" width="7" height="2.6" rx="1.2" fill="#F08A8A" />
    </svg>
  );
}

/** Hand-drawn thumbtack pin rendered at the top of paper notes */
export function ThumbtackIcon({
  color = '#F6D35B',
  className = 'h-6 w-6',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <circle cx="14" cy="11" r="7.2" fill={color} stroke="#1E2A28" strokeWidth="2" />
      <circle cx="11.6" cy="8.8" r="1.6" fill="#FAFBF7" opacity="0.85" />
      <path d="M14 18.2l-.4 6.2" stroke="#1E2A28" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Hand-drawn stacked board icon for Total Tasks */
export function BoardStackIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M7.5 9.5h9" />
      <path d="M7.5 13h6.5" />
      <path d="M7.5 16.5h4" />
    </svg>
  );
}

export function PlusIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M12 5.2v13.6" />
      <path d="M5.2 12h13.6" />
    </svg>
  );
}

export function SearchIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="11" cy="11" r="6.4" />
      <path d="M16 16l4 4" />
    </svg>
  );
}

export function LogoutIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M14.5 5H6.8c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h7.7" />
      <path d="M10.5 12h9.2" />
      <path d="M16.5 8.5L20 12l-3.5 3.5" />
    </svg>
  );
}

export function MenuIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M4 7.2h16" />
      <path d="M4 12.1h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function CloseIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function RefreshIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M19.2 12a7.2 7.2 0 1 1-2.1-5.1" />
      <path d="M19.2 4.5v4.3h-4.3" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M19.2 12H5.4" />
      <path d="M10.5 6.8L5 12l5.5 5.2" />
    </svg>
  );
}

export function EyeIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2.8 12s3.5-6 9.2-6 9.2 6 9.2 6-3.5 6-9.2 6-9.2-6-9.2-6Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

export function EyeOffIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3.5 4.2L20.5 19.8" />
      <path d="M9.6 6.3A9.4 9.4 0 0 1 12 6c5.7 0 9.2 6 9.2 6a16.8 16.8 0 0 1-3 3.7" />
      <path d="M6.2 8.2C4.2 9.8 2.8 12 2.8 12s3.5 6 9.2 6c1.5 0 2.9-.4 4.1-1" />
    </svg>
  );
}

const PRIORITY_COUNT: Record<TaskPriority, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
};

const PRIORITY_COLOR: Record<TaskPriority, string> = {
  Low: '#8CC7E8',
  Medium: '#F6D35B',
  High: '#F08A8A',
};

/** Renders 1 (Low), 2 (Medium), or 3 (High) chalk sticks alongside the word. */
export function PriorityChalkSticks({
  priority,
  onBoard = false,
}: {
  priority: TaskPriority;
  onBoard?: boolean;
}) {
  const count = PRIORITY_COUNT[priority];
  const color = PRIORITY_COLOR[priority];

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[13px] font-bold"
      style={{ color: onBoard ? '#F2F4EF' : '#1E2A28' }}
    >
      <svg
        width="30"
        height="16"
        viewBox="0 0 30 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {[0, 1, 2].map((idx) => {
          const active = idx < count;
          const x = 3 + idx * 9;
          return (
            <rect
              key={idx}
              x={x}
              y={active ? 2.5 + (2 - idx) * 1.1 : 6.5}
              width="5.5"
              height={active ? 11.5 - (2 - idx) * 1.1 : 7}
              rx="1.8"
              fill={active ? color : 'transparent'}
              stroke={onBoard ? '#F2F4EF' : '#1E2A28'}
              strokeWidth="1.5"
              opacity={active ? 1 : 0.28}
            />
          );
        })}
      </svg>
      <span>{priority}</span>
    </span>
  );
}
