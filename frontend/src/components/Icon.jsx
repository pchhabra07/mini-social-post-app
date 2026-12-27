import React from 'react';

const paths = {
  smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M8 14a4.5 4.5 0 0 0 8 0M9 9v.6M15 9v.6',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2C6.5 7 6.5 17 12 22 17.5 17 17.5 7 12 2Z',
  camera:
    'M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4Z',
  refresh: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
  heart:
    'M20.5 5.5a5.3 5.3 0 0 0-7.5 0l-1 1-1-1a5.3 5.3 0 0 0-7.5 7.5L12 21.2l8.5-8.2a5.3 5.3 0 0 0 0-7.5Z',
  comment:
    'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M7.5 9h9 M7.5 13h6',
  close: 'M5 5l14 14M19 5 5 19',
};

/** Draw a decorative icon alongside a visible label or accessible button name. */
export default function Icon({ name, filled = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
