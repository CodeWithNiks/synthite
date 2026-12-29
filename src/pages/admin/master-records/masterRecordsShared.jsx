import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../../components/common/DataTable';
import { Icon } from '../../../components/common/Icon';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { formatDate, formatDateTime } from '../../../utils/dateFormat';
import { VISITS_PATH, visitStatusVariant } from './visitRecordsShared';

export const DRIVERS_PATH = '/admin/master-records/drivers';
export const VEHICLES_PATH = '/admin/master-records/vehicles';

export const statusVariant = visitStatusVariant;

/** Photo + two text lines, sized to fit the fixed 60px table row. */
export function ThumbCell({ src, alt, title, sub, wide = false }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <img
        src={src}
        alt={alt}
        className={`${wide ? 'w-14 h-9' : 'w-9 h-9'} object-cover shrink-0 border border-border-subtle bg-surface-low`}
      />
      <div className="min-w-0">
        <div className="font-semibold text-ink-primary truncate">{title}</div>
        <div className="text-[11.5px] text-ink-secondary truncate">{sub}</div>
      </div>
    </div>
  );
}

export function DetailRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-border-subtle last:border-b-0">
      <dt className="text-label-sm uppercase font-bold text-ink-secondary shrink-0">{label}</dt>
      <dd className="text-body-sm text-ink-primary text-right min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** Collapsible section card (accordion header, open by default). */
export function SectionCard({ icon: IconEl, title, count, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="uws-card rounded-none overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full text-left bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          {IconEl}
          <h2 className="font-display text-title-md font-bold">{title}</h2>
        </div>
        <span className="flex items-center gap-2 font-mono text-mono-sm font-bold text-primary-tint">
          {count}
          <Icon
            name="expand_more"
            size={20}
            className={`text-primary-foreground transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>
      {open && children}
    </section>
  );
}

/** Visit history table, linking each visit's other side (vehicle or driver) to its record. */
export function VisitHistoryTable({ visits, show }) {
  const columns = [
    {
      key: 'txnNumber',
      header: 'Visit ID / Date',
      width: '20%',
      variant: 'id',
      secondary: (v) => formatDateTime(v.date, v.time),
    },
    show === 'vehicle'
      ? {
          key: 'vehicleNumber',
          header: 'Vehicle',
          width: '24%',
          render: (v) => (
            <Link to={`${VEHICLES_PATH}/${v.vehicleId}`} className="block min-w-0">
              <div className="font-mono font-bold text-primary dark:text-primary-tint truncate">{v.vehicleNumber}</div>
              <div className="text-[11.5px] text-ink-secondary truncate">{v.vehicleTypeLabel}</div>
            </Link>
          ),
        }
      : {
          key: 'driverName',
          header: 'Driver',
          width: '24%',
          render: (v) => (
            <Link to={`${DRIVERS_PATH}/${v.driverId}`} className="block min-w-0">
              <div className="font-semibold text-primary dark:text-primary-tint truncate">{v.driverName}</div>
              <div className="text-[11.5px] text-ink-secondary truncate">{v.driverPhone}</div>
            </Link>
          ),
        },
    {
      key: 'operation',
      header: 'Operation / Material',
      width: '26%',
      secondary: (v) => v.material,
    },
    {
      key: 'status',
      header: 'Status',
      width: '20%',
      align: 'center',
      render: (v) => <StatusBadge variant={statusVariant(v.status)}>{v.status}</StatusBadge>,
    },
    {
      key: 'action',
      header: 'Action',
      width: '10%',
      align: 'right',
      render: (v) => (
        <Link
          to={`${VISITS_PATH}/${v.txnNumber}`}
          className="inline-flex items-center justify-center p-1.5 text-primary hover:text-primary-container transition-colors"
          aria-label={`View visit ${v.txnNumber}`}
          title="View Visit Record"
        >
          <Icon name="open_in_new" size={18} />
        </Link>
      ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={visits}
      rowKey={(v) => `${v.txnNumber}-${v.at}`}
      minWidth={640}
      emptyMessage="No visits recorded."
      className="border-0 uws-subtable"
    />
  );
}

export { formatDate };
