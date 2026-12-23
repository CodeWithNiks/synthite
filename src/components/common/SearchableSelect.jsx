import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

const ALL_VALUE = 'all';

/**
 * SearchableSelect — Sharp 0px dropdown matching Lupin Diagnostics pattern,
 * styled with Synthite UWS Light Blue (#DBEAFE) hover & Royal Navy (#0F3D7A) active states.
 */
export function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select option',
  allLabel,
  allValue = ALL_VALUE,
  searchable = true,
  hideClear = false,
  disabled = false,
  searchPlaceholder,
  triggerClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  const hasSelection = !hideClear && value && value !== allValue;
  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  const filteredOptions = options.filter((opt) => {
    const text = `${opt.label || ''} ${opt.searchText || ''}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const updateMenuPosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openAbove = spaceBelow < 240 && spaceAbove > spaceBelow;
    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 9999,
      ...(openAbove
        ? { bottom: window.innerHeight - rect.top }
        : { top: rect.bottom }),
    });
  };

  useEffect(() => {
    if (!open) {
      setSearch('');
      setMenuStyle(null);
      return;
    }

    updateMenuPosition();

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updateMenuPosition();

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open]);

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex h-9 w-full items-center justify-between rounded-none border border-border-subtle bg-surface-bright px-3 text-[13px] font-medium text-left text-ink-primary transition-colors duration-state ease-state hover:border-border-strong focus:outline-none focus:border-primary-container disabled:opacity-50 disabled:cursor-not-allowed ${triggerClassName}`}
      >
        <span className={`truncate ${!selectedOption && !allLabel ? 'text-ink-secondary/70' : ''}`}>
          {selectedOption?.triggerLabel || selectedOption?.label || allLabel || placeholder}
        </span>

        <span className="ml-2 flex shrink-0 items-center gap-1">
          {hasSelection && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange(allLabel ? allValue : '');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange(allLabel ? allValue : '');
                }
              }}
              className="text-ink-secondary hover:text-status-error flex items-center"
              aria-label="Clear selection"
            >
              <Icon name="close" size={15} />
            </span>
          )}
          <Icon
            name="expand_more"
            size={18}
            className={`text-ink-secondary transition-transform duration-state ease-state ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="bg-surface-bright border border-ink-primary rounded-none overflow-hidden shadow-[0_12px_32px_rgba(15,23,42,0.28),0_4px_10px_rgba(15,23,42,0.16)]"
            style={{ ...menuStyle, borderRadius: 0 }}
          >
          {searchable && (
            <div className="flex items-center border-b border-border-subtle px-2.5 bg-surface-bright">
              <Icon name="search" size={16} className="text-ink-secondary shrink-0 mr-2" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder || `Search ${placeholder.toLowerCase()}...`}
                className="h-9 w-full bg-transparent text-[13px] text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none"
              />
            </div>
          )}

          <div className="max-h-52 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:w-0">
            {allLabel && (
              <button
                type="button"
                onClick={() => {
                  onChange(allValue);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-[13px] text-left transition-colors duration-state ease-state ${
                  value === allValue
                    ? 'bg-primary text-primary-foreground'
                    : 'text-ink-primary hover:bg-secondary-container hover:text-primary'
                }`}
              >
                <span className="truncate">{allLabel}</span>
                {value === allValue && <Icon name="check" size={15} className="shrink-0 ml-2" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-[12px] text-ink-secondary">No options found</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!!opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(String(opt.value));
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-[13px] text-left select-none transition-colors duration-state ease-state disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'text-ink-primary hover:bg-secondary-container hover:text-primary'
                    }`}
                  >
                    <span className="truncate">{opt.renderLabel || opt.label}</span>
                    {isSelected && <Icon name="check" size={15} className="shrink-0 ml-2" />}
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
