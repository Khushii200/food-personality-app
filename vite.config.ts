import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Serves api/submit.ts at /api/submit during `npm run dev`, exactly like
 * Vercel does in production. Server-only variables from .env are exposed to
 * the handler via process.env (never to the browser bundle).
 */
function devApi(env: Record<string, string>): Plugin {
  return {
    name: 'dev-api-submit',
    configureServer(server) {
      for (const k of ['DATA_MODE', 'POWER_AUTOMATE_URL', 'POWER_AUTOMATE_TEST_URL', 'FLOW_SHARED_SECRET', 'ALLOWED_ORIGIN']) {
        if (env[k] !== undefined) process.env[k] = env[k];
      }
      // Local default: mock mode → dev-data/test-submissions.jsonl
      process.env.DATA_MODE ??= 'mock';
      server.middlewares.use('/api/submit', async (req, res) => {
        const mod = await server.ssrLoadModule('/api/submit.ts');
        await mod.default(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), devApi(env)],
    // GitHub Pages serves the site from /<repo-name>/; set by the deploy workflow.
    base: env.VITE_BASE ?? '/',
    build: { target: 'es2020', sourcemap: false },
  };
});
