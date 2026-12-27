import React from 'react';

/** Take the first letter of each of the first two words in a display name. */
const initials = (s) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/** Render a decorative initials badge for an account or guest. */
export default function Avatar({ name = 'Guest' }) {
  return (
    <span className="avatar" data-tone={name.codePointAt(0) % 5} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
