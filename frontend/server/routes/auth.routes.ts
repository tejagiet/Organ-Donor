import { Router } from 'express';
import {
  forgotPasswordHandler,
  listMySessionsHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  registerHandler,
  resetPasswordHandler,
  revokeSessionHandler,
  updateMyProfileHandler,
  verifyEmailHandler,
} from '../controllers/auth.controller';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware';
import { authRateLimiter } from '../middleware/rateLimit.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/schemas';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), registerHandler);
router.post('/login', authRateLimiter, validateBody(loginSchema), loginHandler);
router.post('/refresh', refreshHandler);
router.post('/logout', optionalAuthenticate, logoutHandler);
router.post('/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), forgotPasswordHandler);
router.post('/reset-password', authRateLimiter, validateBody(resetPasswordSchema), resetPasswordHandler);
router.post('/verify-email', validateBody(verifyEmailSchema), verifyEmailHandler);
router.get('/me', authenticate, meHandler);
router.patch('/profile', authenticate, updateMyProfileHandler);
router.get('/sessions', authenticate, listMySessionsHandler);
router.delete('/sessions/:id', authenticate, revokeSessionHandler);

export default router;
