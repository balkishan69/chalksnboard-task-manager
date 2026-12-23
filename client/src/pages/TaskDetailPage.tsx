import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { extractErrorMessage, tasksApi } from '../lib/api';
import type { Task, TaskInput, TaskStatus } from '../lib/types';
import { describeDueDistance, formatShortDate, getWorldIdForTask } from '../lib/dates';
import { WORLD_BY_ID } from '../three/worldConfig';
import { WorldMastheadCanvas } from '../components/worlds/WorldMasthead';
import { TaskDrawer } from '../components/tasks/TaskDrawer';
import { DeleteConfirmModal } from '../components/tasks/DeleteConfirmModal';

const STATUS_OPTIONS: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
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
  }, [loadTask]);

  const handleStatusChange = async (status: TaskStatus) => {
    if (!task || task.status === status) return;
    setUpdatingStatus(true);
    setError('');
    try {
      const updated = await tasksApi.update(task.id, { status });
      setTask(updated);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleUpdate = async (payload: TaskInput) => {
    if (!task) return;
    const updated = await tasksApi.update(task.id, payload);
    setTask(updated);
  };

  const handleDelete = async () => {
    if (!task) return;
    setDeleting(true);
    try {
      await tasksApi.remove(task.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="mx-auto max-w-[1440px] px-6 py-24">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#57554F]">
          Loading folio…
        </p>
      </main>
    );
  }

  if (!task) {
    return (
      <main id="main-content" className="mx-auto max-w-2xl px-6 py-24">
        <h1 className="font-display text-[54px] font-bold uppercase text-[#111110]">
          Folio unavailable.
        </h1>
        <p className="mt-3 text-[17px] text-[#57554F]">
          {error || 'This task does not exist or belongs to another account.'}
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 border border-[#111110] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </main>
    );
  }

  const world = WORLD_BY_ID[getWorldIdForTask(task)];

  return (
    <main id="main-content" className="min-h-screen bg-white">
      {/* Detail masthead in task's exact matching world ink color */}
      <section
        style={{ backgroundColor: world.inkHex, color: world.textHex }}
        className="relative overflow-hidden transition-colors duration-500"
      >
        <span
          aria-hidden="true"
          className="font-display-tight pointer-events-none absolute right-6 bottom-0 select-none text-[clamp(4.5rem,17vw,14rem)] font-extrabold uppercase opacity-70"
          style={{ color: world.watermarkHex }}
        >
          {world.giantWord}
        </span>

        <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-5 py-12 sm:px-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] hover:underline"
              style={{ color: world.mutedHex }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Board
            </Link>

            <p
              className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em]"
              style={{ color: world.accentHex }}
            >
              {world.index} — {task.status}
              {task.isOverdue ? ' · Overdue' : ''} · {task.priority} Priority
            </p>
            <h1 className="font-display-tight mt-2 text-[clamp(2.8rem,6.5vw,5.4rem)] font-extrabold uppercase">
              {task.title}
            </h1>
          </div>

          <div className="flex justify-start lg:col-span-4 lg:justify-end">
            <WorldMastheadCanvas worldId={world.id} className="h-52 w-60" />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-5 py-12 sm:px-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {error && (
            <div role="alert" className="mb-6 border border-[#9A2818] bg-[#9A2818]/8 px-4 py-3 text-sm text-[#9A2818]">
              {error}
            </div>
          )}

          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554F]">
            Description &amp; Notes
          </h2>
          <p className="mt-4 whitespace-pre-wrap text-[19px] leading-relaxed text-[#111110]">
            {task.description || 'No description notes recorded for this task.'}
          </p>

          {/* Status transitions */}
          <div className="mt-10 border-t border-[#D9D6CE] pt-8">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554F]">
              Transition Status
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {STATUS_OPTIONS.map((option) => {
                const active = task.status === option;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={updatingStatus || active}
                    onClick={() => handleStatusChange(option)}
                    className={`border px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? 'border-[#111110] bg-[#111110] text-[#FAFAF7]'
                        : 'border-[#D9D6CE] text-[#111110] hover:border-[#111110]'
                    } disabled:cursor-default`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-[#D9D6CE] pt-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 border border-[#111110] bg-[#1D2220] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7] hover:bg-[#0B4F3B]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit Task
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-2 border border-[#9A2818] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A2818] hover:bg-[#9A2818] hover:text-[#FAFAF7]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete Task
            </button>
          </div>
        </div>

        {/* Right Folio Metadata Ledger */}
        <aside className="lg:col-span-4">
          <dl className="divide-y divide-[#D9D6CE] border border-[#111110] bg-[#F8F7F3] px-6 py-2">
            {[
              { dt: 'Priority', dd: task.priority },
              { dt: 'Status', dd: task.status },
              { dt: 'Due Date', dd: formatShortDate(task.dueDate) },
              { dt: 'Schedule', dd: describeDueDistance(task.dueDate, task.status) },
              { dt: 'Created Date', dd: formatShortDate(task.createdAt) },
              { dt: 'Last Updated', dd: formatShortDate(task.updatedAt) },
              { dt: 'Mongo ID', dd: task.id },
            ].map((item) => (
              <div key={item.dt} className="flex items-baseline justify-between gap-4 py-4">
                <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#57554F]">
                  {item.dt}
                </dt>
                <dd className="break-all text-right font-mono-tab text-[12px] text-[#111110]">
                  {item.dd}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>

      <TaskDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleUpdate}
        editingTask={task}
      />

      <DeleteConfirmModal
        taskTitle={deleteOpen ? task.title : null}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        deleting={deleting}
      />
    </main>
  );
}
