import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTaskModal } from '../context/TaskModalContext';
import { dashboardApi, extractErrorMessage } from '../lib/api';
import type { DashboardStats } from '../lib/types';
import { QuoteBand } from '../components/tasks/QuoteBand';
import {
  AlarmBellIcon,
  BoardStackIcon,
  ClockIcon,
  PencilIcon,
  PlusIcon,
  TickIcon,
} from '../components/icons/HandDrawnIcons';

interface ChalkStatProps {
  label: string;
  value: number | string;
  to: string;
  color: string;
  icon: ReactNode;
  sublabel: string;
}

function ChalkStat({ label, value, to, color, icon, sublabel }: ChalkStatProps) {
  return (
    <Link
      to={to}
      className="group relative flex flex-col justify-between rounded-xl px-4 py-5 text-left transition-transform duration-150 hover:-translate-y-0.5"
    >
      {/* Hand-drawn dashed chalk frame SVG */}
      <svg
        viewBox="0 0 220 140"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M12 10 C70 6, 150 11, 208 10 C214 50, 212 95, 208 130 C145 134, 72 128, 12 130 C7 88, 9 48, 12 10 Z"
          fill="rgba(242,244,239,0.035)"
          stroke={color}
          strokeWidth="2.4"
          strokeDasharray="9 5 14 4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative z-10 flex items-center gap-2" style={{ color }}>
        {icon}
        <span className="text-[14px] font-bold">{label}</span>
      </div>

      <p
        className="relative z-10 mt-3 text-[44px] font-bold leading-none tabular-nums"
        style={{ color: '#F2F4EF' }}
      >
        {value}
      </p>

      <p className="relative z-10 mt-2 text-[12px] text-[#F2F4EF]/80 underline-offset-4 group-hover:underline">
        {sublabel}
      </p>
    </Link>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { openCreate, revision } = useTaskModal();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardApi.stats();
      setStats(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your dashboard stats.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, revision]);

  const total = stats?.totalTasks ?? 0;
  const completed = stats?.completedTasks ?? 0;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <main id="main-content" className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* Greeting */}
      <section className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-[clamp(2.6rem,6vw,4rem)] leading-tight text-[#F6D35B]">
            Hello, {firstName}!
          </h1>
          <p className="mt-1 text-[16px] text-[#F2F4EF]/90">
            Here&apos;s what is pinned to your board right now. Click any stat to filter your tasks.
          </p>
        </div>

        <Link
          to="/tasks"
          className="inline-flex shrink-0 items-center gap-2 rounded-md border-2 border-[#F2F4EF]/45 px-4 py-2 text-[14px] font-bold text-[#F2F4EF] transition-colors hover:border-[#F6D35B] hover:text-[#F6D35B]"
        >
          <BoardStackIcon className="h-4 w-4" />
          <span>View My Tasks</span>
        </Link>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#F08A8A] bg-[#F08A8A]/15 px-4 py-3 text-[15px] font-bold text-[#F08A8A]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadStats}
            className="rounded border-2 border-[#F08A8A] px-3 py-1 text-[13px] font-bold text-[#F2F4EF] hover:bg-[#F08A8A] hover:text-[#1E2A28]"
          >
            Try again
          </button>
        </div>
      )}

      {/* Five chalk-drawn clickable stats */}
      <section aria-label="Task statistics">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          <ChalkStat
            label="Total"
            value={loading ? '…' : (stats?.totalTasks ?? 0)}
            to="/tasks"
            color="#F2F4EF"
            icon={<BoardStackIcon className="h-4 w-4" />}
            sublabel="Open all tasks →"
          />
          <ChalkStat
            label="Pending"
            value={loading ? '…' : (stats?.pendingTasks ?? 0)}
            to="/tasks?status=Pending"
            color="#F6D35B"
            icon={<ClockIcon className="h-4 w-4" />}
            sublabel="View pending →"
          />
          <ChalkStat
            label="In Progress"
            value={loading ? '…' : (stats?.inProgressTasks ?? 0)}
            to="/tasks?status=In%20Progress"
            color="#8CC7E8"
            icon={<PencilIcon className="h-4 w-4" />}
            sublabel="View active →"
          />
          <ChalkStat
            label="Completed"
            value={loading ? '…' : (stats?.completedTasks ?? 0)}
            to="/tasks?status=Completed"
            color="#F2F4EF"
            icon={<TickIcon className="h-4 w-4" />}
            sublabel="View finished →"
          />
          <ChalkStat
            label="Overdue"
            value={loading ? '…' : (stats?.overdueTasks ?? 0)}
            to="/tasks?overdue=true"
            color="#F08A8A"
            icon={<AlarmBellIcon className="h-4 w-4" />}
            sublabel="Check overdue →"
          />
        </div>
      </section>

      {/* Progress bar drawn as a chalk line */}
      <section
        aria-label="Completion progress"
        className="chalk-surface rounded-xl px-5 py-5 sm:px-7"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-[30px] leading-none text-[#F2F4EF]">
            Board progress
          </h2>
          <p className="text-[15px] font-bold text-[#F6D35B] tabular-nums">
            {loading ? 'Loading…' : `${completed} of ${total} completed (${percent}%)`}
          </p>
        </div>

        <div className="mt-4" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${completed} of ${total} tasks completed`}>
          <svg viewBox="0 0 600 28" className="h-7 w-full overflow-visible" preserveAspectRatio="none">
            {/* Background faint chalk line */}
            <path
              d="M6 15 C140 12, 310 18, 450 14 C510 12, 560 15, 594 14"
              fill="none"
              stroke="rgba(242,244,239,0.22)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            {/* Progress chalk stroke */}
            {total > 0 && percent > 0 && (
              <motion.path
                d="M6 15 C140 12, 310 18, 450 14 C510 12, 560 15, 594 14"
                fill="none"
                stroke="#F6D35B"
                strokeWidth="10"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: percent / 100 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </svg>
        </div>

        {!loading && total === 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#F2F4EF]/20 pt-4">
            <p className="text-[15px] text-[#F2F4EF]">
              No tasks yet. Add your first one.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-4 py-2 text-[14px] font-bold text-[#1E2A28]"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Add task</span>
            </button>
          </div>
        )}
      </section>

      {/* Quote of the Day written in chalk */}
      <QuoteBand />
    </main>
  );
}
