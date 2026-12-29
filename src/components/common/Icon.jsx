import React from 'react';

const ICON_ALIASES = {
  expand_more: 'keyboard_arrow_down',
  expand_less: 'keyboard_arrow_up',
  business: 'domain',
  shortcut: 'redo',
};

export function Icon({ name, className = '', size = 20, filled = false }) {
  const resolvedName = ICON_ALIASES[name] || name;
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{
        fontSize: `${size}px`,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24`,
      }}
      aria-hidden="true"
    >
      {resolvedName}
    </span>
  );
}
