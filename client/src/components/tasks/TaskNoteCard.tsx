import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Task, TaskStatus } from '../../lib/types';
import { describeDueDistance, formatShortDate } from '../../lib/dates';
import {
  AlarmBellIcon,
  ClockIcon,
  EraserIcon,
  PencilIcon,
  PriorityChalkSticks,
  ThumbtackIcon,
} from '../icons/HandDrawnIcons';

interface TaskNoteCardProps {
  task: Task;
  index: number;
  isWiping: boolean;
  isBusy: boolean;
  onStatusChange: (task: Task, nextStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDeleteRequest: (task: Task) => void;
}

const PIN_COLOR: Record<TaskStatus, string> = {
  Pending: '#F6D35B',
  'In Progress': '#8CC7E8',
  Completed: '#7AD4A6',
};

const TILT_PATTERN = ['-0.7deg', '0.6deg', '-0.35deg', '0.8deg'];
const STATUS_OPTIONS: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export function TaskNoteCard({
  task,
  index,
  isWiping,
  isBusy,
  onStatusChange,
  onEdit,
  onDeleteRequest,
}: TaskNoteCardProps) {
  const isCompleted = task.status === 'Completed';
  const tilt = TILT_PATTERN[index % TILT_PATTERN.length];
  const distance = describeDueDistance(task.dueDate, task.status);
  const pinColor = task.isOverdue ? '#F08A8A' : PIN_COLOR[task.status];

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: -16, scale: 0.96 }}
      animate={
        isWiping
          ? {
              opacity: 0,
              clipPath: 'inset(0 0 0 100%)',
              transition: { duration: 0.38, ease: [0.4, 0, 0.2, 1] },
            }
          : {
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
            }
      }
      style={{ '--note-tilt': tilt } as CSSProperties}
      className="paper-note note-hover-lift relative rounded-md px-4 pt-6 pb-4"
    >
      {/* Eraser sweep overlay shown only after server DELETE succeeds */}
      {isWiping && (
        <motion.div
          aria-hidden="true"
          initial={{ left: '-12%', opacity: 0.95 }}
          animate={{ left: '96%', opacity: 1 }}
          transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
          className="pointer-events-none absolute top-1/2 z-20 -translate-y-1/2 rounded border-2 border-[#1E2A28] bg-[#F08A8A] p-2 shadow-md"
        >
          <EraserIcon className="h-6 w-6 text-[#1E2A28]" />
        </motion.div>
      )}

      {/* Thumbtack pin */}
      <div className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2">
        <ThumbtackIcon color={pinColor} className="h-7 w-7" />
      </div>

      {/* Header row: quick complete button + animated chalk strikethrough title */}
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          disabled={isBusy || isWiping}
          onClick={() => onStatusChange(task, isCompleted ? 'Pending' : 'Completed')}
          aria-label={isCompleted ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`}
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 border-[#1E2A28] transition-colors ${
            isCompleted ? 'bg-[#1F3D36] text-[#F6D35B]' : 'bg-white text-transparent hover:bg-[#F1F2EA]'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <motion.path
              d="M4.4 12.7c1.6 1.5 3.2 3.3 4.8 5.2 3.2-4.2 6.8-8.1 10.6-11.6"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: isCompleted ? 1 : 0, opacity: isCompleted ? 1 : 0 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <Link
            to={`/tasks/${task.id}`}
            className="relative inline-block break-words text-[17px] font-bold leading-snug text-[#1E2A28] underline-offset-4 hover:underline"
          >
            <span className={isCompleted ? 'text-[#4A5A56]' : ''}>{task.title}</span>
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ scaleX: isCompleted ? 1 : 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="pointer-events-none absolute top-1/2 right-0 left-0 h-[2.5px] -translate-y-1/2 rounded-full bg-[#1F3D36]"
            />
          </Link>

          {task.description && (
            <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-[#4A5A56]">
              {task.description}
            </p>
          )}
        </div>
      </div>

      {/* Priority (chalk sticks + word) & Due / Overdue status */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#1E2A28]/15 pt-3">
        <PriorityChalkSticks priority={task.priority} />

        {task.isOverdue ? (
          <span className="inline-flex items-center gap-1 rounded border-2 border-[#1E2A28] bg-[#F08A8A] px-2 py-0.5 text-[12px] font-bold text-[#1E2A28]">
            <AlarmBellIcon className="h-3.5 w-3.5" />
            <span>Overdue · {formatShortDate(task.dueDate)}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#4A5A56] tabular-nums">
            <ClockIcon className="h-3.5 w-3.5" />
            <span>
              {formatShortDate(task.dueDate)} ({distance})
            </span>
          </span>
        )}
      </div>

      {/* Status dropdown (no drag-and-drop dependency) + Edit & Delete (eraser) */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={`status-${task.id}`} className="sr-only">
          Change status for {task.title}
        </label>
        <select
          id={`status-${task.id}`}
          disabled={isBusy || isWiping}
          value={task.status}
          onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
          className="min-h-[38px] w-full rounded border-2 border-[#1E2A28] bg-white px-2.5 text-[13px] font-bold text-[#1E2A28] disabled:opacity-50 sm:w-auto sm:flex-1"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>

        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            disabled={isBusy || isWiping}
            onClick={() => onEdit(task)}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded border-2 border-[#1E2A28] bg-[#F1F2EA] px-2.5 text-[13px] font-bold text-[#1E2A28] hover:bg-[#8CC7E8]/45 disabled:opacity-50 sm:flex-none"
          >
            <PencilIcon className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            disabled={isBusy || isWiping}
            onClick={() => onDeleteRequest(task)}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded border-2 border-[#1E2A28] bg-[#F08A8A]/45 px-2.5 text-[13px] font-bold text-[#1E2A28] hover:bg-[#F08A8A] disabled:opacity-50 sm:flex-none"
          >
            <EraserIcon className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
