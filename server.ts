import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './server/app.ts';
import { getStartupDiagnostics, loadConfig } from './server/config.ts';
import { processPendingEmailRetries } from './server/retryWorker.ts';

async function startServer() {
  const config = loadConfig();
  const diagnostics = getStartupDiagnostics(config);
  for (const warning of diagnostics) {
    console.warn(`[aquagen-server] ${warning}`);
  }

  const ctx = createApp({ config });
  const { app, store, emailService } = ctx;

  if (!config.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      console.warn('[aquagen-server] dist directory not found. Run "npm run build" before starting in production.');
    }
  }

  let retryInterval: NodeJS.Timeout | null = null;
  // On Vercel serverless the process is frozen between invocations; background
  // polling intervals are not reliable there. Retry processing stays available
  // via the admin manual retry endpoint and the local retry worker script.
  const shouldRunBackgroundRetryLoop = !process.env.VERCEL && emailService.isConfigured();
  if (shouldRunBackgroundRetryLoop) {
    retryInterval = setInterval(() => {
      processPendingEmailRetries({
        store,
        emailService,
        maxAttempts: config.emailRetryMaxAttempts,
      }).catch((err) => {
        console.error('[email-retry] Background poll failed:', err instanceof Error ? err.name : 'UnknownError');
      });
    }, config.emailRetryPollMs);
    retryInterval.unref();
  }

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.info(
      `[aquagen-server] Listening on http://0.0.0.0:${config.port} (${config.nodeEnv}, emailTransport=${emailService.isConfigured() ? 'configured' : 'unconfigured'})`
    );
  });

  const shutdown = () => {
    if (retryInterval) {
      clearInterval(retryInterval);
    }
    server.close(() => {
      ctx.dispose();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

export { startServer };

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('[aquagen-server] Fatal startup failure:', err instanceof Error ? err.message : 'Unknown error');
    process.exit(1);
  });
}
