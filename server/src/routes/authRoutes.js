import { Router } from 'express';
import {
  register,
  login,
  logout,
  logoutAll,
  getCurrentUser,
  getSession,
} from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { registerSchema, loginSchema } from '../validators/authValidators.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/logout', logout);
router.post('/logout-all', requireAuth, logoutAll);
router.get('/session', getSession);
router.get('/me', requireAuth, getCurrentUser);

export default router;
