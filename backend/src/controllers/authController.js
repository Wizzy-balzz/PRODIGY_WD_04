import {
  getPublicUserProfile,
  getUserById,
  loginUser,
  registerUser,
  searchUsers,
  updateUserProfile,
  updateUserSettings,
} from '../services/authService.js';
import { ensureCsrfToken } from '../middleware/csrf.js';
import { asyncHandler, AppError } from '../utils/errors.js';

export const getCsrf = asyncHandler(async (req, res) => {
  const csrfToken = ensureCsrfToken(req);
  res.json({ success: true, data: { csrfToken } });
});

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SESSION_ERROR', message: 'Failed to initialize session' },
      });
    }
    req.session.userId = user.id;
    const csrfToken = ensureCsrfToken(req);
    return req.session.save(() => {
      res.status(201).json({
        success: true,
        data: { user, csrfToken },
      });
    });
  });
});

export const login = asyncHandler(async (req, res) => {
  const user = await loginUser(req.body);
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'SESSION_ERROR', message: 'Failed to initialize session' },
      });
    }
    req.session.userId = user.id;
    const csrfToken = ensureCsrfToken(req);
    return req.session.save(() => {
      res.json({
        success: true,
        data: { user, csrfToken },
      });
    });
  });
});

export const logout = asyncHandler(async (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      throw new AppError(500, 'Failed to destroy session', 'LOGOUT_ERROR');
    }
    res.clearCookie('milo.sid', { path: '/' });
    res.json({ success: true, data: { loggedOut: true } });
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getUserById(req.session.userId);
  if (!user) {
    throw new AppError(401, 'Session user not found', 'UNAUTHORIZED');
  }
  const csrfToken = ensureCsrfToken(req);
  res.json({ success: true, data: { user, csrfToken } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.session.userId, req.body);
  res.json({ success: true, data: { user } });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const user = await updateUserSettings(req.session.userId, req.body);
  res.json({ success: true, data: { user } });
});

export const findUsers = asyncHandler(async (req, res) => {
  const q = req.query.q || '';
  const limit = req.query.limit || 20;
  const users = await searchUsers(q, req.session.userId, limit);
  res.json({ success: true, data: { users } });
});

export const publicProfile = asyncHandler(async (req, res) => {
  const user = await getPublicUserProfile(Number(req.params.id));
  res.json({ success: true, data: { user } });
});
