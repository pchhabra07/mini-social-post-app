import { InputError } from '../utils/inputError.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normalize login credentials and require a public username only during signup. */
export function credentials(body = {}, signup = false) {
  if (!body || typeof body !== 'object') throw new InputError('Invalid request.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  if (!emailPattern.test(email) || email.length > 254) throw new InputError('Enter a valid email.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new InputError('Password must contain 8–128 characters.');
  }
  if (!signup) return { email, password };

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  if (!/^[\p{L}\p{N}_][\p{L}\p{N}_ .-]{1,29}$/u.test(username)) {
    throw new InputError('Username must have 2–30 letters, numbers or simple punctuation.');
  }
  return { email, password, username };
}
