import axios from 'axios';
import type {
  ApiResponse,
  DashboardStats,
  QuoteData,
  Task,
  TaskFilters,
  TaskInput,
  User,
} from './types';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 12000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = String(error.config?.url || '');
    if (
      status === 401 &&
      !reqUrl.includes('/auth/login') &&
      !reqUrl.includes('/auth/register') &&
      !reqUrl.includes('/auth/me')
    ) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Array<{ message: string }> } | undefined;
    if (data?.message) return data.message;
    if (data?.errors?.[0]?.message) return data.errors[0].message;
    if (error.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
    if (!error.response) return 'Cannot reach the server. Confirm the backend API is running.';
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const authApi = {
  register: async (payload: { name: string; email: string; password: string }) => {
    const { data } = await apiClient.post<ApiResponse<{ user: User }>>('/auth/register', payload);
    return data.data.user;
  },
  login: async (payload: { email: string; password: string }) => {
    const { data } = await apiClient.post<ApiResponse<{ user: User }>>('/auth/login', payload);
    return data.data.user;
  },
  logout: async () => {
    await apiClient.post('/auth/logout');
  },
  logoutAll: async () => {
    await apiClient.post('/auth/logout-all');
  },
  me: async () => {
    const { data } = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
    return data.data.user;
  },
  session: async () => {
    const { data } = await apiClient.get<ApiResponse<{ user: User | null }>>('/auth/session');
    return data.data.user;
  },
};

export const tasksApi = {
  list: async (filters: TaskFilters = {}) => {
    const params: Record<string, string> = {};
    if (filters.q?.trim()) params.q = filters.q.trim();
    if (filters.status && filters.status !== 'All') params.status = filters.status;
    if (filters.priority && filters.priority !== 'All') params.priority = filters.priority;
    if (filters.overdue) params.overdue = filters.overdue;
    if (filters.sort) params.sort = filters.sort;
    if (filters.order) params.order = filters.order;
    const { data } = await apiClient.get<ApiResponse<Task[]>>('/tasks', { params });
    return data.data;
  },
  getById: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<Task>>(`/tasks/${id}`);
    return data.data;
  },
  create: async (input: TaskInput) => {
    const { data } = await apiClient.post<ApiResponse<Task>>('/tasks', input);
    return data.data;
  },
  update: async (id: string, input: Partial<TaskInput>) => {
    const { data } = await apiClient.put<ApiResponse<Task>>(`/tasks/${id}`, input);
    return data.data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete<ApiResponse<{ id: string }>>(`/tasks/${id}`);
    return data.data;
  },
};

export const dashboardApi = {
  stats: async () => {
    const { data } = await apiClient.get<ApiResponse<DashboardStats>>('/dashboard');
    return data.data;
  },
};

export const quoteApi = {
  get: async (refresh = false) => {
    const { data } = await apiClient.get<ApiResponse<QuoteData>>('/quote', {
      params: refresh ? { refresh: 'true' } : undefined,
    });
    return data.data;
  },
};
