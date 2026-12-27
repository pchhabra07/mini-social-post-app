import test from 'node:test';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDatabase } from '../src/config/database.js';
import { Post } from '../src/models/post.model.js';
import { tokenFor } from '../src/utils/auth.js';
import { limits } from '../src/config/limits.js';

const jwtSecret = randomBytes(32).toString('hex');
const user = { _id: '0123456789abcdef01234567', username: 'Test' };

/** Run the API on a loopback port for one test and close it even after a failed assertion. */
async function startApi(t) {
  const server = createApp({ jwtSecret }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const base = 'http://127.0.0.1:' + server.address().port + '/api';

  /** Send JSON over HTTP and check the status before returning the response body. */
  return async function request(path, status, { method = 'GET', body, token } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch(base + path, {
      method,
      headers,
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(
      response.status,
      status,
      method + ' ' + path + ': ' + (data.error || response.status),
    );
    return data;
  };
}

test('readiness, unknown routes and malformed JSON return consistent errors', async (t) => {
  const request = await startApi(t);
  assert.deepEqual(await request('/health', 503), { status: 'database unavailable' });
  assert.deepEqual(await request('/missing', 404), { error: 'Route not found.' });
  assert.deepEqual(await request('/auth/login', 400, { method: 'POST', body: '{' }), {
    error: 'Invalid JSON.',
  });
  await request('/auth/signup', 400, { method: 'POST', body: {} });
  await request('/posts?cursor=bad', 400);
});

test('all three post writes require a bearer token', async (t) => {
  const request = await startApi(t);
  await request('/posts', 401, { method: 'POST' });
  await request('/posts/' + user._id + '/like', 401, { method: 'PUT' });
  await request('/posts/' + user._id + '/comments', 401, { method: 'POST' });
});

test('invalid authenticated writes fail before touching MongoDB', async (t) => {
  const request = await startApi(t);
  const token = tokenFor(user, jwtSecret);
  await request('/posts', 400, { method: 'POST', token, body: { text: ' ' } });
  await request('/posts/bad/like', 404, { method: 'PUT', token, body: { liked: true } });
  await request('/posts/' + user._id + '/like', 400, {
    method: 'PUT',
    token,
    body: { liked: 'true' },
  });
  await request('/posts/' + user._id + '/comments', 400, {
    method: 'POST',
    token,
    body: { text: ' ' },
  });
});

// Opt in with a disposable MongoDB instance. Always isolate the database from development data.
const testPort = process.env.TEST_MONGODB_PORT;
test(
  'two users can publish, paginate and interact through the public feed',
  {
    skip: !testPort && 'Set TEST_MONGODB_PORT to run with local MongoDB',
  },
  async (t) => {
    assert.match(testPort, /^\d{1,5}$/);
    const dbName = 'socialloop_test_' + randomBytes(12).toString('hex');
    await connectDatabase('mongodb://127.0.0.1:' + testPort + '/' + dbName);
    t.after(async () => {
      try {
        if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
      } finally {
        await mongoose.disconnect();
      }
    });
    const request = await startApi(t);
    assert.deepEqual(await request('/health', 200), { status: 'ok' });

    const alice = { username: 'Alice', email: 'alice@example.com', password: 'example-password' };
    const bob = { ...alice, username: 'Bob', email: 'bob@example.com' };
    const first = await request('/auth/signup', 201, { method: 'POST', body: alice });
    assert.deepEqual(Object.keys(first.user).sort(), ['id', 'username']);
    await request('/auth/signup', 409, { method: 'POST', body: alice });
    await request('/auth/login', 401, {
      method: 'POST',
      body: { ...alice, password: 'wrong-password' },
    });
    const { token, user: author } = await request('/auth/login', 200, {
      method: 'POST',
      body: alice,
    });
    assert.deepEqual(author, first.user);
    const second = await request('/auth/signup', 201, { method: 'POST', body: bob });

    const image =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const { post } = await request('/posts', 201, {
      method: 'POST',
      token,
      body: { text: 'Hello', author: { username: 'Bob' } },
    });
    assert.deepEqual(post.author, { userId: author.id, username: 'Alice' });
    const photo = await request('/posts', 201, {
      method: 'POST',
      token: second.token,
      body: { image },
    });
    assert.equal(photo.post.image, image);
    assert.equal(photo.post.text, '');
    const mixed = await request('/posts', 201, {
      method: 'POST',
      token,
      body: { text: 'Both', image },
    });
    assert.equal(mixed.post.image, image);
    assert.equal(mixed.post.text, 'Both');

    const firstPage = await request('/posts?limit=2', 200);
    assert.deepEqual(
      firstPage.posts.map((p) => p._id),
      [mixed.post._id, photo.post._id],
    );
    assert.equal(firstPage.nextCursor, photo.post._id);
    const lastPage = await request('/posts?limit=2&cursor=' + firstPage.nextCursor, 200);
    assert.deepEqual(
      lastPage.posts.map((p) => p._id),
      [post._id],
    );
    assert.equal(lastPage.nextCursor, null);

    const path = '/posts/' + post._id;
    const like = { method: 'PUT', token: second.token, body: { liked: true } };
    const identity = { userId: second.user.id, username: 'Bob' };
    await Promise.all([request(path + '/like', 200, like), request(path + '/like', 200, like)]);
    const comment = {
      method: 'POST',
      token: second.token,
      body: { text: ' Nice! ', author: post.author },
    };
    const updated = await request(path + '/comments', 201, comment);
    assert.deepEqual(updated.post.likes, [identity]);
    assert.deepEqual(updated.post.comments[0].author, identity);
    assert.equal(updated.post.comments[0].text, 'Nice!');
    const feed = await request('/posts', 200);
    assert.deepEqual(feed.posts.at(-1), updated.post);
    const unliked = await request(path + '/like', 200, { ...like, body: { liked: false } });
    assert.equal(unliked.post.likes.length, 0);
    await request('/posts/' + user._id + '/like', 404, like);
    await request('/posts/' + user._id + '/comments', 404, comment);

    const likes = Array.from({ length: limits.likes }, () => ({
      userId: new mongoose.Types.ObjectId(),
      username: 'Member',
    }));
    const comments = Array.from({ length: limits.comments }, () => ({
      author: identity,
      text: 'Full',
    }));
    await Post.updateOne({ _id: post._id }, { $set: { likes, comments } });
    await request(path + '/like', 409, like);
    await request(path + '/comments', 409, comment);
    const collections = await mongoose.connection.db.listCollections().toArray();
    assert.deepEqual(collections.map((c) => c.name).sort(), ['posts', 'users']);
  },
);
