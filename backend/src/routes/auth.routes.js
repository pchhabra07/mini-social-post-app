import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { signup, login } from '../controllers/auth.controller.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

/** Share one IP-based rate limit across registration and login for this app instance. */
export function createAuthRouter() {
  const router = Router();
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Try again later.' },
  });

  router.post('/signup', authLimiter, asyncHandler(signup));
  router.post('/login', authLimiter, asyncHandler(login));
  return router;
}
