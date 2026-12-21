import { AppError } from '../utils/errors.js';

export function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  }
  return next();
}
