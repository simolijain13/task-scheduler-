import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localJsonSyncPlugin(): Plugin {
  const dataDir = path.resolve(process.cwd(), 'data');
  const dataFile = path.join(dataDir, 'jobs.json');

  const sendJson = (res: ServerResponse, status: number, payload: unknown) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(payload));
  };

  return {
    name: 'fieldflow-local-sync',
    configureServer(server) {
      server.middlewares.use('/api/jobs', (req: IncomingMessage, res: ServerResponse, next) => {
        if (req.method === 'GET') {
          try {
            if (!fs.existsSync(dataFile)) {
              return sendJson(res, 200, { jobs: null });
            }
            const raw = fs.readFileSync(dataFile, 'utf-8');
            const jobs = JSON.parse(raw);
            return sendJson(res, 200, { jobs: Array.isArray(jobs) ? jobs : null });
          } catch {
            return sendJson(res, 500, { error: 'Failed to read jobs data' });
          }
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              if (!Array.isArray(parsed?.jobs)) {
                return sendJson(res, 400, { error: 'Invalid jobs payload' });
              }
              fs.mkdirSync(dataDir, { recursive: true });
              fs.writeFileSync(dataFile, JSON.stringify(parsed.jobs, null, 2), 'utf-8');
              return sendJson(res, 200, { ok: true });
            } catch {
              return sendJson(res, 500, { error: 'Failed to save jobs data' });
            }
          });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localJsonSyncPlugin()],
  server: {
    host: true,
    port: 5173,
  },
});
