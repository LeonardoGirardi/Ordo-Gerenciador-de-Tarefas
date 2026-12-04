import { AppError } from '../../shared/app-error';
import { tasksRepository } from './tasks.repository';
import { toTaskDto, type TaskDto } from './tasks.types';
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './tasks.schema';

export const tasksService = {
  async list(userId: number, filters: ListTasksQuery): Promise<TaskDto[]> {
    const tasks = await tasksRepository.findManyForUser(userId, filters);
    return tasks.map(toTaskDto);
  },

  async getById(userId: number, id: number): Promise<TaskDto> {
    const task = await tasksRepository.findByIdForUser(id, userId);
    if (!task) {
      // 404 rather than 403: confirming that somebody else's task exists is
      // itself an information leak.
      throw AppError.notFound('Task not found');
    }
    return toTaskDto(task);
  },

  async create(userId: number, input: CreateTaskInput): Promise<TaskDto> {
    return toTaskDto(await tasksRepository.create(userId, input));
  },

  async update(userId: number, id: number, input: UpdateTaskInput): Promise<TaskDto> {
    const task = await tasksRepository.update(id, userId, input);
    if (!task) {
      throw AppError.notFound('Task not found');
    }
    return toTaskDto(task);
  },

  async remove(userId: number, id: number): Promise<void> {
    const deleted = await tasksRepository.deleteForUser(id, userId);
    if (!deleted) {
      throw AppError.notFound('Task not found');
    }
  },
};
