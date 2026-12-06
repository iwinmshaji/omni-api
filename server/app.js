import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import authRoutes from './routes/auth.js';
import providerRoutes from './routes/providers.js';
import keyRoutes from './routes/keys.js';
import settingsRoutes from './routes/settings.js';
import usageRoutes from './routes/usage.js';
import { v1, playground } from './routes/chat.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  // serverless-http hands Express 5 the body as a raw Buffer, which express.json skips – parse it here.
  app.use((req, _res, next) => {
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8');
      try {
        req.body = text ? JSON.parse(text) : {};
      } catch {
        const err = new Error('Request body must be valid JSON.');
        err.status = 400;
        return next(err);
      }
    }
    next();
  });

  const api = express.Router();
  api.get('/health', (_req, res) => res.json({ ok: true, service: 'omniapi', time: new Date().toISOString() }));

  // The public gateway may be called from any origin; dashboard routes are same-origin only.
  api.use('/v1', cors());
  api.use(async (_req, _res, next) => {
    await connectDB();
    next();
  });

  api.use('/auth', authRoutes);
  api.use('/providers', providerRoutes);
  api.use('/keys', keyRoutes);
  api.use('/settings', settingsRoutes);
  api.use('/usage', usageRoutes);
  api.use('/playground', playground);
  api.use('/v1', v1);

  // Netlify may pass either the original path or the function path.
  app.use(['/api', '/.netlify/functions/api'], api);

  app.use((req, res) => res.status(404).json({ error: { message: `Not found: ${req.method} ${req.path}`, code: 'not_found' } }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (!err.status) console.error(err); // expected errors (4xx, provider failures) are not logged
    res.status(status).json({
      error: {
        message: status === 500 && !err.status ? 'Internal server error' : err.message,
        code: err.code || (status === 400 ? 'bad_request' : 'server_error'),
        ...(err.details || {}),
      },
    });
  });

  return app;
}