import type { Request, Response } from 'express';
import { requireUser } from '../../middleware/authenticate';
import { tasksService } from './tasks.service';
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './tasks.schema';

/**
 * `validate('params', taskIdParamSchema)` has already coerced this to a
 * positive integer; Express still types params as strings.
 */
function taskId(req: Request): number {
  return Number(req.params.id);
}

export const tasksController = {
  list: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    // `validate('query', listTasksQuerySchema)` replaced req.query with the
    // parsed, stripped object.
    const filters: ListTasksQuery = req.query;
    res.status(200).json({ tasks: await tasksService.list(id, filters) });
  },

  getById: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    res.status(200).json({ task: await tasksService.getById(id, taskId(req)) });
  },

  create: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    const task = await tasksService.create(id, req.body as CreateTaskInput);
    res.status(201).json({ task });
  },

  update: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    const task = await tasksService.update(id, taskId(req), req.body as UpdateTaskInput);
    res.status(200).json({ task });
  },

  remove: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    await tasksService.remove(id, taskId(req));
    res.status(204).send();
  },
};
