import React, { useLayoutEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

const groups = {
  Faces:
    '😀 😃 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😜 🤪 🤗 🤔 😎 🥳 🤩 🥹 😌 😴 🤯 😮 😱 😭 😤 😡 🫠',
  Gestures:
    '👍 👎 👋 🙌 👏 🙏 🤝 💪 ✌️ 🤞 🫶 🤟 👌 👊 ✊ 🤙 🫡 💯 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 💖 💓 🔥 ✨',
  Nature:
    '🌻 🌷 🌹 🌸 🌿 🍀 🌱 🌵 🌴 🌳 🍂 🍁 🍄 🦋 🐝 🐞 🐶 🐱 🐼 🦊 🐰 🐣 🐳 🐬 ☀️ 🌙 ⭐ 🌈 🌊 ☁️ ❄️ ⚡',
  Fun: '🎉 🎊 🎈 🎁 🎂 🥂 🍕 🍔 🍓 🍿 ☕ 🍦 🎧 🎶 🎸 🎬 ⚽ 🏀 🏆 🥇 🎯 🎮 🧩 🎨 🚀 ✈️ 🌍 📸 💡 📚 ✅ 💬',
};

/** Open a compact emoji grid for the associated post or comment field. */
export default function EmojiPicker({ field, onChange, disabled, auth }) {
  const [open, setOpen] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [group, setGroup] = useState('Faces');
  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const popup = panel.current;
    const viewport = window.visualViewport;

    /** Place the popup beyond both the input and its button, even with a mobile keyboard. */
    function position() {
      const button = trigger.current.getBoundingClientRect();
      const editor = field.current.getBoundingClientRect();
      const topEdge = (viewport?.offsetTop ?? 0) + 10;
      const bottomEdge = topEdge + (viewport?.height ?? window.innerHeight) - 20;
      const above = Math.min(button.top, editor.top) - 8;
      const below = Math.max(button.bottom, editor.bottom) + 8;
      if (button.bottom < topEdge || button.top > bottomEdge) {
        setOpen(false);
        return;
      }
      const roomBelow = bottomEdge - below;
      const roomAbove = above - topEdge;
      const useBelow = roomBelow >= popup.scrollHeight + 2 || roomBelow >= roomAbove;
      const left = button.left + (button.width - popup.offsetWidth) / 2;
      popup.style.left =
        Math.max(
          12,
          Math.min(left, document.documentElement.clientWidth - popup.offsetWidth - 12),
        ) + 'px';
      popup.style.maxHeight = Math.max(0, useBelow ? roomBelow : roomAbove) + 'px';
      popup.style.top = (useBelow ? below : above - popup.offsetHeight) + 'px';
    }

    /** Close when the user clicks outside or tabs to another control. */
    function dismiss(event) {
      if (!panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    /** Return keyboard focus to the button when the picker is cancelled. */
    function escape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current.focus();
      }
    }

    position();
    popup.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open, field]);

  /** Replace the selection without splitting an emoji at the field's length limit. */
  function insert(emoji) {
    const input = field.current;
    input.setRangeText(emoji, input.selectionStart, input.selectionEnd, 'end');
    onChange(input.value);
    setOpen(false);
    input.focus();
  }

  /** Capture available space before focus moves into the picker. */
  function toggle() {
    if (auth) return auth();
    const input = field.current;
    setRemaining(input.maxLength - input.value.length + input.selectionEnd - input.selectionStart);
    setOpen(!open);
  }
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="emoji-trigger"
        aria-label="Add emoji"
        title="Add emoji"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={toggle}
      >
        <Icon name="smile" />
        <span>Emoji</span>
      </button>
      {open &&
        createPortal(
          <div ref={panel} id={id} className="emoji-picker" role="dialog" aria-label="Choose emoji">
            <div className="emoji-categories">
              {Object.keys(groups).map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={name === group}
                  onClick={() => setGroup(name)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="emoji-grid" key={group}>
              {groups[group].split(' ').map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  disabled={emoji.length > remaining}
                  onClick={() => insert(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
            {remaining < 2 && <p className="muted">Make room in your text to add an emoji.</p>}
          </div>,
          document.body,
        )}
    </>
  );
}
