import type { TaskStatus, WorldId } from './types';

export function getStartOfTodayUTC(referenceDate: Date = new Date()): Date {
  return new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function toDateInputValue(iso?: string): string {
  if (!iso) {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function describeDueDistance(dueIso: string, status: TaskStatus): string {
  if (status === 'Completed') return 'Closed';
  const due = new Date(dueIso);
  if (Number.isNaN(due.getTime())) return '—';
  const todayStart = getStartOfTodayUTC().getTime();
  const dueStart = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const diffDays = Math.round((dueStart - todayStart) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Due tomorrow';
  if (diffDays > 1) return `In ${diffDays}d`;
  if (diffDays === -1) return '1d overdue';
  return `${Math.abs(diffDays)}d overdue`;
}

export function getWorldIdForTask(task: { status: TaskStatus; isOverdue?: boolean }): WorldId {
  if (task.status === 'Completed') return 'completed';
  if (task.isOverdue) return 'overdue';
  if (task.status === 'In Progress') return 'in-progress';
  return 'pending';
}
