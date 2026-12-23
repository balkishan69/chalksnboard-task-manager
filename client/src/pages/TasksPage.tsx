import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { extractErrorMessage, tasksApi } from '../lib/api';
import type { Task, TaskPriority, TaskStatus } from '../lib/types';
import { useTaskModal } from '../context/TaskModalContext';
import { TaskNoteCard } from '../components/tasks/TaskNoteCard';
import { DeleteConfirmModal } from '../components/tasks/DeleteConfirmModal';
import {
  AlarmBellIcon,
  ClockIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TickIcon,
} from '../components/icons/HandDrawnIcons';

interface ColumnDef {
  status: TaskStatus;
  title: string;
  emptyText: string;
  accent: string;
  icon: ReactNode;
}

const COLUMNS: ColumnDef[] = [
  {
    status: 'Pending',
    title: 'Pending',
    emptyText: 'No pending tasks.',
    accent: '#F6D35B',
    icon: <ClockIcon className="h-5 w-5" />,
  },
  {
    status: 'In Progress',
    title: 'In Progress',
    emptyText: 'No tasks in progress.',
    accent: '#8CC7E8',
    icon: <PencilIcon className="h-5 w-5" />,
  },
  {
    status: 'Completed',
    title: 'Completed',
    emptyText: 'No completed tasks yet.',
    accent: '#F2F4EF',
    icon: <TickIcon className="h-5 w-5" />,
  },
];

