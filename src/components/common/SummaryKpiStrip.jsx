import React from 'react';
import { Icon } from './Icon';

/**
 * Shared KPI strip used by every user type (Admin, Vehicle Entry, Bay Allocator,
 * Microweighment Operator, Main Entry/Exit Gate, Weighbridge...).
 *
 * The card design (height, padding, typography, icon tile) is fixed and must not be
 * overridden per page. Only the grid width / column layout is adjustable via
 * `columnsClass` (defaults are derived from the number of cards).
 *
 * Card shape: { label, val, icon, bg, onClick?, selected?, ring? }
 *  - `onClick` turns the card into a filter toggle button.
 *  - `selected` + `ring` (e.g. 'ring-[#1D4ED8]') highlight the active filter card with a
 *    stroke (.uws-kpi-card in index.css) that stays visible on hover and focus.
 */
const DEFAULT_COLUMNS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
};

// Stroke colour from the card's `ring` class (e.g. 'ring-[#1D4ED8]'); fallback = primary.
function strokeColor(card) {
  const m = /#[0-9a-fA-F]{3,8}/.exec(card.ring || '');
  return m ? m[0] : '#0B3A75';
}

const CARD_CLASS =
  'text-white px-3.5 py-2.5 rounded-none flex items-center justify-between gap-2 text-left';

function KpiCardContent({ card }) {
  return (
    <>
      <div className="min-w-0">
        <div className="font-mono text-[20px] leading-tight font-bold">{card.val}</div>
        <div className="text-[11px] font-bold tracking-wider uppercase truncate opacity-95">
          {card.label}
        </div>
      </div>
      <div className="w-8 h-8 bg-white/15 flex items-center justify-center shrink-0">
        <Icon name={card.icon} size={18} />
      </div>
    </>
  );
}

export function SummaryKpiStrip({ cards = [], columnsClass, className = '' }) {
  const cols =
    columnsClass || DEFAULT_COLUMNS[cards.length] || 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

  return (
    <div className={`shrink-0 grid ${cols} gap-2.5 ${className}`}>
      {cards.map((c) =>
        c.onClick ? (
          <button
            key={c.key || c.label}
            type="button"
            onClick={c.onClick}
            aria-pressed={Boolean(c.selected)}
            style={{ '--kpi-stroke': strokeColor(c) }}
            className={`${c.bg} ${CARD_CLASS} uws-kpi-card ${c.selected ? 'is-selected' : ''}`}
          >
            <KpiCardContent card={c} />
          </button>
        ) : (
          <div key={c.key || c.label} className={`${c.bg} ${CARD_CLASS}`}>
            <KpiCardContent card={c} />
          </div>
        )
      )}
    </div>
  );
}
