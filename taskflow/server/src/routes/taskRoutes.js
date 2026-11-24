import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import * as taskController from '../controllers/taskController.js';
import * as commentController from '../controllers/commentController.js';
import { updateTaskSchema, moveTaskSchema } from '../validators/task.js';
import { createCommentSchema } from '../validators/comment.js';

const router = Router();

router.get('/:id', auth, requireRole(['OWNER', 'MEMBER']), taskController.getTask);
router.patch('/:id', auth, requireRole(['OWNER', 'MEMBER']), validate({ body: updateTaskSchema }), taskController.updateTask);
router.patch('/:id/move', auth, requireRole(['OWNER', 'MEMBER']), validate({ body: moveTaskSchema }), taskController.moveTask);
router.delete('/:id', auth, requireRole(['OWNER', 'MEMBER']), taskController.deleteTask);

// Comments on a task
router.post('/:id/comments', auth, requireRole(['OWNER', 'MEMBER']), validate({ body: createCommentSchema }), commentController.createComment);

export default router;
