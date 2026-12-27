import { isDatabaseConnected } from '../config/database.js';

/** Return HTTP 503 while MongoDB is unavailable so readiness checks can retry. */
export function getHealth(req, res) {
  const ready = isDatabaseConnected();
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'database unavailable' });
}
