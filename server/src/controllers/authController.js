import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signAuthToken } from '../utils/jwt.js';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    const token = signAuthToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: {
        token,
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

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const token = signAuthToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        user: user.toJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function logout(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully. Please clear your token on the client.',
  });
}

export async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
}
