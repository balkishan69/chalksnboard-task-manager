import dotenv from 'dotenv';

dotenv.config();

const requiredInProd = ['MONGODB_URI', 'JWT_SECRET'];

if (process.env.NODE_ENV === 'production') {
  for (const key of requiredInProd) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }
}

const rawOrigins = process.env.CLIENT_URL || 'http://localhost:5173';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chalksnboard',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-chalksnboard-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: rawOrigins.split(',').map((origin) => origin.trim()).filter(Boolean),
  quoteApiUrl: process.env.QUOTE_API_URL || 'https://zenquotes.io/api/today',
  quoteFallbackApiUrl: process.env.QUOTE_FALLBACK_API_URL || 'https://dummyjson.com/quotes/random',
};
