import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { Task } from '../../lib/types';
import { describeDueDistance, formatShortDate } from '../../lib/dates';

interface TaskLedgerRowProps {
  task: Task;
  index: number;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  busyId: string | null;
}

const PRIORITY_STYLES: Record<Task['priority'], { bg: string; text: string; border: string }> = {
  High: { bg: '#9A2818', text: '#FAFAF7', border: '#9A2818' },
  Medium: { bg: '#E09A14', text: '#111110', border: '#A97006' },
  Low: { bg: '#F8F7F3', text: '#1D2220', border: '#D9D6CE' },
};

const STATUS_DOT: Record<Task['status'], string> = {
  Pending: '#8A3E12',
  'In Progress': '#E09A14',
  Completed: '#0B4F3B',
};

export function TaskLedgerRow({
  task,
  index,
  onToggleComplete,
  onEdit,
  onDelete,
  busyId,
}: TaskLedgerRowProps) {
  const isCompleted = task.status === 'Completed';
  const prio = PRIORITY_STYLES[task.priority];
  const isBusy = busyId === task.id;
  const distance = describeDueDistance(task.dueDate, task.status);

  return (
    <article
      className={`group grid grid-cols-1 items-start gap-4 border-b border-[#D9D6CE] px-4 py-5 transition-colors hover:bg-[#F8F7F3] sm:px-6 lg:grid-cols-12 lg:items-center ${
        isCompleted ? 'opacity-78' : ''
      }`}
    >
      {/* Index + Toggle complete button + Title */}
      <div className="flex items-start gap-3.5 lg:col-span-5">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onToggleComplete(task)}
          aria-label={isCompleted ? `Mark "${task.title}" as pending` : `Mark "${task.title}" as completed`}
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border transition-colors ${
            isCompleted
              ? 'border-[#0B4F3B] bg-[#0B4F3B] text-[#FAFAF7]'
              : 'border-[#111110] bg-white text-transparent hover:bg-[#1D2220]/8'
          }`}
        >
          {isCompleted ? <Check className="h-4 w-4" /> : <RotateCcw className="h-3.5 w-3.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono-tab text-[11px] text-[#57554F]">
              {String(index + 1).padStart(2, '0')}
            </span>
            <Link
              to={`/tasks/${task.id}`}
              className={`font-display text-[25px] font-bold uppercase leading-tight text-[#111110] underline-offset-4 hover:underline ${
                isCompleted ? 'line-through decoration-[#0B4F3B]' : ''
              }`}
            >
              {task.title}
            </Link>
          </div>
          {task.description && (
            <p className="mt-1 line-clamp-1 text-[14px] text-[#57554F]">{task.description}</p>
          )}
        </div>
      </div>

      {/* Priority badge */}
      <div className="flex flex-wrap items-center gap-2 pl-10 lg:col-span-2 lg:pl-0">
        <span
          style={{ backgroundColor: prio.bg, color: prio.text, borderColor: prio.border }}
          className="inline-block border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em]"
        >
          {task.priority}
        </span>
      </div>

      {/* Status pill */}
      <div className="flex items-center gap-2 pl-10 lg:col-span-2 lg:pl-0">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: task.isOverdue ? '#9A2818' : STATUS_DOT[task.status] }}
        />
        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#111110]">
          {task.status}
        </span>
        {task.isOverdue && (
          <span className="border border-[#9A2818] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#9A2818]">
            Overdue
          </span>
        )}
      </div>

      {/* Dates */}
      <div className="pl-10 font-mono-tab text-[11px] lg:col-span-1 lg:pl-0">
        <p className={task.isOverdue ? 'font-medium text-[#9A2818]' : 'text-[#111110]'}>
          {formatShortDate(task.dueDate)}
        </p>
        <p className={task.isOverdue ? 'text-[#9A2818]' : 'text-[#57554F]'}>{distance}</p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 pl-10 lg:col-span-2 lg:justify-end lg:pl-0">
        <Link
          to={`/tasks/${task.id}`}
          aria-label={`Open details for ${task.title}`}
          className="flex h-9 w-9 items-center justify-center border border-[#D9D6CE] text-[#111110] transition-colors hover:border-[#111110]"
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className="flex h-9 w-9 items-center justify-center border border-[#D9D6CE] text-[#111110] transition-colors hover:border-[#111110] disabled:opacity-40"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onDelete(task)}
          aria-label={`Delete ${task.title}`}
          className="flex h-9 w-9 items-center justify-center border border-[#D9D6CE] text-[#9A2818] transition-colors hover:border-[#9A2818] hover:bg-[#9A2818] hover:text-[#FAFAF7] disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
