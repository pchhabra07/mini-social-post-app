import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, tokenFor } from '../src/utils/auth.js';
import { requireAuth } from '../src/middleware/auth.middleware.js';

test('password hashing uses a different salt and verifies correct passwords', async () => {
  const a = await hashPassword('my-demo-password');
  const b = await hashPassword('my-demo-password');
  assert.notEqual(a, b);
  assert.equal(await verifyPassword('my-demo-password', a), true);
  assert.equal(await verifyPassword('wrong-password', a), false);
});

test('JWT middleware uses the signed identity and rejects altered or missing tokens', () => {
  const jwtSecret = 'demo-test-secret-which-is-not-a-production-key';
  const user = { _id: '0123456789abcdef01234567', username: 'Tester' };
  const token = tokenFor(user, jwtSecret);
  const req = { app: { locals: { jwtSecret } }, get: () => 'Bearer ' + token };
  requireAuth(req, {}, (err) => assert.equal(err, undefined));
  assert.deepEqual(req.user, { userId: user._id, username: 'Tester' });
  requireAuth({ ...req, get: () => 'Bearer ' + token + 'x' }, {}, (err) =>
    assert.equal(err.status, 401),
  );
  requireAuth({ ...req, get: () => undefined }, {}, (err) => assert.equal(err.status, 401));
});
