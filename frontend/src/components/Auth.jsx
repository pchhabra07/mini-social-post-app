import React, { useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { api } from '../api';

/** Display the shared sign-in and registration form. */
export default function Auth({ onDone, onCancel }) {
  const [mode, setMode] = useState('login'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);

  const dialog = useRef(null);

  useLayoutEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    modal.querySelector('input').focus();
    return () => modal.close();
  }, []);

  /** Submit the credentials and hand the resulting session to the feed. */
  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const session = await api('/auth/' + mode, { method: 'POST', body });
      if (dialog.current?.open) onDone(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="auth"
      aria-labelledby="auth-title"
      aria-describedby="auth-description"
      onCancel={onCancel}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="auth-body">
        <div className="section-title">
          <h2 id="auth-title">{mode === 'signup' ? 'Create an account' : 'Sign in'}</h2>
          <button className="quiet" onClick={onCancel} aria-label="Close sign-in">
            <Icon name="close" />
          </button>
        </div>
        <p id="auth-description">Sign in or create an account to post, like and comment.</p>
        <form key={mode} id={mode} method="post" autoComplete="on" onSubmit={submit}>
          {mode === 'signup' && (
            <label>
              Username
              <input
                id="display-name"
                name="username"
                required
                minLength={2}
                maxLength={30}
                autoComplete="nickname"
                placeholder="Your public name"
              />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              id="email"
              name="email"
              required
              autoComplete="username"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              id={mode === 'signup' ? 'new-password' : 'current-password'}
              name="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder="At least 8 characters"
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="primary wide" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <button
          className="text-button"
          disabled={busy}
          onClick={() => {
            setMode(mode === 'signup' ? 'login' : 'signup');
            setError('');
          }}
        >
          {mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>
      </div>
    </dialog>
  );
}
