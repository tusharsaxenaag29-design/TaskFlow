import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import * as columnController from '../controllers/columnController.js';
import { updateColumnSchema } from '../validators/column.js';

const router = Router();

router.patch('/:id', auth, requireRole(['OWNER']), validate({ body: updateColumnSchema }), columnController.updateColumn);
router.delete('/:id', auth, requireRole(['OWNER']), columnController.deleteColumn);

export default router;
