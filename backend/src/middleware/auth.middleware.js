import jwt from 'jsonwebtoken';
import { InputError } from '../utils/inputError.js';

/** Verify the bearer token and attach only its signed identity to the request. */
export function requireAuth(req, res, next) {
  const bearer = req.get('authorization')?.match(/^Bearer (\S+)$/);
  if (!bearer) return next(new InputError('Please sign in first.', 401));

  try {
    const claims = jwt.verify(bearer[1], req.app.locals.jwtSecret, { algorithms: ['HS256'] });
    if (!/^[a-f0-9]{24}$/i.test(claims.sub) || typeof claims.username !== 'string') {
      throw new Error('Invalid token');
    }
    req.user = { userId: claims.sub, username: claims.username };
  } catch {
    return next(new InputError('Session expired. Please sign in again.', 401));
  }
  next();
}
