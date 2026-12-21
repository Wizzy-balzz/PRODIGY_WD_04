import { Router } from 'express';
import {
  findUsers,
  getCsrf,
  login,
  logout,
  me,
  publicProfile,
  register,
  updateProfile,
  updateSettings,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';
import { updateProfileSchema, updateSettingsSchema } from '../validators/userValidators.js';

const router = Router();

router.get('/auth/csrf', getCsrf);
router.post('/auth/register', authRateLimiter, validateBody(registerSchema), register);
router.post('/auth/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/auth/logout', requireAuth, logout);
router.get('/auth/me', requireAuth, me);

router.patch('/users/profile', requireAuth, validateBody(updateProfileSchema), updateProfile);
router.patch('/users/settings', requireAuth, validateBody(updateSettingsSchema), updateSettings);
router.get('/users/search', requireAuth, findUsers);
router.get('/users/:id', requireAuth, publicProfile);

export default router;
