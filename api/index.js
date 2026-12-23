import { createApp } from '../server/src/app.js';
import { connectDatabase } from '../server/src/config/db.js';
import { env } from '../server/src/config/env.js';

const app = createApp();

export default async function handler(req, res) {
  const urlPath = (req.url || '').split('?')[0];
  if (urlPath !== '/api/health' && urlPath !== '/api/quote') {
    try {
      await connectDatabase(env.mongoUri);
    } catch (err) {
      console.error('[vercel-api] Database connection failed:', err?.message);
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please try again shortly.',
      });
    }
  }
  return app(req, res);
}
