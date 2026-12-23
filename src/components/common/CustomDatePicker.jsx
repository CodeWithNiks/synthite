import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { Icon } from './Icon';

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseDate(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplay(str) {
  if (!str) return '';
  const [y, m, d] = str.split('-');
  return `${d}/${m}/${y}`;
}

function toISO(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export function CustomDatePicker({
  value,
  onChange,
  placeholder = 'dd/mm/yyyy',
  minDate,
  maxDate,
  disabled = false,
  hideClear = false,
  className = '',
}) {
  const today = new Date();
  const parsed = parseDate(value);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed ? parsed.getFullYear() : today.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed ? parsed.getMonth() : today.getMonth());
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0 });

  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const calcPos = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const panelH = 350;
    const showAbove = spaceBelow < panelH && spaceAbove > panelH + 64;

    const left = Math.min(rect.left, window.innerWidth - 296);
    setPanelPos({
      top: showAbove ? rect.top - panelH - 4 : rect.bottom + 4,
      left: Math.max(8, left),
    });
  };

  const handleOpen = () => {
    if (disabled) return;
    calcPos();
    setOpen((o) => !o);
    setShowYearPicker(false);
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target) &&
        panelRef.current &&
        !panelRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const update = () => calcPos();

    document.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open]);

  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  }, [value]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (day) => {
    onChange?.(toISO(viewYear, viewMonth, day));
    setOpen(false);
  };

  const isSelected = (day) => value === toISO(viewYear, viewMonth, day);
  const isToday = (day) =>
    viewYear === today.getFullYear() &&
    viewMonth === today.getMonth() &&
    day === today.getDate();

  const isDisabled = (day) => {
    const iso = toISO(viewYear, viewMonth, day);
    if (minDate && iso < minDate) return true;
    if (maxDate && iso > maxDate) return true;
    return false;
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);
  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const yearStart = Math.floor(viewYear / 12) * 12;
  const years = Array.from({ length: 12 }, (_, i) => yearStart + i);

  const panel = open
    ? ReactDOM.createPortal(
        <div
          ref={panelRef}
          style={{
            position: 'fixed',
            top: panelPos.top,
            left: panelPos.left,
            width: 288,
            zIndex: 99999,
          }}
          className="bg-surface-bright border border-ink-primary rounded-none shadow-[0_12px_32px_rgba(15,23,42,0.28)] overflow-hidden animate-surface-enter"
        >
          {/* Navy / Cobalt accent strip */}
          <div className="h-1 w-full bg-gradient-to-r from-primary via-primary-container to-primary" />

          {/* Header */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <button
              type="button"
              onClick={prevMonth}
              className="w-7 h-7 flex items-center justify-center rounded-none hover:bg-secondary-container text-ink-secondary hover:text-primary transition-colors"
              aria-label="Previous month"
            >
              <Icon name="chevron_left" size={18} />
            </button>

            <button
              type="button"
              onClick={() => setShowYearPicker((v) => !v)}
              className="flex items-center gap-1.5 px-2 py-1 rounded-none text-body-sm font-bold text-ink-primary hover:bg-secondary-container transition-colors"
            >
              <span>{MONTHS[viewMonth]}</span>
              <span className="text-primary-container">{viewYear}</span>
            </button>

            <button
              type="button"
              onClick={nextMonth}
              className="w-7 h-7 flex items-center justify-center rounded-none hover:bg-secondary-container text-ink-secondary hover:text-primary transition-colors"
              aria-label="Next month"
            >
              <Icon name="chevron_right" size={18} />
            </button>
          </div>

          {showYearPicker ? (
            <div className="px-3 pb-4 pt-1">
              <div className="flex items-center justify-between mb-2 px-1">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 12)}
                  className="text-label-sm px-2 py-1 rounded-none text-ink-secondary hover:text-primary hover:bg-secondary-container"
                >
                  ← Prev
                </button>
                <span className="font-mono text-mono-sm font-bold text-ink-secondary">
                  {yearStart} – {yearStart + 11}
                </span>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 12)}
                  className="text-label-sm px-2 py-1 rounded-none text-ink-secondary hover:text-primary hover:bg-secondary-container"
                >
                  Next →
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {years.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setViewYear(yr);
                      setShowYearPicker(false);
                    }}
                    className={`py-1.5 rounded-none font-mono text-mono-sm font-semibold transition-colors ${
                      yr === viewYear
                        ? 'bg-primary text-primary-foreground'
                        : yr === today.getFullYear()
                          ? 'bg-secondary-container text-primary border border-primary/30'
                          : 'text-ink-primary hover:bg-secondary-container hover:text-primary'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="px-3 pb-3">
              <div className="grid grid-cols-7 mb-1">
                {DAYS.map((d) => (
                  <div
                    key={d}
                    className="h-7 flex items-center justify-center text-label-sm text-ink-secondary uppercase"
                  >
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5">
                {cells.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} className="h-8" />;
                  const selected = isSelected(day);
                  const todayCell = isToday(day);
                  const dayDisabled = isDisabled(day);

                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={dayDisabled}
                      onClick={() => handleDayClick(day)}
                      className={`h-8 w-full flex items-center justify-center rounded-none font-mono text-mono-sm transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                        selected
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : todayCell
                            ? 'bg-secondary-container text-primary font-semibold border border-primary/40'
                            : 'text-ink-primary hover:bg-secondary-container hover:text-primary'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 pt-2 border-t border-border-subtle flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    setOpen(false);
                  }}
                  className="text-label-sm text-ink-secondary hover:text-status-error px-2 py-1"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const iso = toISO(today.getFullYear(), today.getMonth(), today.getDate());
                    onChange?.(iso);
                    setOpen(false);
                  }}
                  className="text-label-sm text-primary font-semibold hover:underline px-2 py-1"
                >
                  Today
                </button>
              </div>
            </div>
          )}
        </div>,
        document.body
      )
    : null;

  return (
    <div className={`relative w-full ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleOpen}
        className="flex h-9 w-full items-center justify-between rounded-none border border-border-subtle bg-surface-bright px-3 text-[13px] font-mono text-left text-ink-primary hover:border-border-strong focus:outline-none focus:border-primary-container disabled:opacity-50"
      >
        <span className={value ? 'text-ink-primary' : 'text-ink-secondary/60 font-sans'}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <span className="flex items-center gap-1 ml-2 shrink-0">
          {value && !hideClear && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange?.('');
                }
              }}
              className="text-ink-secondary hover:text-status-error flex items-center"
              aria-label="Clear date"
            >
              <Icon name="close" size={14} />
            </span>
          )}
          <Icon name="calendar_today" size={16} className="text-ink-secondary" />
        </span>
      </button>
      {panel}
    </div>
  );
}
