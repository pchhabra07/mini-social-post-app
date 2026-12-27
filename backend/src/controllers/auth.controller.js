import { User } from '../models/user.model.js';
import { hashPassword, verifyPassword, tokenFor } from '../utils/auth.js';
import { InputError } from '../utils/inputError.js';
import { credentials } from '../validators/auth.validator.js';

/** Return the token and public identity, excluding the stored email and password hash. */
function sessionFor(user, secret) {
  return {
    token: tokenFor(user, secret),
    user: { id: String(user._id), username: user.username },
  };
}

/** Register a user with a salted password hash and start their first session. */
export async function signup(req, res) {
  const { username, email, password } = credentials(req.body, true);
  const user = await User.create({ username, email, passwordHash: await hashPassword(password) });
  res.status(201).json(sessionFor(user, req.app.locals.jwtSecret));
}

/** Authenticate an email and password without revealing which credential failed. */
export async function login(req, res) {
  const { email, password } = credentials(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new InputError('Invalid email or password.', 401);
  }
  res.json(sessionFor(user, req.app.locals.jwtSecret));
}
