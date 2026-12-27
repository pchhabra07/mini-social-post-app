import mongoose from 'mongoose';
import { InputError } from '../utils/inputError.js';

/** Return a consistent JSON error when no route matches the request. */
export function routeNotFound(req, res) {
  res.status(404).json({ error: 'Route not found.' });
}

/** Translate known failures into public API errors and keep unexpected details server-side. */
export function handleError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.code === 11000) return res.status(409).json({ error: 'Email already registered.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  if (err instanceof InputError) return res.status(err.status).json({ error: err.message });
  if (err instanceof mongoose.Error.ValidationError)
    return res.status(400).json({ error: 'Invalid input.' });
  console.error(err.name, err.message);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
