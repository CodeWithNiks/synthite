import React from 'react';
import { Icon } from './Icon';
import { useTheme } from './ThemeContext';

export function ThemeToggleButton() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="h-9 w-9 rounded-none border border-border-subtle bg-surface-bright hover:bg-surface-low flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors duration-state ease-state shrink-0"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light Mode' : 'Dark Mode'}
    >
      <Icon
        name={isDark ? 'light_mode' : 'dark_mode'}
        size={19}
        className={isDark ? 'text-[#FACC15]' : 'text-primary'}
      />
    </button>
  );
}
