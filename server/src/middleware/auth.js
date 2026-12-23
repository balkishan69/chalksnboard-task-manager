import { ApiError } from '../utils/ApiError.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[env.cookieName];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken.trim();
  }

  // Optional fallback for API clients (e.g., curl/automated tools)
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    return bearer || null;
  }

  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new ApiError(401, 'Authentication required. Please sign in.');
    }

    const payload = verifyAuthToken(token);
    if (!payload?.sub) {
      throw new ApiError(401, 'Invalid authentication token.');
    }

    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) {
      throw new ApiError(401, 'Account associated with this session no longer exists.');
    }

    const expectedVersion = user.tokenVersion ?? 0;
    const tokenVersion = payload.ver ?? 0;
    if (tokenVersion !== expectedVersion) {
      throw new ApiError(401, 'This session has been signed out. Please log in again.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }
    if (error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Your session has expired. Please sign in again.'));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid authentication token.'));
    }
    return next(error);
  }
}
