import { createApp } from '../server/app.ts';
import { loadConfig } from '../server/config.ts';
import type { ServerConfig } from '../server/config.ts';

/**
 * Vercel serverless entry point.
 *
 * Vercel's Node.js runtime picks this file up as the API function and runs the
 * Express application it exports. The Express app handles all `/api/*` routes;
 * Vercel's CDN serves the static frontend from the `dist/` build output via the
 * rewrites configured in `vercel.json`.
 */
const config: ServerConfig = loadConfig();
const ctx = createApp({ config });
const { app } = ctx;

export default app;
