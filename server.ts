process.env.VITE_CONFIG_NATIVE_IGNORE_WARNING ??= 'true';

import express from 'express';
import path from 'path';
import { createApiApp } from './backend/src/app';
import { getEnvConfig } from './backend/src/config/env';
import { logger } from './backend/src/config/logger';

async function startServer() {
  const cfg = getEnvConfig();
  const { app } = createApiApp();

  if (cfg.isProduction) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(cfg.port, '0.0.0.0', () => {
    logger.info(`MediSlot server running at http://localhost:${cfg.port}`);
  });
}

startServer();
