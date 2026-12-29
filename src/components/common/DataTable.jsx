import React from 'react';
import noDataImg from '../../assets/no-data.svg';

/**
 * Common data table — same header, row height, padding and fonts everywhere.
 * Styling lives in `.uws-table` (src/index.css); this component only builds the markup.
 *
 * Usage:
 *   <DataTable
 *     minWidth={760}
 *     rows={paginated}
 *     rowKey={(r) => r.id}
 *     loading={isLoading}
 *     emptyMessage="No materials match the selected filters."
 *     onRowClick={(r) => navigate(`/details/${r.id}`)}   // optional → opens details
 *     columns={[
 *       { key: 'id', header: 'ID', width: '12%', variant: 'id' },
 *       { key: 'name', header: 'Name', width: '26%', secondary: (r) => r.code },
 *       { key: 'qty', header: 'Qty', width: '10%', align: 'right', variant: 'mono' },
 *       { key: 'status', header: 'Status', width: '15%', render: (r) => <StatusPill … /> },
 *     ]}
 *   />
 *
 * Column options:
 *   key        field name (also used as the default value: row[key])
 *   header     header label
 *   width      CSS width, e.g. '12%'
 *   align      'left' | 'center' | 'right'
 *   value      (row) => primary text (default row[key])
 *   secondary  (row) => second line (smaller, grey)
 *   variant    'id' (blue mono bold) | 'code' (grey mono) | 'mono' | 'strong' | 'muted' | 'default'
 *   render     (row, index) => custom cell content (overrides value/secondary)
 *   className  extra classes for the <td>
 *
 * Every row has the same fixed height (2 text lines max; longer text truncates with "…").
 */
const VARIANT_CLASS = {
  id: 'font-mono font-bold text-primary dark:text-primary-tint',
  mono: 'font-mono text-ink-primary',
  strong: 'font-semibold text-ink-primary',
  muted: 'text-ink-secondary',
  code: 'font-mono text-ink-secondary',
  default: 'font-medium text-ink-primary',
};

const ALIGN_CLASS = { left: 'text-left', center: 'text-center', right: 'text-right' };

export function DataTable({
  columns,
  rows,
  rowKey = (row, i) => row?.id ?? i,
  loading = false,
  skeletonRows = 6,
  emptyMessage = 'No records found.',
  onRowClick,
  minWidth = 760,
  stickyHeader = false,
  className = '',
}) {
  const colCount = columns.length;

  return (
    <div className={`uws-card rounded-none overflow-x-auto w-full ${className}`}>
      <table
        className="uws-table w-full table-fixed text-left border-collapse"
        style={{ minWidth: `${minWidth}px` }}
      >
        <thead className={stickyHeader ? 'sticky top-0 z-10' : ''}>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={ALIGN_CLASS[col.align] || ''}
                style={col.width ? { width: col.width } : undefined}
                title={typeof col.header === 'string' ? col.header : undefined}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: skeletonRows }, (_, i) => (
              <tr key={`skeleton-${i}`} className="animate-pulse">
                {columns.map((col) => (
                  <td key={col.key} className={ALIGN_CLASS[col.align] || ''}>
                    <div className="h-3.5 w-3/4 bg-surface-medium rounded-none inline-block" />
                  </td>
                ))}
              </tr>
            ))
          ) : !rows || rows.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="text-center text-ink-secondary">
                <TableEmptyState message={emptyMessage} />
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={rowKey(row, index)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={onRowClick ? 'cursor-pointer' : ''}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`${ALIGN_CLASS[col.align] || ''} ${col.className || ''}`}
                  >
                    {col.render ? col.render(row, index) : <CellText column={col} row={row} />}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Standard two-line cell: primary value + optional grey secondary line. */
function CellText({ column, row }) {
  const raw = column.value ? column.value(row) : row?.[column.key];
  const primary = raw === null || raw === undefined || raw === '' ? '—' : raw;
  const secondary = column.secondary ? column.secondary(row) : null;
  const variantClass = VARIANT_CLASS[column.variant] || VARIANT_CLASS.default;

  return (
    <>
      <div className={variantClass} title={typeof primary === 'string' ? primary : undefined}>
        {primary}
      </div>
      {secondary !== null && secondary !== undefined && secondary !== '' && (
        <div
          className="text-ink-secondary"
          title={typeof secondary === 'string' ? secondary : undefined}
        >
          {secondary}
        </div>
      )}
    </>
  );
}

export function TableEmptyState({ message = 'No records found.' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-2 whitespace-normal">
      <img
        src={noDataImg}
        alt="No data"
        className="w-72 h-auto select-none pointer-events-none"
        draggable="false"
      />
      <span>{message}</span>
    </div>
  );
}

/** Two-line cell for custom renders: <TableCellText primary="…" secondary="…" variant="mono" /> */
export function TableCellText({ primary, secondary, variant = 'default' }) {
  return (
    <CellText
      column={{ key: '_', variant, value: () => primary, secondary: () => secondary }}
      row={{}}
    />
  );
}

/**
 * Standard Active / Inactive status cell with a switch.
 * `onRequestToggle(nextValue)` should open the confirmation modal (see AGENTS.md).
 */
export function ActiveStatusCell({ active, onRequestToggle, label, onText = 'ACTIVE', offText = 'INACTIVE', neutral = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onRequestToggle?.(!active);
        }}
        className={`relative inline-flex h-6 w-[44px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-state ease-state ${
          active ? 'bg-primary border-primary' : neutral ? 'bg-[#94A3B8] border-[#94A3B8]' : 'bg-[#DC2626] border-[#DC2626]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform duration-state ease-state ${
            active ? 'translate-x-[22px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
      <span
        className={`font-mono text-[11px] font-bold uppercase ${
          neutral ? 'text-ink-secondary' : active ? 'text-[#16A34A]' : 'text-[#DC2626]'
        }`}
      >
        {active ? onText : offText}
      </span>
    </div>
  );
}
