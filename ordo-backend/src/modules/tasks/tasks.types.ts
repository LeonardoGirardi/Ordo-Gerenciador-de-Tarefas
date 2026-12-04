export const TASK_STATUSES = ['todo', 'in-progress', 'completed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface TaskRecord {
  id: number;
  user_id: number;
  title: string;
  description: string;
  status: TaskStatus;
  due_date: Date;
  created_at: Date;
  updated_at: Date;
}

export interface TaskDto {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * `due_date` is a DATE column, so `node-pg` hands back a Date at local
 * midnight. Formatting from the local parts avoids the classic off-by-one-day
 * bug that `toISOString()` causes west of UTC.
 */
function toDateString(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toTaskDto(task: TaskRecord): TaskDto {
  return {
    id: Number(task.id),
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: toDateString(task.due_date),
    createdAt: task.created_at.toISOString(),
    updatedAt: task.updated_at.toISOString(),
  };
}
