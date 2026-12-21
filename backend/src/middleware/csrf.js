import crypto from 'crypto';
import { AppError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
]);

export function ensureCsrfToken(req) {
  if (!req.session) return null;
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }
  if (CSRF_EXEMPT_PATHS.has(req.path)) {
    return next();
  }
  // If user is not authenticated via session, let requireAuth handle 401
  if (!req.session || !req.session.userId) {
    return next();
  }

  const expected = req.session.csrfToken;
  const provided = req.get('x-csrf-token') || req.body?._csrf;

  if (!expected || !provided || typeof provided !== 'string') {
    return next(new AppError(403, 'Invalid or missing CSRF token', 'CSRF_INVALID'));
  }

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return next(new AppError(403, 'Invalid CSRF token', 'CSRF_INVALID'));
  }

  return next();
}
