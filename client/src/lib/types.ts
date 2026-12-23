export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
export type WorldId = 'all' | 'pending' | 'in-progress' | 'completed' | 'overdue';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface Task {
  id: string;
  user: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
}

export interface TaskInput {
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
}

export interface TaskFilters {
  q?: string;
  status?: 'All' | TaskStatus;
  priority?: 'All' | TaskPriority;
  overdue?: 'true' | 'false';
  sort?: 'dueDate' | 'createdAt' | 'updatedAt' | 'priority' | 'title';
  order?: 'asc' | 'desc';
}

export interface DashboardStats {
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completionRate: number;
  priorityBreakdown: Record<TaskPriority, number>;
  upcomingTasks: Array<Omit<Task, 'user' | 'description'>>;
  recentTasks: Array<Omit<Task, 'user' | 'description'>>;
  asOf: string;
}

export interface QuoteData {
  text: string;
  author: string;
  source: string;
  fetchedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  count?: number;
  cached?: boolean;
  data: T;
  errors?: Array<{ field: string; message: string }>;
}
