import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../shared/async-handler';
import { tasksController } from './tasks.controller';
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
} from './tasks.schema';

export const tasksRouter = Router();

// Applied to the whole router: no task route can be added later and
// accidentally ship unauthenticated, which is exactly how the original
// DELETE /api/tasks/:id ended up public.
tasksRouter.use(authenticate);

tasksRouter.get('/', validate('query', listTasksQuerySchema), asyncHandler(tasksController.list));

tasksRouter.post('/', validate('body', createTaskSchema), asyncHandler(tasksController.create));

tasksRouter.get(
  '/:id',
  validate('params', taskIdParamSchema),
  asyncHandler(tasksController.getById),
);

tasksRouter.patch(
  '/:id',
  validate('params', taskIdParamSchema),
  validate('body', updateTaskSchema),
  asyncHandler(tasksController.update),
);

tasksRouter.delete(
  '/:id',
  validate('params', taskIdParamSchema),
  asyncHandler(tasksController.remove),
);
