import { ApiError } from '../utils/ApiError.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { User } from '../models/User.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication required. Please sign in.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is missing.');
    }

    const payload = verifyAuthToken(token);
    if (!payload?.sub) {
      throw new ApiError(401, 'Invalid authentication token.');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'Account associated with this token no longer exists.');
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
