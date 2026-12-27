import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';

const derive = promisify(scrypt);

/** Derive a password hash with a fresh salt and store both in salt:hash format. */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64);
  return salt + ':' + key.toString('hex');
}

/** Recompute the password hash with the saved salt and compare equal-length keys. */
export async function verifyPassword(password, saved) {
  const [salt, hex] = saved.split(':');
  const candidate = await derive(password, salt, 64);
  const expected = Buffer.from(hex, 'hex');
  return expected.length === candidate.length && timingSafeEqual(expected, candidate);
}

/** Sign the user ID and public username for a 24-hour session. */
export function tokenFor(user, secret) {
  return jwt.sign({ sub: String(user._id), username: user.username }, secret, {
    algorithm: 'HS256',
    expiresIn: '24h',
  });
}
