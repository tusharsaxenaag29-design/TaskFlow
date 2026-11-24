import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import * as projectController from '../controllers/projectController.js';
import * as columnController from '../controllers/columnController.js';
import * as taskController from '../controllers/taskController.js';
import * as labelController from '../controllers/labelController.js';
import * as activityController from '../controllers/activityController.js';
import * as statsController from '../controllers/statsController.js';
import { createProjectSchema, updateProjectSchema, addMemberSchema } from '../validators/project.js';
import { createColumnSchema } from '../validators/column.js';
import { createTaskSchema, bulkCreateTaskSchema, listTasksQuerySchema } from '../validators/task.js';
import { createLabelSchema, paginationQuerySchema } from '../validators/comment.js';

const router = Router();

// Project management
router.get('/', auth, projectController.listProjects);
router.post('/', auth, validate({ body: createProjectSchema }), projectController.createProject);
router.get('/:id', auth, requireRole(['OWNER', 'MEMBER']), projectController.getProject);
router.patch('/:id', auth, requireRole(['OWNER']), validate({ body: updateProjectSchema }), projectController.updateProject);
router.delete('/:id', auth, requireRole(['OWNER']), projectController.deleteProject);

// Members management (Owner-only)
router.post('/:id/members', auth, requireRole(['OWNER']), validate({ body: addMemberSchema }), projectController.addMember);
router.delete('/:id/members/:userId', auth, requireRole(['OWNER']), projectController.removeMember);

// Columns management under project
router.post('/:id/columns', auth, requireRole(['OWNER']), validate({ body: createColumnSchema }), columnController.createColumn);

// Tasks management under project
router.get('/:id/tasks', auth, requireRole(['OWNER', 'MEMBER']), validate({ query: listTasksQuerySchema }), taskController.listTasks);
router.post('/:id/tasks', auth, requireRole(['OWNER', 'MEMBER']), validate({ body: createTaskSchema }), taskController.createTask);
router.post('/:id/tasks/bulk', auth, requireRole(['OWNER', 'MEMBER']), validate({ body: bulkCreateTaskSchema }), taskController.bulkCreateTasks);

// Labels management
router.get('/:id/labels', auth, requireRole(['OWNER', 'MEMBER']), labelController.listLabels);
router.post('/:id/labels', auth, requireRole(['OWNER', 'MEMBER']), validate({ body: createLabelSchema }), labelController.createLabel);

// Dashboard stats & activity feed
router.get('/:id/stats', auth, requireRole(['OWNER', 'MEMBER']), statsController.getStats);
router.get('/:id/activity', auth, requireRole(['OWNER', 'MEMBER']), validate({ query: paginationQuerySchema }), activityController.listActivity);

export default router;
