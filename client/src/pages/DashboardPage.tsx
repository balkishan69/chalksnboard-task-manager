import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { dashboardApi, extractErrorMessage, tasksApi } from '../lib/api';
import type {
  DashboardStats,
  Task,
  TaskInput,
  TaskPriority,
  TaskStatus,
  WorldId,
} from '../lib/types';
import { WORLD_BY_ID } from '../three/worldConfig';
import { WorldMastheadCanvas } from '../components/worlds/WorldMasthead';
import { QuoteBand } from '../components/tasks/QuoteBand';
import { TaskLedgerRow } from '../components/tasks/TaskLedgerRow';
import { TaskDrawer } from '../components/tasks/TaskDrawer';
import { DeleteConfirmModal } from '../components/tasks/DeleteConfirmModal';
import { useAuth } from '../context/AuthContext';

type FilterTab = 'All' | TaskStatus | 'Overdue';

const FILTER_TABS: Array<{ id: FilterTab; label: string; worldId: WorldId }> = [
  { id: 'All', label: 'All Tasks', worldId: 'all' },
  { id: 'Pending', label: 'Pending', worldId: 'pending' },
  { id: 'In Progress', label: 'In Progress', worldId: 'in-progress' },
  { id: 'Completed', label: 'Completed', worldId: 'completed' },
  { id: 'Overdue', label: 'Overdue', worldId: 'overdue' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = useMemo<FilterTab>(() => {
    if (searchParams.get('overdue') === 'true') return 'Overdue';
    const st = searchParams.get('status');
    if (st === 'Pending' || st === 'In Progress' || st === 'Completed') return st;
    return 'All';
  }, [searchParams]);

  const [activeTab, setActiveTab] = useState<FilterTab>(initialTab);
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortBy, setSortBy] = useState<'dueDate' | 'createdAt' | 'priority' | 'title'>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Sync URL ?draft=... from hero stamp flow
  useEffect(() => {
    const incomingDraft = searchParams.get('draft');
    if (incomingDraft) {
      setDraftTitle(incomingDraft);
      setEditingTask(null);
      setDrawerOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('draft');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Debounce live search
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const refreshStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await dashboardApi.stats();
      setStats(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const refreshTasks = useCallback(async () => {
    setLoadingTasks(true);
    setError('');
    try {
      const data = await tasksApi.list({
        q: debouncedQuery || undefined,
        status: activeTab === 'Overdue' || activeTab === 'All' ? undefined : activeTab,
        overdue: activeTab === 'Overdue' ? 'true' : undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
        sort: sortBy,
        order: sortOrder,
      });
      setTasks(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoadingTasks(false);
    }
  }, [activeTab, priorityFilter, debouncedQuery, sortBy, sortOrder]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    refreshTasks();
  }, [refreshTasks]);

  const selectTab = (tab: FilterTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.delete('status');
    next.delete('overdue');
    if (tab === 'Overdue') next.set('overdue', 'true');
    else if (tab !== 'All') next.set('status', tab);
    setSearchParams(next, { replace: true });
  };

  const handleSaveTask = async (payload: TaskInput, editingId?: string) => {
    if (editingId) {
      await tasksApi.update(editingId, payload);
      flashToast('Task updated.');
    } else {
      await tasksApi.create(payload);
      flashToast('Task saved to MongoDB.');
    }
    await Promise.all([refreshTasks(), refreshStats()]);
  };

  const handleToggleComplete = async (task: Task) => {
    setBusyId(task.id);
    try {
      const nextStatus: TaskStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
      await tasksApi.update(task.id, { status: nextStatus });
      flashToast(nextStatus === 'Completed' ? 'Marked completed.' : 'Reopened task.');
      await Promise.all([refreshTasks(), refreshStats()]);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await tasksApi.remove(pendingDelete.id);
      setPendingDelete(null);
      flashToast('Task permanently deleted.');
      await Promise.all([refreshTasks(), refreshStats()]);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const activeWorldId = FILTER_TABS.find((t) => t.id === activeTab)?.worldId || 'all';
  const world = WORLD_BY_ID[activeWorldId];

  const totalForBar = stats && stats.totalTasks > 0 ? stats.totalTasks : 1;

  return (
    <main id="main-content" className="min-h-screen bg-white">
      {/* Themed Ink Masthead with live 3D sculpture */}
      <section
        style={{ backgroundColor: world.inkHex, color: world.textHex }}
        className="relative overflow-hidden transition-colors duration-500"
      >
        <div
          aria-hidden="true"
          className="font-display-tight pointer-events-none absolute right-6 -bottom-4 select-none text-[clamp(4rem,16vw,13rem)] font-extrabold uppercase opacity-65"
          style={{ color: world.watermarkHex }}
        >
          {world.giantWord}
        </div>

        <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-6 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:py-12">
          <div className="lg:col-span-8">
            <p
              className="font-mono text-[11px] uppercase tracking-[0.18em]"
              style={{ color: world.accentHex }}
            >
              {user ? `${user.name}'s Ledger` : 'Task Ledger'} · {world.index} {world.label}
            </p>
            <h1 className="font-display-tight mt-2 text-[clamp(2.8rem,6.5vw,5rem)] font-extrabold uppercase">
              {world.label === 'All Tasks' ? 'Daily Command Slate.' : world.tagline}
            </h1>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setDraftTitle('');
                  setDrawerOpen(true);
                }}
                className="inline-flex items-center gap-2 border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: world.textHex,
                  color: world.inkHex,
                  borderColor: world.textHex,
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Task
              </button>
              {toast && (
                <span
                  role="status"
                  className="border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em]"
                  style={{ borderColor: world.accentHex, color: world.textHex }}
                >
                  {toast}
                </span>
              )}
            </div>
          </div>

          <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
            <WorldMastheadCanvas worldId={world.id} className="h-44 w-56" />
          </div>
        </div>
      </section>

      {/* Third-Party Quote of the Day API Band */}
      <QuoteBand />

      {/* Dynamic MongoDB Dashboard Statistics Ledger (hairline row — NOT boxy card grid) */}
      <section aria-label="Dashboard statistics" className="border-b border-[#111110] bg-white">
        <div className="mx-auto max-w-[1440px]">
          <dl className="grid grid-cols-2 divide-y divide-[#D9D6CE] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
            {[
              { label: 'Total Tasks', value: stats?.totalTasks, tab: 'All' as FilterTab, tone: '#1D2220' },
              { label: 'Pending', value: stats?.pendingTasks, tab: 'Pending' as FilterTab, tone: '#8A3E12' },
              { label: 'In Progress', value: stats?.inProgressTasks, tab: 'In Progress' as FilterTab, tone: '#A97006' },
              { label: 'Completed', value: stats?.completedTasks, tab: 'Completed' as FilterTab, tone: '#0B4F3B' },
              { label: 'Overdue', value: stats?.overdueTasks, tab: 'Overdue' as FilterTab, tone: '#9A2818' },
              {
                label: 'Completion',
                value: stats ? `${stats.completionRate}%` : null,
                tab: 'Completed' as FilterTab,
                tone: '#1D2220',
              },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={() => selectTab(stat.tab)}
                className="flex flex-col items-start px-5 py-6 text-left transition-colors hover:bg-[#F8F7F3] sm:px-6"
              >
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#57554F]">
                  {stat.label}
                </dt>
                <dd
                  style={{ color: stat.tone }}
                  className="font-display-tight mt-2 text-[48px] font-extrabold tabular-nums leading-none"
                >
                  {loadingStats ? '—' : (stat.value ?? 0)}
                </dd>
              </button>
            ))}
          </dl>

          {/* Thin priority breakdown bar computed live from MongoDB */}
          {stats && stats.totalTasks > 0 && (
            <div className="flex flex-col gap-3 border-t border-[#D9D6CE] bg-[#F8F7F3] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex h-2 w-full max-w-md overflow-hidden bg-[#D9D6CE]" aria-hidden="true">
                <div
                  style={{ width: `${(stats.priorityBreakdown.High / totalForBar) * 100}%` }}
                  className="bg-[#9A2818]"
                />
                <div
                  style={{ width: `${(stats.priorityBreakdown.Medium / totalForBar) * 100}%` }}
                  className="bg-[#E09A14]"
                />
                <div
                  style={{ width: `${(stats.priorityBreakdown.Low / totalForBar) * 100}%` }}
                  className="bg-[#0B4F3B]"
                />
              </div>
              <div className="flex flex-wrap gap-5 font-mono-tab text-[11px] uppercase tracking-[0.1em] text-[#57554F]">
                <span>High: {stats.priorityBreakdown.High}</span>
                <span>Medium: {stats.priorityBreakdown.Medium}</span>
                <span>Low: {stats.priorityBreakdown.Low}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section aria-label="Task filters" className="border-b border-[#D9D6CE] bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by status">
            {FILTER_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => selectTab(tab.id)}
                  className={`border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                    selected
                      ? 'border-[#111110] bg-[#111110] text-[#FAFAF7]'
                      : 'border-[#D9D6CE] text-[#111110] hover:border-[#111110]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57554F]"
                aria-hidden="true"
              />
              <label htmlFor="task-search" className="sr-only">
                Search tasks
              </label>
              <input
                id="task-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title or description…"
                className="min-h-[44px] w-full border border-[#111110] bg-[#F8F7F3] pr-4 pl-10 text-[15px] text-[#111110] focus:bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="filter-priority" className="sr-only">Filter by priority</label>
              <select
                id="filter-priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'All' | TaskPriority)}
                className="min-h-[44px] w-full border border-[#D9D6CE] bg-[#F8F7F3] px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#111110]"
              >
                <option value="All">Priority: All</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="sort-field" className="sr-only">Sort field</label>
              <select
                id="sort-field"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="min-h-[44px] w-full border border-[#D9D6CE] bg-[#F8F7F3] px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#111110]"
              >
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
                <option value="createdAt">Sort: Created</option>
                <option value="title">Sort: Title</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="sort-order" className="sr-only">Sort direction</label>
              <select
                id="sort-order"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                className="min-h-[44px] w-full border border-[#D9D6CE] bg-[#F8F7F3] px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#111110]"
              >
                <option value="asc">Order: Asc</option>
                <option value="desc">Order: Desc</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Task Ledger List */}
      <section aria-label="Task list" className="mx-auto max-w-[1440px] pb-20">
        {error && (
          <div
            role="alert"
            className="mx-4 mt-6 border border-[#9A2818] bg-[#9A2818]/8 px-5 py-4 text-sm text-[#9A2818] sm:mx-6"
          >
            {error}
          </div>
        )}

        {/* Ledger Column Headers (Desktop) */}
        <div className="hidden border-b border-[#111110] bg-[#F8F7F3] px-6 py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#57554F] lg:grid lg:grid-cols-12">
          <span className="lg:col-span-5">Task Folio</span>
          <span className="lg:col-span-2">Priority</span>
          <span className="lg:col-span-2">Status</span>
          <span className="lg:col-span-1">Due</span>
          <span className="text-right lg:col-span-2">Actions</span>
        </div>

        {loadingTasks ? (
          <div className="space-y-0 divide-y divide-[#D9D6CE]" aria-busy="true">
            {[1, 2, 3].map((row) => (
              <div key={row} className="px-6 py-6">
                <div className="h-6 w-2/5 animate-pulse bg-[#E7E4DC]" />
                <div className="mt-2 h-4 w-3/5 animate-pulse bg-[#F0EDE6]" />
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <p className="font-display text-[42px] font-bold uppercase text-[#111110]">
              No matching folios.
            </p>
            <p className="mx-auto mt-2 max-w-md text-[16px] text-[#57554F]">
              {activeTab === 'All' && !debouncedQuery && priorityFilter === 'All'
                ? 'Your MongoDB ledger is empty. Draft your first task to populate live stats.'
                : 'Adjust your search or status filter, or create a new task.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setDraftTitle('');
                setDrawerOpen(true);
              }}
              className="mt-6 inline-flex items-center gap-2 border border-[#111110] bg-[#1D2220] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7] hover:bg-[#0B4F3B]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Draft Your First Task
            </button>
          </div>
        ) : (
          <div>
            {tasks.map((task, idx) => (
              <TaskLedgerRow
                key={task.id}
                task={task}
                index={idx}
                busyId={busyId}
                onToggleComplete={handleToggleComplete}
                onEdit={(t) => {
                  setEditingTask(t);
                  setDraftTitle('');
                  setDrawerOpen(true);
                }}
                onDelete={(t) => setPendingDelete(t)}
              />
            ))}
          </div>
        )}
      </section>

      <TaskDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSaveTask}
        editingTask={editingTask}
        initialTitle={draftTitle}
      />

      <DeleteConfirmModal
        taskTitle={pendingDelete?.title || null}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </main>
  );
}
