import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function hasForbiddenMongoKey(value) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(hasForbiddenMongoKey);

  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      return true;
    }
    if (hasForbiddenMongoKey(value[key])) {
      return true;
    }
  }
  return false;
}

/** Rejects MongoDB operator injection keys ($gt, $ne, dotted paths) in input. */
export function rejectMongoOperators(req, _res, next) {
  if (
    hasForbiddenMongoKey(req.body) ||
    hasForbiddenMongoKey(req.query) ||
    hasForbiddenMongoKey(req.params)
  ) {
    return next(new ApiError(400, 'Invalid characters in request payload.'));
  }
  return next();
}

export function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (env.clientOrigins.includes(origin)) return true;
  if (!env.isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  return false;
}

/** Defense-in-depth CSRF check for cookie-authenticated state-changing requests. */
export function verifyRequestOrigin(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin)) {
    return next(new ApiError(403, 'Cross-origin request blocked.'));
  }

  // Only enforce referer check when neither Origin nor Bearer auth is present
  if (!origin && req.cookies?.[env.cookieName]) {
    const referer = req.headers.referer;
    if (referer) {
      try {
        const refOrigin = new URL(referer).origin;
        if (!isAllowedOrigin(refOrigin)) {
          return next(new ApiError(403, 'Cross-origin request blocked.'));
        }
      } catch {
        return next(new ApiError(403, 'Invalid request origin.'));
      }
    }
  }

  return next();
}
