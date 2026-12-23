import React from 'react';
import { Icon } from './Icon';

/**
 * Shared filters bar used by every user type. Padding, gap, card styling and control
 * height (h-9, 13px text) are fixed; only the column layout is adjustable via
 * `columnsClass` (e.g. 'sm:grid-cols-2 lg:grid-cols-5').
 */
export function FilterBar({ columnsClass = 'sm:grid-cols-2', className = '', children }) {
  return (
    <div
      className={`shrink-0 uws-card rounded-none p-3 grid grid-cols-1 ${columnsClass} gap-2.5 ${className}`}
    >
      {children}
    </div>
  );
}

/** Standard search input for a FilterBar (search icon, h-9, 13px text). */
export function FilterSearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Icon
        name="search"
        size={17}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="uws-input rounded-none h-9 pl-9 text-[13px]"
      />
    </div>
  );
}
