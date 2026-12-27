import test from 'node:test';
import assert from 'node:assert/strict';
import { credentials } from '../src/validators/auth.validator.js';
import { postInput, commentInput, pageInput } from '../src/validators/post.validator.js';
test('normalize credentials and reject invalid email or weak passwords', () => {
  assert.deepEqual(
    credentials(
      { username: 'Jane Doe', email: ' JANE@EXAMPLE.COM ', password: 'password123' },
      true,
    ),
    { username: 'Jane Doe', email: 'jane@example.com', password: 'password123' },
  );
  assert.throws(() => credentials({ email: 'bad', password: 'password123' }));
  assert.throws(() => credentials({ email: 'a@example.com', password: 'short' }));
});
test('text or image is sufficient, empty posts and forged image are rejected', () => {
  assert.deepEqual(postInput({ text: ' hello ' }), { text: 'hello', image: '' });
  assert.equal(postInput({ image: 'data:image/png;base64,iVBORw0KGgo=' }).text, '');
  assert.throws(() => postInput({ text: '  ' }));
  assert.throws(() => postInput({ image: 'data:image/png;base64,YWJjZA==' }));
  assert.throws(() => postInput({ text: 'x'.repeat(601) }));
});
test('comments and pagination obey bounds', () => {
  assert.equal(commentInput({ text: ' hi ' }), 'hi');
  assert.throws(() => commentInput({ text: ' ' }));
  assert.throws(() => commentInput({ text: 'x'.repeat(281) }));
  assert.deepEqual(pageInput({}), { limit: 12, cursor: undefined });
  assert.deepEqual(pageInput({ cursor: 'a'.repeat(24), limit: '4' }), {
    limit: 4,
    cursor: 'a'.repeat(24),
  });
  assert.throws(() => pageInput({ limit: '1000' }));
  assert.throws(() => pageInput({ cursor: 'bad' }));
});
