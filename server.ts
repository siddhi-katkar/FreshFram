import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { attachCurrentUser } from './server/auth.ts';
import { createApiRouter } from './server/routes.ts';
import { getDb } from './server/store.ts';

const PORT = 3000;

async function startServer() {
  getDb(); // Initialize or load persistent store

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(attachCurrentUser);

  app.use('/api', createApiRouter());

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FreshFram server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FreshFram server:', err);
  process.exit(1);
});
