import express from 'express';
import cors from 'cors';
import { createAuthRouter } from './routes/auth.routes.js';
import { createPostRouter } from './routes/post.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { routeNotFound, handleError } from './middleware/error.middleware.js';

/** Build the Express API without opening a database connection or a listening socket. */
export function createApp({ jwtSecret, clientOrigin = 'http://localhost:5173' }) {
  const app = express();
  app.disable('x-powered-by');
  app.locals.jwtSecret = jwtSecret;

  app.use(
    cors({
      origin: clientOrigin,
      methods: ['GET', 'POST', 'PUT'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '1.5mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', createAuthRouter());
  app.use('/api/posts', createPostRouter());

  app.use(routeNotFound);
  app.use(handleError);
  return app;
}
