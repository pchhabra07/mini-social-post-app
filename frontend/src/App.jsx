import React, { useState, useEffect } from 'react';
import { api } from './api';
import Auth from './components/Auth';
import Avatar from './components/Avatar';
import Composer from './components/Composer';
import Icon from './components/Icon';
import Post from './components/Post';

/** Restore this tab session, falling back to guest mode for unreadable storage. */
const stored = () => {
  try {
    return JSON.parse(sessionStorage.getItem('socialloop.session')) || null;
  } catch {
    return null;
  }
};

/** Coordinate the public feed, account session and post composer. */
export default function App() {
  const [session, setSession] = useState(stored),
    [showAuth, setShowAuth] = useState(false),
    [posts, setPosts] = useState([]),
    [cursor, setCursor] = useState(null),
    [busy, setBusy] = useState(true),
    [error, setError] = useState('');

  /** Open the account form when a guest requests a protected action. */
  function auth() {
    if (session) signOut();
    setShowAuth(true);
  }

  /** Save the authenticated session for this browser tab and close the form. */
  function signedIn(s) {
    setSession(s);
    sessionStorage.setItem('socialloop.session', JSON.stringify(s));
    setShowAuth(false);
  }

  /** Clear the current session while keeping the public feed visible. */
  function signOut() {
    sessionStorage.removeItem('socialloop.session');
    setSession(null);
  }

  /** Refresh the feed or append the next cursor page without duplicate posts. */
  async function load(next = null) {
    setBusy(true);
    setError('');
    try {
      const data = await api('/posts?limit=12' + (next ? '&cursor=' + next : ''));
      setPosts((prev) =>
        next
          ? [...prev, ...data.posts.filter((p) => !prev.some((x) => x._id === p._id))]
          : data.posts,
      );
      setCursor(data.nextCursor);
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'The server is not reachable. Check the backend and MongoDB.'
          : err.message,
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  /** Replace a single updated post without reloading the feed. */
  const update = (post) => setPosts((prev) => prev.map((p) => (p._id === post._id ? post : p)));
  return (
    <>
      <header className="topbar">
        <div className="header-inner">
          <a className="brand" href="#" aria-label="SocialLoop home">
            <span className="logo" aria-hidden="true" />
            Social<span>Loop</span>
          </a>
          {session ? (
            <div className="account">
              <Avatar name={session.user.username} />
              <span className="account-name">{session.user.username}</span>
              <button className="quiet" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : (
            <button className="primary" onClick={auth} aria-haspopup="dialog">
              Sign in
            </button>
          )}
        </div>
      </header>
      <main className="layout">
        <Composer
          key={session?.user.id}
          session={session}
          auth={auth}
          onNew={(post) => setPosts((prev) => [post, ...prev])}
        />
        <section className="feed" aria-labelledby="feed-title">
          <div className="feed-heading">
            <h1 id="feed-title">Community feed</h1>
            <button
              className="quiet"
              onClick={() => load()}
              disabled={busy}
              aria-label="Refresh feed"
            >
              <Icon name="refresh" /> Refresh
            </button>
          </div>
          {error && (
            <section className="card empty">
              <p className="error" role="alert">
                {error}
              </p>
              <button className="primary" onClick={() => load()}>
                Retry
              </button>
            </section>
          )}
          {!busy && !posts.length && !error && (
            <section className="card empty">
              <span className="empty-icon">
                <Icon name="comment" />
              </span>
              <h2>No posts yet</h2>
              <p>Be the first to share a thought or photo.</p>
            </section>
          )}
          {posts.map((post) => (
            <Post
              key={post._id + ':' + (session?.user.id ?? 'guest')}
              post={post}
              session={session}
              auth={auth}
              onUpdate={update}
            />
          ))}
          {busy && (
            <p className="loading" role="status">
              Loading feed…
            </p>
          )}
          {cursor && (
            <button className="load-more" onClick={() => load(cursor)} disabled={busy}>
              Load more posts
            </button>
          )}
        </section>
      </main>
      {showAuth && <Auth onDone={signedIn} onCancel={() => setShowAuth(false)} />}
    </>
  );
}
