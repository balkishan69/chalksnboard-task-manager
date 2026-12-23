import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import {
  getAuthCookieOptions,
  getClearCookieOptions,
  signAuthToken,
  verifyAuthToken,
} from '../utils/jwt.js';

// Precomputed valid bcrypt hash used to equalize login latency when email is unknown
const DUMMY_HASH = bcrypt.hashSync('invalid-timing-equalizer-placeholder', 12);

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    const token = signAuthToken(user._id, user.tokenVersion ?? 0);

    res.cookie(env.cookieName, token, getAuthCookieOptions());

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: {
        user: user.toJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash +tokenVersion');
    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const token = signAuthToken(user._id, user.tokenVersion ?? 0);
    res.cookie(env.cookieName, token, getAuthCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        user: user.toJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(_req, res) {
  res.clearCookie(env.cookieName, getClearCookieOptions());
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

/** Increments tokenVersion to revoke all active sessions for this user across devices. */
export async function logoutAll(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    res.clearCookie(env.cookieName, getClearCookieOptions());
    return res.status(200).json({
      success: true,
      message: 'Signed out from all devices.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
}

/** Returns current session state without emitting HTTP 401 on unauthenticated boot. */
export async function getSession(req, res) {
  try {
    const token = req.cookies?.[env.cookieName];
    if (!token) {
      return res.status(200).json({ success: true, data: { user: null } });
    }
    const payload = verifyAuthToken(token);
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user || (payload.ver ?? 0) !== (user.tokenVersion ?? 0)) {
      res.clearCookie(env.cookieName, getClearCookieOptions());
      return res.status(200).json({ success: true, data: { user: null } });
    }
    return res.status(200).json({ success: true, data: { user: user.toJSON() } });
  } catch {
    res.clearCookie(env.cookieName, getClearCookieOptions());
    return res.status(200).json({ success: true, data: { user: null } });
  }
}
