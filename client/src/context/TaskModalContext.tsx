import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Task, TaskInput } from '../lib/types';
import { tasksApi } from '../lib/api';
import { TaskDrawer } from '../components/tasks/TaskDrawer';

interface TaskModalContextValue {
  openCreate: () => void;
  openEdit: (task: Task) => void;
  revision: number;
  bumpRevision: () => void;
  toast: string;
  showToast: (message: string) => void;
}

const TaskModalContext = createContext<TaskModalContextValue | null>(null);

export function TaskModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [revision, setRevision] = useState(0);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? '' : curr));
    }, 3200);
  }, []);

  const bumpRevision = useCallback(() => {
    setRevision((n) => n + 1);
  }, []);

  const openCreate = useCallback(() => {
    setEditingTask(null);
    setOpen(true);
  }, []);

  const openEdit = useCallback((task: Task) => {
    setEditingTask(task);
    setOpen(true);
  }, []);

  const handleSubmit = useCallback(
    async (payload: TaskInput, editingId?: string) => {
      if (editingId) {
        await tasksApi.update(editingId, payload);
        showToast('Task updated.');
      } else {
        await tasksApi.create(payload);
        showToast('Task added and pinned to your board.');
      }
      bumpRevision();
    },
    [bumpRevision, showToast]
  );

  return (
    <TaskModalContext.Provider
      value={{ openCreate, openEdit, revision, bumpRevision, toast, showToast }}
    >
      {children}
      <TaskDrawer
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={handleSubmit}
        editingTask={editingTask}
      />
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border-2 border-[#1E2A28] bg-[#F6D35B] px-5 py-2.5 text-[14px] font-bold text-[#1E2A28] shadow-[0_4px_0_#1E2A28]"
        >
          {toast}
        </div>
      )}
    </TaskModalContext.Provider>
  );
}

export function useTaskModal(): TaskModalContextValue {
  const ctx = useContext(TaskModalContext);
  if (!ctx) throw new Error('useTaskModal must be used inside TaskModalProvider');
  return ctx;
}
