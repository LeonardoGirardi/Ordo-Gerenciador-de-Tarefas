export const TASK_STATUSES = ['todo', 'in-progress', 'completed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  /** ISO calendar date, `YYYY-MM-DD`. */
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description: string;
  status?: TaskStatus;
  dueDate: string;
}

export type UpdateTaskPayload = Partial<CreateTaskPayload>;

export interface TaskFilters {
  date?: string;
  status?: TaskStatus;
  search?: string;
}

/** Mirrors the API error envelope produced by the backend error handler. */
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'A Fazer',
  'in-progress': 'Em Progresso',
  completed: 'Concluído',
};
