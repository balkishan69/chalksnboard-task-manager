import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

if (isProd) {
  for (const key of ['MONGODB_URI', 'JWT_SECRET']) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
}

const rawOrigins = process.env.CLIENT_URL || 'http://localhost:5173';
const rawSameSite = (process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
const cookieSameSite = ['lax', 'strict', 'none'].includes(rawSameSite) ? rawSameSite : 'lax';
const cookieSecure = isProd || cookieSameSite === 'none' || process.env.COOKIE_SECURE === 'true';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProd,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chalksnboard',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-chalksnboard-secret-change-in-production-32ch',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtIssuer: 'chalksnboard-api',
  jwtAudience: 'chalksnboard-client',
  cookieName: 'cnb_session',
  cookieSameSite,
  cookieSecure,
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
  trustProxy: process.env.TRUST_PROXY === 'true' || isProd,
  clientOrigins: rawOrigins.split(',').map((origin) => origin.trim()).filter(Boolean),
  quoteApiUrl: process.env.QUOTE_API_URL || 'https://zenquotes.io/api/today',
  quoteFallbackApiUrl: process.env.QUOTE_FALLBACK_API_URL || 'https://dummyjson.com/quotes/random',
};
