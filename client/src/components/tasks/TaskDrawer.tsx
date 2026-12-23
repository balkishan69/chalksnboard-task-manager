import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Task, TaskInput, TaskPriority, TaskStatus } from '../../lib/types';
import { toDateInputValue } from '../../lib/dates';
import { validateTask, type FieldErrors } from '../../lib/validation';
import { extractErrorMessage } from '../../lib/api';

interface TaskDrawerProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: TaskInput, editingId?: string) => Promise<void>;
  editingTask?: Task | null;
  initialTitle?: string;
}

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High'];
const STATUSES: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export function TaskDrawer({
  open,
  onClose,
  onSubmit,
  editingTask,
  initialTitle = '',
}: TaskDrawerProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('Pending');
  const [dueDate, setDueDate] = useState(toDateInputValue());
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || '');
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setDueDate(toDateInputValue(editingTask.dueDate));
    } else {
      setTitle(initialTitle);
      setDescription('');
      setPriority('Medium');
      setStatus('Pending');
      setDueDate(toDateInputValue());
    }
    setFieldErrors({});
    setServerError('');
  }, [open, editingTask, initialTitle]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateTask(title, description, dueDate);
    setFieldErrors(errs);
    setServerError('');
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(
        {
          title: title.trim(),
          description: description.trim(),
          priority,
          status,
          dueDate: new Date(`${dueDate}T12:00:00.000Z`).toISOString(),
        },
        editingTask?.id
      );
      onClose();
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Could not save task.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-drawer-title"
    >
      <button
        type="button"
        aria-label="Close drawer backdrop"
        className="flex-1 cursor-default"
        onClick={onClose}
      />
      <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-[#111110] bg-white">
        <div className="flex items-center justify-between border-b border-[#D9D6CE] bg-[#F8F7F3] px-6 py-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554F]">
              {editingTask ? 'Update Folio' : 'New Folio'}
            </p>
            <h2
              id="task-drawer-title"
              className="font-display text-[32px] font-bold uppercase leading-none text-[#111110]"
            >
              {editingTask ? 'Edit Task' : 'Draft New Task'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-10 w-10 items-center justify-center border border-[#D9D6CE] text-[#111110] hover:border-[#111110]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-5 px-6 py-6">
          {serverError && (
            <div
              role="alert"
              className="border border-[#9A2818] bg-[#9A2818]/8 px-4 py-3 text-sm text-[#9A2818]"
            >
              {serverError}
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
            >
              Task Title *
            </label>
            <input
              id="task-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship Postman API collection"
              className="mt-2 min-h-[46px] w-full border border-[#111110] bg-[#F8F7F3] px-3.5 text-[16px] text-[#111110] focus:bg-white"
            />
            {fieldErrors.title && (
              <p className="mt-1.5 font-mono text-[11px] text-[#9A2818]">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
            >
              Description
            </label>
            <textarea
              id="task-desc"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance notes, checklist steps, or links…"
              className="mt-2 w-full border border-[#D9D6CE] bg-[#F8F7F3] px-3.5 py-2.5 text-[15px] text-[#111110] focus:border-[#111110] focus:bg-white"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-[#57554F]">
              <span>{fieldErrors.description || 'Optional notes'}</span>
              <span>{description.length}/2000</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-priority"
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-2 min-h-[44px] w-full border border-[#111110] bg-[#F8F7F3] px-3 font-mono text-[12px] text-[#111110]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-status"
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
              >
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="mt-2 min-h-[44px] w-full border border-[#111110] bg-[#F8F7F3] px-3 font-mono text-[12px] text-[#111110]"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="task-due"
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
            >
              Due Date *
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-2 min-h-[46px] w-full border border-[#111110] bg-[#F8F7F3] px-3.5 font-mono text-[13px] text-[#111110]"
            />
            {fieldErrors.dueDate && (
              <p className="mt-1.5 font-mono text-[11px] text-[#9A2818]">{fieldErrors.dueDate}</p>
            )}
          </div>

          <div className="mt-auto flex items-center gap-3 border-t border-[#D9D6CE] pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 border border-[#111110] bg-[#1D2220] px-5 py-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#FAFAF7] transition-colors hover:bg-[#0B4F3B] disabled:opacity-50"
            >
              {submitting ? 'Saving…' : editingTask ? 'Save Changes' : 'Save to Ledger'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#D9D6CE] px-5 py-3 font-mono text-[12px] uppercase tracking-[0.14em] text-[#111110] hover:border-[#111110]"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
