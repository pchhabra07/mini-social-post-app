import React, { useState, useRef } from 'react';
import { api } from '../api';
import EmojiPicker from './EmojiPicker';
import Icon from './Icon';

/** Let members publish text, a photo, or both and invite guests to sign in. */
export default function Composer({ session, auth, onNew }) {
  const [text, setText] = useState(''),
    [image, setImage] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const editor = useRef(null);
  const file = useRef(null);

  /** Validate the selected photo and read it as a data URL for preview and upload. */
  function choose(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    if (
      !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(f.type) ||
      f.size > 1048576
    ) {
      setError('Choose PNG, JPEG, WebP or GIF up to 1 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.onerror = () => setError('Could not read image.');
    reader.readAsDataURL(f);
  }

  /** Publish the draft and clear the form only after the server returns the saved post. */
  async function publish(e) {
    e.preventDefault();
    if (!session) {
      auth();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await api('/posts', {
        method: 'POST',
        token: session.token,
        body: { text, image },
      });
      onNew(result.post);
      setText('');
      setImage('');
      if (file.current) file.current.value = '';
    } catch (err) {
      if (err.status === 401) auth();
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card composer">
      <header className="composer-header">
        <h2>Create post</h2>
        <span>
          <Icon name="globe" />
          Public
        </span>
      </header>
      <form onSubmit={publish}>
        <div className="editor" onClick={() => editor.current?.focus()}>
          {session ? (
            <textarea
              ref={editor}
              readOnly={busy}
              value={text}
              maxLength={600}
              onChange={(e) => setText(e.target.value)}
              placeholder="What's on your mind?"
              aria-label="Post text"
              rows={2}
            />
          ) : (
            <button type="button" className="guest-prompt" onClick={auth} aria-haspopup="dialog">
              What's on your mind?
            </button>
          )}
          <span className="counter">{text.length} / 600</span>
        </div>
        {image && (
          <div className="preview">
            <img src={image} alt="Image to be posted" />
            <button
              type="button"
              className="quiet remove"
              disabled={busy}
              onClick={() => {
                setImage('');
                file.current.value = '';
              }}
            >
              Remove image
            </button>
          </div>
        )}
        <div className="toolbar">
          {session ? (
            <label className="file-control">
              <Icon name="camera" /> Photo
              <input
                ref={file}
                disabled={busy}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={choose}
              />
            </label>
          ) : (
            <button type="button" className="file-control" onClick={auth} aria-haspopup="dialog">
              <Icon name="camera" /> Photo
            </button>
          )}
          <EmojiPicker
            field={editor}
            onChange={setText}
            disabled={busy}
            auth={session ? undefined : auth}
          />
          <button className="primary" disabled={busy || (session && !text.trim() && !image)}>
            <Icon name="send" /> {busy ? 'Posting…' : 'Post'}
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