export function TasksPage() {
  const { openCreate, openEdit, revision, bumpRevision, showToast } = useTaskModal();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialStatusFilter = useMemo<'All' | TaskStatus>(() => {
    const s = searchParams.get('status');
    if (s === 'Pending' || s === 'In Progress' || s === 'Completed') return s;
    return 'All';
  }, [searchParams]);

  const initialOverdue = searchParams.get('overdue') === 'true';

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>(initialStatusFilter);
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [overdueOnly, setOverdueOnly] = useState<boolean>(initialOverdue);
  const [sortBy, setSortBy] = useState<'dueDate' | 'createdAt' | 'priority' | 'title'>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [wipingId, setWipingId] = useState<string | null>(null);

  // Keep filter state in sync when user arrives via a Dashboard stat click
  useEffect(() => {
    const s = searchParams.get('status');
    if (s === 'Pending' || s === 'In Progress' || s === 'Completed') {
      setStatusFilter(s);
    } else if (!s) {
      setStatusFilter('All');
    }
    setOverdueOnly(searchParams.get('overdue') === 'true');
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 240);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await tasksApi.list({
        q: debouncedQuery || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
        overdue: overdueOnly ? 'true' : undefined,
        sort: sortBy,
        order: sortOrder,
      });
      setTasks(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your tasks.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, statusFilter, priorityFilter, overdueOnly, sortBy, sortOrder]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, revision]);

  const updateUrlFilters = (nextStatus: 'All' | TaskStatus, nextOverdue: boolean) => {
    const next = new URLSearchParams();
    if (nextStatus !== 'All') next.set('status', nextStatus);
    if (nextOverdue) next.set('overdue', 'true');
    setSearchParams(next, { replace: true });
  };

  const handleStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    if (task.status === nextStatus) return;
    setBusyId(task.id);
    setError('');
    try {
      await tasksApi.update(task.id, { status: nextStatus });
      showToast(
        nextStatus === 'Completed'
          ? `"${task.title}" marked Completed.`
          : `Moved "${task.title}" to ${nextStatus}.`
      );
      bumpRevision();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setDeleting(true);
    setError('');
    try {
      // Only play the eraser wipe AFTER the server DELETE succeeds.
      await tasksApi.remove(target.id);
      setPendingDelete(null);
      setDeleting(false);
      setWipingId(target.id);
      window.setTimeout(() => {
        setTasks((curr) => curr.filter((t) => t.id !== target.id));
        setWipingId(null);
        showToast(`Erased "${target.title}".`);
        bumpRevision();
      }, 390);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete task. Please try again.'));
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setOverdueOnly(false);
    setSortBy('dueDate');
    setSortOrder('asc');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    Boolean(debouncedQuery) ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    overdueOnly;

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      Pending: [],
      'In Progress': [],
      Completed: [],
    };
    for (const task of tasks) {
      map[task.status].push(task);
    }
    return map;
  }, [tasks]);

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-heading text-[clamp(2.5rem,6vw,3.8rem)] leading-tight text-[#F6D35B]">
          My Tasks
        </h1>
        <p className="mt-1 text-[15px] text-[#F2F4EF]/90">
          Paper notes pinned to your board. Use the status menu on any note to move it between columns.
        </p>
      </div>

      {/* Persistent Search & Filters bar */}
      <section
        aria-label="Search and filter tasks"
        className="chalk-surface rounded-xl p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <label htmlFor="tasks-search" className="sr-only">
              Search tasks
            </label>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A5A56]" />
            <input
              id="tasks-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title or notes…"
              className="min-h-[42px] w-full rounded-md border-2 border-[#1E2A28] bg-[#FAFBF7] pr-3 pl-9 text-[15px] text-[#1E2A28]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tasks-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="tasks-status-filter"
              value={statusFilter}
              onChange={(e) => {
                const next = e.target.value as 'All' | TaskStatus;
                setStatusFilter(next);
                updateUrlFilters(next, overdueOnly);
              }}
              className="min-h-[42px] w-full rounded-md border-2 border-[#1E2A28] bg-[#FAFBF7] px-2.5 text-[14px] font-bold text-[#1E2A28]"
            >
              <option value="All">Status: All</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tasks-priority-filter" className="sr-only">
              Filter by priority
            </label>
            <select
              id="tasks-priority-filter"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'All' | TaskPriority)}
              className="min-h-[42px] w-full rounded-md border-2 border-[#1E2A28] bg-[#FAFBF7] px-2.5 text-[14px] font-bold text-[#1E2A28]"
            >
              <option value="All">Priority: All</option>
              <option value="High">High (3 sticks)</option>
              <option value="Medium">Medium (2 sticks)</option>
              <option value="Low">Low (1 stick)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tasks-sort" className="sr-only">
              Sort tasks
            </label>
            <select
              id="tasks-sort"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, ord] = e.target.value.split(':');
                setSortBy(field as typeof sortBy);
                setSortOrder(ord as 'asc' | 'desc');
              }}
              className="min-h-[42px] w-full rounded-md border-2 border-[#1E2A28] bg-[#FAFBF7] px-2.5 text-[14px] font-bold text-[#1E2A28]"
            >
              <option value="dueDate:asc">Due soonest</option>
              <option value="dueDate:desc">Due latest</option>
              <option value="priority:desc">Highest priority</option>
              <option value="createdAt:desc">Newest created</option>
              <option value="title:asc">Title A–Z</option>
            </select>
          </div>

          <div className="flex items-center md:col-span-2">
            <button
              type="button"
              aria-pressed={overdueOnly}
              onClick={() => {
                const next = !overdueOnly;
                setOverdueOnly(next);
                updateUrlFilters(statusFilter, next);
              }}
              className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-md border-2 px-3 text-[13px] font-bold transition-colors ${
                overdueOnly
                  ? 'border-[#1E2A28] bg-[#F08A8A] text-[#1E2A28]'
                  : 'border-[#F2F4EF]/45 bg-[#1F3D36] text-[#F2F4EF] hover:border-[#F08A8A]'
              }`}
            >
              <AlarmBellIcon className="h-4 w-4" />
              <span>Overdue</span>
            </button>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#F2F4EF]/20 pt-3 text-[13px]">
            <span className="text-[#F2F4EF]/90">
              Showing {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} with active filters.
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-bold text-[#F6D35B] underline underline-offset-4 hover:opacity-85"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border-2 border-[#F08A8A] bg-[#F08A8A]/15 px-4 py-3 text-[15px] font-bold text-[#F08A8A]"
        >
          {error}
        </div>
      )}

      {/* Three Columns: Pending, In Progress, Completed (stacks cleanly on mobile) */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((col) => (
            <div key={col} className="chalk-surface h-52 rounded-xl p-4">
              <div className="h-6 w-28 rounded bg-[#F2F4EF]/20" />
              <div className="mt-4 h-28 rounded-md bg-[#FAFBF7]/20" />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 && !hasActiveFilters ? (
        <div className="chalk-surface rounded-xl px-6 py-16 text-center">
          <p className="font-heading text-[36px] text-[#F2F4EF]">
            No tasks yet. Add your first one.
          </p>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-[#F2F4EF]/85">
            Once you add a task, it will appear pinned as a paper note under Pending, In Progress, or Completed.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-6 inline-flex items-center gap-1.5 rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-5 py-2.5 text-[15px] font-bold text-[#1E2A28] shadow-[0_3px_0_#1E2A28]"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Add task</span>
          </button>
        </div>
      ) : tasks.length === 0 && hasActiveFilters ? (
        <div className="chalk-surface rounded-xl px-6 py-14 text-center">
          <p className="font-heading text-[32px] text-[#F2F4EF]">
            No tasks match these filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-md border-2 border-[#F6D35B] px-4 py-2 text-[14px] font-bold text-[#F6D35B] hover:bg-[#F6D35B] hover:text-[#1E2A28]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const list = grouped[col.status];
            const dimmed = statusFilter !== 'All' && statusFilter !== col.status;

            return (
              <section
                key={col.status}
                aria-label={`${col.title} tasks`}
                className={`chalk-surface flex min-w-0 flex-col rounded-xl p-4 ${
                  dimmed ? 'opacity-55' : ''
                }`}
              >
                <div className="mb-4 flex items-center justify-between gap-2 border-b-2 border-dashed border-[#F2F4EF]/25 pb-3">
                  <div className="flex items-center gap-2" style={{ color: col.accent }}>
                    {col.icon}
                    <h2 className="font-heading text-[28px] leading-none">{col.title}</h2>
                  </div>
                  <span
                    className="rounded-full border-2 px-2.5 py-0.5 text-[13px] font-bold tabular-nums"
                    style={{ borderColor: col.accent, color: col.accent }}
                  >
                    {list.length}
                  </span>
                </div>

                {list.length === 0 ? (
                  <p className="py-8 text-center text-[14px] text-[#F2F4EF]/75">{col.emptyText}</p>
                ) : (
                  <div className="space-y-6 pt-1">
                    {list.map((task, idx) => (
                      <TaskNoteCard
                        key={task.id}
                        task={task}
                        index={idx}
                        isWiping={wipingId === task.id}
                        isBusy={busyId === task.id}
                        onStatusChange={handleStatusChange}
                        onEdit={openEdit}
                        onDeleteRequest={(t) => setPendingDelete(t)}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <DeleteConfirmModal
        taskTitle={pendingDelete?.title || null}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </main>
  );
}
