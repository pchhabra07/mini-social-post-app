import React, { useRef, useState } from 'react';
import { api } from '../api';
import Icon from './Icon';
import EmojiPicker from './EmojiPicker';
import Avatar from './Avatar';

/** Format the server timestamp using the local time zone. */
const date = (d) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));

/** Render a post with its reaction controls, counts and expandable comment thread. */
export default function Post({ post, session, auth, onUpdate }) {
  const [expanded, setExpanded] = useState(false),
    [text, setText] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const commentField = useRef(null);
  const [burst, setBurst] = useState(false);
  const [pendingLike, setPendingLike] = useState(null);
  const likes = post.likes || [],
    comments = post.comments || [],
    liked = likes.some((l) => String(l.userId) === session?.user.id);

  const active = pendingLike ?? liked;
  const likeCount = likes.length + Number(active) - Number(liked);

  /** Show immediate feedback for the requested state and reconcile with the saved post. */
  async function toggleLike() {
    if (!session) return auth();
    setBurst(!liked);
    setPendingLike(!liked);
    await mutate('/like', 'PUT', { liked: !liked });
    setPendingLike(null);
  }

  /** Send a reaction or comment and replace the displayed post with the server response. */
  async function mutate(path, method, body) {
    if (!session) {
      auth();
      return false;
    }
    setBusy(true);
    setError('');
    try {
      const r = await api('/posts/' + post._id + path, { method, token: session.token, body });
      onUpdate(r.post);
      return true;
    } catch (err) {
      if (err.status === 401) auth();
      else setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** Prompt guests before showing an editable comment field. */
  function toggleComments() {
    if (!session) return auth();
    setExpanded(!expanded);
  }

  /** Keep a draft comment until the server confirms it was saved. */
  async function submitComment(e) {
    e.preventDefault();
    if (await mutate('/comments', 'POST', { text })) setText('');
  }
  return (
    <article className="card post">
      <header className="post-header">
        <Avatar name={post.author.username} />
        <div>
          <strong>{post.author.username}</strong>
          <small>{date(post.createdAt)}</small>
        </div>
      </header>
      {post.text && <p className="post-text">{post.text}</p>}
      {post.image && (
        <img
          className="post-image"
          src={post.image}
          alt={'Photo shared by ' + post.author.username}
          loading="lazy"
        />
      )}
      <div className="post-actions">
        <button
          disabled={busy}
          className={active ? 'reacted' : ''}
          aria-pressed={active}
          title={likes.map((like) => like.username).join(', ') || 'No likes yet'}
          onClick={toggleLike}
        >
          <span
            className={burst && active ? 'heart pop' : 'heart'}
            onAnimationEnd={() => setBurst(false)}
          >
            <Icon name="heart" filled={active} />
          </span>
          {active ? 'Liked' : 'Like'} <span className="count">{likeCount}</span>
        </button>
        <button aria-expanded={expanded} onClick={toggleComments}>
          <Icon name="comment" />
          Comment <span className="count">{comments.length}</span>
        </button>
      </div>
      {session && (
        <div className="comment-thread" aria-hidden={!expanded} inert={expanded ? undefined : ''}>
          <div className="thread-clip">
            <div className="comments">
              {comments.length === 0 && <p className="muted">Start the conversation.</p>}
              {comments.map((c) => (
                <div className="comment" key={c._id}>
                  <Avatar name={c.author.username} />
                  <div>
                    <strong>{c.author.username}</strong>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))}
              <form className="comment-form" onSubmit={submitComment}>
                <input
                  ref={commentField}
                  readOnly={busy}
                  aria-label="Write a comment"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a comment…"
                  maxLength={280}
                />
                <EmojiPicker field={commentField} onChange={setText} disabled={busy} />
                <button className="primary" disabled={busy || !text.trim()}>
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
