import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  listTasksQuerySchema,
} from '../validators/taskValidators.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createTaskSchema), createTask);
router.get('/', validate(listTasksQuerySchema, 'query'), getTasks);
router.get('/:id', validate(taskIdParamSchema, 'params'), getTaskById);
router.put('/:id', validate(taskIdParamSchema, 'params'), validate(updateTaskSchema), updateTask);
router.delete('/:id', validate(taskIdParamSchema, 'params'), deleteTask);

export default router;
