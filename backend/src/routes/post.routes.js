import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  listPosts,
  createPost,
  setPostLike,
  addPostComment,
} from '../controllers/post.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

/** Keep feed reads public and apply authentication and a shared rate limit to writes. */
export function createPostRouter() {
  const router = Router();
  const writeLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Please slow down.' },
  });

  router.get('/', asyncHandler(listPosts));
  router.post('/', requireAuth, writeLimiter, asyncHandler(createPost));
  router.put('/:id/like', requireAuth, writeLimiter, asyncHandler(setPostLike));
  router.post('/:id/comments', requireAuth, writeLimiter, asyncHandler(addPostComment));
  return router;
}
