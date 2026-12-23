import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractErrorMessage, tasksApi } from '../lib/api';
import type { Task, TaskStatus } from '../lib/types';
import { describeDueDistance, formatShortDate } from '../lib/dates';
import { useTaskModal } from '../context/TaskModalContext';
import { DeleteConfirmModal } from '../components/tasks/DeleteConfirmModal';
import {
  AlarmBellIcon,
  ArrowLeftIcon,
  ClockIcon,
  EraserIcon,
  PencilIcon,
  PriorityChalkSticks,
  ThumbtackIcon,
} from '../components/icons/HandDrawnIcons';

const STATUS_OPTIONS: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { openEdit, revision, bumpRevision, showToast } = useTaskModal();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadTask = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await tasksApi.getById(id);
      setTask(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load this task.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask, revision]);

  const handleStatusChange = async (status: TaskStatus) => {
    if (!task || task.status === status) return;
    setUpdatingStatus(true);
    setError('');
    try {
      const updated = await tasksApi.update(task.id, { status });
      setTask(updated);
      showToast(`Status updated to ${status}.`);
      bumpRevision();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!task) return;
    setDeleting(true);
    try {
      await tasksApi.remove(task.id);
      showToast(`Erased "${task.title}".`);
      bumpRevision();
      navigate('/tasks', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-[16px] font-bold text-[#F2F4EF]">Loading note…</p>
      </main>
    );
  }

  if (!task) {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-heading text-[44px] text-[#F6D35B]">Note not found</h1>
        <p className="mt-2 text-[16px] text-[#F2F4EF]">
          {error || 'This task does not exist or belongs to another account.'}
        </p>
        <Link
          to="/tasks"
          className="mt-6 inline-flex items-center gap-2 rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-5 py-2.5 text-[15px] font-bold text-[#1E2A28]"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to My Tasks</span>
        </Link>
      </main>
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#F6D35B] underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        <span>Back to My Tasks</span>
      </Link>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border-2 border-[#F08A8A] bg-[#F08A8A]/15 px-4 py-3 text-[14px] font-bold text-[#F08A8A]"
        >
          {error}
        </div>
      )}

      <article className="paper-note relative mt-6 rounded-lg px-6 pt-10 pb-8 sm:px-8">
        <div className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2">
          <ThumbtackIcon color={task.isOverdue ? '#F08A8A' : '#F6D35B'} className="h-9 w-9" />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PriorityChalkSticks priority={task.priority} />
          {task.isOverdue ? (
            <span className="inline-flex items-center gap-1 rounded border-2 border-[#1E2A28] bg-[#F08A8A] px-2.5 py-0.5 text-[13px] font-bold text-[#1E2A28]">
              <AlarmBellIcon className="h-4 w-4" />
              <span>Overdue</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#4A5A56]">
              <ClockIcon className="h-4 w-4" />
              <span>{describeDueDistance(task.dueDate, task.status)}</span>
            </span>
          )}
        </div>

        <h1 className="font-heading mt-3 break-words text-[clamp(2.4rem,6vw,3.6rem)] leading-tight text-[#1E2A28]">
          {task.title}
        </h1>

        <p className="mt-4 whitespace-pre-wrap text-[17px] leading-relaxed text-[#1E2A28]">
          {task.description || 'No notes added for this task.'}
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-y-2 border-dashed border-[#1E2A28]/20 py-4 text-[14px] sm:grid-cols-3">
          <div>
            <dt className="font-bold text-[#4A5A56]">Due date</dt>
            <dd className="mt-0.5 font-bold text-[#1E2A28] tabular-nums">
              {formatShortDate(task.dueDate)}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-[#4A5A56]">Created</dt>
            <dd className="mt-0.5 font-bold text-[#1E2A28] tabular-nums">
              {formatShortDate(task.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-[#4A5A56]">Last updated</dt>
            <dd className="mt-0.5 font-bold text-[#1E2A28] tabular-nums">
              {formatShortDate(task.updatedAt)}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="detail-status" className="text-[14px] font-bold text-[#1E2A28]">
              Status:
            </label>
            <select
              id="detail-status"
              disabled={updatingStatus}
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
              className="min-h-[40px] rounded-md border-2 border-[#1E2A28] bg-white px-3 text-[14px] font-bold text-[#1E2A28]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="ml-auto flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openEdit(task)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border-2 border-[#1E2A28] bg-[#F1F2EA] px-4 text-[14px] font-bold text-[#1E2A28] hover:bg-[#8CC7E8]/45"
            >
              <PencilIcon className="h-4 w-4" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border-2 border-[#1E2A28] bg-[#F08A8A]/65 px-4 text-[14px] font-bold text-[#1E2A28] hover:bg-[#F08A8A]"
            >
              <EraserIcon className="h-4 w-4" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </article>

      <DeleteConfirmModal
        taskTitle={deleteOpen ? task.title : null}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        deleting={deleting}
      />
    </main>
  );
}
