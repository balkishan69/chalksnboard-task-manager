import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Task, TaskInput, TaskPriority, TaskStatus } from '../../lib/types';
import { toDateInputValue } from '../../lib/dates';
import { validateTask, type FieldErrors } from '../../lib/validation';
import { extractErrorMessage } from '../../lib/api';
import { CloseIcon, PriorityChalkSticks, ThumbtackIcon } from '../icons/HandDrawnIcons';

interface TaskDrawerProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: TaskInput, editingId?: string) => Promise<void>;
  editingTask?: Task | null;
}

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High'];
const STATUSES: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export function TaskDrawer({ open, onClose, onSubmit, editingTask }: TaskDrawerProps) {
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
      setTitle('');
      setDescription('');
      setPriority('Medium');
      setStatus('Pending');
      setDueDate(toDateInputValue());
    }
    setFieldErrors({});
    setServerError('');
  }, [open, editingTask]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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
      setServerError(extractErrorMessage(err, 'Could not save this task. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-modal-title"
        >
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            aria-label="Close dialog"
            onClick={onClose}
            className="absolute inset-0 bg-[#101E1A]/75"
          />

          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="paper-note relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-lg px-6 pt-8 pb-6"
          >
            <div className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2">
              <ThumbtackIcon color="#F6D35B" className="h-8 w-8" />
            </div>

            <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-[#1E2A28]/25 pb-3">
              <h2
                id="task-modal-title"
                className="font-heading text-[34px] leading-none text-[#1E2A28]"
              >
                {editingTask ? 'Edit task' : 'Add a new task'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close form"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-[#1E2A28] text-[#1E2A28] hover:bg-[#F1F2EA]"
              >
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {serverError && (
                <div
                  role="alert"
                  className="rounded-md border-2 border-[#1E2A28] bg-[#F08A8A]/45 px-4 py-2.5 text-[14px] font-bold text-[#1E2A28]"
                >
                  {serverError}
                </div>
              )}

              <div>
                <label htmlFor="task-title" className="block text-[14px] font-bold text-[#1E2A28]">
                  Task title <span className="text-[#8B2626]">*</span>
                </label>
                <input
                  id="task-title"
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Finish chapter 4 notes"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 text-[15px] text-[#1E2A28]"
                />
                {fieldErrors.title && (
                  <p role="alert" className="mt-1 text-[13px] font-bold text-[#8B2626]">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="task-desc" className="block text-[14px] font-bold text-[#1E2A28]">
                  Notes (optional)
                </label>
                <textarea
                  id="task-desc"
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Any details you want to remember…"
                  className="mt-1.5 w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 py-2 text-[15px] text-[#1E2A28]"
                />
                <div className="mt-1 flex justify-between text-[12px] text-[#4A5A56]">
                  <span className={fieldErrors.description ? 'font-bold text-[#8B2626]' : ''}>
                    {fieldErrors.description || 'Up to 2,000 characters'}
                  </span>
                  <span className="tabular-nums">{description.length}/2000</span>
                </div>
              </div>

              <div>
                <span className="block text-[14px] font-bold text-[#1E2A28]">Priority</span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {PRIORITIES.map((p) => {
                    const selected = priority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        aria-pressed={selected}
                        className={`flex min-h-[42px] items-center justify-center rounded-md border-2 px-2 transition-colors ${
                          selected
                            ? 'border-[#1E2A28] bg-[#F6D35B]/45 font-bold'
                            : 'border-[#1E2A28]/30 bg-white hover:border-[#1E2A28]'
                        }`}
                      >
                        <PriorityChalkSticks priority={p} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="task-status" className="block text-[14px] font-bold text-[#1E2A28]">
                    Status
                  </label>
                  <select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="mt-1.5 min-h-[44px] w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 text-[15px] text-[#1E2A28]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="task-due" className="block text-[14px] font-bold text-[#1E2A28]">
                    Due date <span className="text-[#8B2626]">*</span>
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 text-[15px] text-[#1E2A28]"
                  />
                  {fieldErrors.dueDate && (
                    <p role="alert" className="mt-1 text-[13px] font-bold text-[#8B2626]">
                      {fieldErrors.dueDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-md border-2 border-[#1E2A28] bg-[#1F3D36] px-5 py-2.5 text-[15px] font-bold text-[#F2F4EF] shadow-[0_3px_0_#1E2A28] transition-colors hover:bg-[#172F2A] disabled:opacity-50"
                >
                  {submitting ? 'Saving…' : editingTask ? 'Save changes' : 'Pin task to board'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border-2 border-[#1E2A28] bg-white px-5 py-2.5 text-[15px] font-bold text-[#1E2A28] hover:bg-[#F1F2EA]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
