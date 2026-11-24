import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import * as commentController from '../controllers/commentController.js';

const router = Router();

router.delete('/:id', auth, requireRole(['OWNER', 'MEMBER']), commentController.deleteComment);

export default router;
