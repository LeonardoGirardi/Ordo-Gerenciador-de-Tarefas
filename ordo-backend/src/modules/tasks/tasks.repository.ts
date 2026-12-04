import { query } from '../../db/pool';
import type { TaskRecord } from './tasks.types';
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './tasks.schema';

/**
 * Every statement here is scoped by `user_id`. That is the single invariant
 * preventing one account from reading or modifying another's tasks, so it is
 * enforced in the WHERE clause rather than trusted to callers.
 */
export const tasksRepository = {
  async findManyForUser(userId: number, filters: ListTasksQuery): Promise<TaskRecord[]> {
    const conditions: string[] = ['user_id = $1'];
    const params: unknown[] = [userId];

    if (filters.date) {
      params.push(filters.date);
      conditions.push(`due_date = $${params.length}`);
    }
    if (filters.status) {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filters.search) {
      // ILIKE with an escaped, parameterised pattern: no string interpolation.
      params.push(`%${filters.search.replace(/[%_\\]/g, '\\$&')}%`);
      conditions.push(`title ILIKE $${params.length}`);
    }

    const { rows } = await query<TaskRecord>(
      `SELECT * FROM tasks
       WHERE ${conditions.join(' AND ')}
       ORDER BY due_date ASC, created_at ASC`,
      params,
    );
    return rows;
  },

  async findByIdForUser(id: number, userId: number): Promise<TaskRecord | null> {
    const { rows } = await query<TaskRecord>(
      'SELECT * FROM tasks WHERE id = $1 AND user_id = $2 LIMIT 1',
      [id, userId],
    );
    return rows[0] ?? null;
  },

  async create(userId: number, input: CreateTaskInput): Promise<TaskRecord> {
    const { rows } = await query<TaskRecord>(
      `INSERT INTO tasks (user_id, title, description, status, due_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, input.title, input.description, input.status, input.dueDate],
    );
    return rows[0]!;
  },

  async update(id: number, userId: number, input: UpdateTaskInput): Promise<TaskRecord | null> {
    const assignments: string[] = [];
    const params: unknown[] = [];

    // Column names come from this fixed map, never from request keys.
    const columns: Record<keyof UpdateTaskInput, string> = {
      title: 'title',
      description: 'description',
      status: 'status',
      dueDate: 'due_date',
    };

    for (const [key, column] of Object.entries(columns) as [keyof UpdateTaskInput, string][]) {
      const value = input[key];
      if (value !== undefined) {
        params.push(value);
        assignments.push(`${column} = $${params.length}`);
      }
    }

    if (assignments.length === 0) {
      return this.findByIdForUser(id, userId);
    }

    params.push(id, userId);
    const { rows } = await query<TaskRecord>(
      `UPDATE tasks SET ${assignments.join(', ')}
       WHERE id = $${params.length - 1} AND user_id = $${params.length}
       RETURNING *`,
      params,
    );
    return rows[0] ?? null;
  },

  async deleteForUser(id: number, userId: number): Promise<boolean> {
    const { rowCount } = await query('DELETE FROM tasks WHERE id = $1 AND user_id = $2', [
      id,
      userId,
    ]);
    return (rowCount ?? 0) > 0;
  },
};
