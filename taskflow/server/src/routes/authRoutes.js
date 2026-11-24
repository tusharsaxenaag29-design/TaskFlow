import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { auth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import { signupSchema, loginSchema, updateMeSchema } from '../validators/auth.js';

const router = Router();

router.post('/signup', validate({ body: signupSchema }), authController.signup);
router.post('/login', loginLimiter, validate({ body: loginSchema }), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', auth, authController.getMe);
router.patch('/me', auth, validate({ body: updateMeSchema }), authController.updateMe);

export default router;
