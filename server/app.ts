import express from 'express';
import { attachCurrentUser } from './auth.ts';
import { createApiRouter } from './routes.ts';
import { getDb } from './store.ts';

/** Builds the Express application with API middleware and routes mounted at /api. */
export function createApiApp(): express.Express {
  getDb();

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(attachCurrentUser);
  app.use('/api', createApiRouter());

  return app;
}
