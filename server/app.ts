import express from 'express';
import { attachCurrentUser } from './auth.ts';
import { corsMiddleware, requestContext, securityHeaders } from './middlewares/security.ts';
import { createApiRouter } from './routes.ts';
import { getDb } from './store.ts';
import { errorHandler } from './utils/errors.ts';

/** Builds the Express application with security, auth, API routes, and centralized error handling. */
export function createApiApp(): express.Express {
  getDb();

  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(corsMiddleware);
  app.use(requestContext);
  app.use(express.json({ limit: '2mb' }));
  app.use(attachCurrentUser);
  app.use('/api', createApiRouter());
  app.use(errorHandler);

  return app;
}
