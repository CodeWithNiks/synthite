import React from 'react';
import { Icon } from './Icon';
import { SearchableSelect } from './SearchableSelect';

/**
 * Shared filters bar used by every page. Padding, gap, card styling and control height
 * (h-9, 13px text) are fixed.
 *
 * Layout is automatic from the number of controls (incl. Sort by):
 *  - up to 4 → one row
 *  - more than 4 → 3 per row (6 = 2 rows of 3, 9 = 3 rows of 3)
 *
 * Sort: pass `sortOptions` (see utils/sortRows.js), `sortValue`, `onSortChange` and a
 * "Sort by" dropdown is added as the last control.
 */
const LAYOUT = {
  1: '',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
};
const MANY = 'sm:grid-cols-2 lg:grid-cols-3';

export function FilterBar({
  columnsClass,
  className = '',
  sortOptions,
  sortValue,
  onSortChange,
  children,
}) {
  const hasSort = Array.isArray(sortOptions) && sortOptions.length > 0 && onSortChange;
  const count = React.Children.toArray(children).filter(Boolean).length + (hasSort ? 1 : 0);
  const cols = columnsClass || (count > 4 ? MANY : LAYOUT[count] || '');

  return (
    <div className={`shrink-0 uws-card rounded-none p-3 grid grid-cols-1 ${cols} gap-2.5 ${className}`}>
      {children}
      {hasSort && (
        <SearchableSelect
          value={sortValue || sortOptions[0].value}
          onChange={(v) => onSortChange(v || sortOptions[0].value)}
          options={sortOptions.map(({ value, label }) => ({ value, label: `Sort: ${label}` }))}
          placeholder="Sort by"
          hideClear
        />
      )}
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
