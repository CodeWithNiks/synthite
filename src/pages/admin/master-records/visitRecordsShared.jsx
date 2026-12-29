import React from 'react';
import { Icon } from '../../../components/common/Icon';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { formatDateTime, formatTime } from '../../../utils/dateFormat';

export const VISITS_PATH = '/admin/master-records/visits';

export const VISIT_STATUS_OPTIONS = [
  { value: 'REGISTERED', label: 'Registered' },
  { value: 'AWAITING ALLOTMENT', label: 'Awaiting Allotment' },
  { value: 'ALLOTTED', label: 'Allotted' },
  { value: 'SLOT OVERDUE', label: 'Slot Overdue' },
  { value: 'PREMISES', label: 'In Premises' },
  { value: 'BAY IN', label: 'Bay In' },
  { value: 'BAY OUT', label: 'Bay Out' },
  { value: 'COMPLETED', label: 'Completed (awaiting exit)' },
  { value: 'RE-ENTRY', label: 'Re-entry' },
  { value: 'EXITED', label: 'Exited' },
  { value: 'REJECTED', label: 'Rejected' },
];

/** Step state → icon tile colour, pill variant and label. */
export const STEP_STATE = {
  done: { color: '#16A34A', variant: 'success', label: 'Done' },
  rejected: { color: '#DC2626', variant: 'error', label: 'Rejected' },
  in_progress: { color: '#2563EB', variant: 'info', label: 'In Progress' },
  pending: { color: '#94A3B8', variant: 'neutral', label: 'Pending' },
  skipped: { color: '#CBD5E1', variant: 'neutral', label: 'N/A' },
};

export function stepState(step) {
  const meta = STEP_STATE[step.state] || STEP_STATE.pending;
  if (step.state === 'skipped' && /^Not reached/.test(step.note || '')) return { ...meta, label: 'Not Reached' };
  if (step.state === 'done' && step.anomalies?.length) return { ...meta, color: '#EA580C' };
  return meta;
}

export const SEVERITY_VARIANT = { Low: 'warning', Medium: 'orange', High: 'error' };

/** '2h 05m' */
export { formatDuration } from '../../../services/visitJourney';

/** Detail value that may be a stored timestamp ({ at }) or plain text. */
export function detailValue(v) {
  if (v && typeof v === 'object' && v.at) return formatDateTime(v.at);
  return v ?? '—';
}

/** Camera frame shown for an anomaly weighment (same look as the bay operator's capture). */
export function anomalyCapture(capture, at) {
  if (!capture) return '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#0F172A"/><rect x="70" y="58" width="120" height="70" fill="#334155"/><rect x="84" y="44" width="92" height="18" fill="#475569"/><rect x="60" y="36" width="200" height="110" fill="none" stroke="#EF4444" stroke-width="3"/><rect x="60" y="22" width="130" height="16" fill="#EF4444"/><text x="66" y="34" fill="#fff" font-family="monospace" font-size="10" font-weight="bold">ANOMALY DETECTED</text><text x="225" y="98" fill="#E2E8F0" font-family="monospace" font-size="16" font-weight="bold" text-anchor="middle">${Number(capture.kg).toLocaleString('en-IN')} KG</text><text x="10" y="170" fill="#94A3B8" font-family="monospace" font-size="10">${capture.plate} · ${capture.bay} · ${formatTime(at)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function VisitStatusBadge({ status }) {
  return <StatusBadge variant={visitStatusVariant(status)}>{status}</StatusBadge>;
}

const VISIT_STATUS_VARIANT = {
  EXITED: 'success',
  COMPLETED: 'teal',
  'BAY OUT': 'teal',
  'BAY IN': 'primary',
  PREMISES: 'info',
  ALLOTTED: 'purple',
  'RE-ENTRY': 'purple',
  'SLOT OVERDUE': 'orange',
  'AWAITING ALLOTMENT': 'warning',
  REGISTERED: 'neutral',
  REJECTED: 'error',
};
export const visitStatusVariant = (s) => VISIT_STATUS_VARIANT[s] || 'neutral';

/** Button-shaped tab row (same size as every text button: h-9, px-4, 13px). */
export function TabBar({ tabs, value, onChange, tone = 'primary', className = '' }) {
  const activeClass =
    tone === 'yellow'
      ? 'bg-[#FACC15] text-[#0F172A] border-[#FACC15] font-bold'
      : 'bg-white text-primary border-white font-bold';
  const activeCountClass =
    tone === 'yellow'
      ? 'bg-[#0F172A]/15 text-[#0F172A]'
      : 'bg-primary/15 text-primary';

  return (
    <div
      role="tablist"
      className={`flex items-center gap-1.5 p-1.5 bg-primary border-b border-white/15 overflow-x-auto ${className}`}
    >
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={`h-9 px-4 shrink-0 rounded-none text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors border ${
              active
                ? activeClass
                : 'border-transparent text-white/90 hover:bg-white/15 hover:text-white'
            }`}
          >
            {t.icon && <Icon name={t.icon} size={16} />}
            {t.label}
            {t.count !== undefined && (
              <span
                className={`font-mono text-[11px] font-bold px-1.5 leading-5 ${
                  active ? activeCountClass : t.alert ? 'bg-[#DC2626] text-white' : 'bg-white/20 text-white'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Small coloured squares, one per step of each trip (listing "Journey" cell). */
export function JourneyDots({ trips }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {trips.map((tr) => (
        <div key={tr.index} className="flex items-center gap-[2px]">
          {tr.steps.map((s) => {
            const st = stepState(s);
            return (
              <span
                key={s.id}
                title={`${tr.label} · ${s.label}: ${st.label}`}
                className={`block w-[7px] h-[12px] ${s.state === 'skipped' ? 'border border-border-subtle bg-transparent' : ''}`}
                style={s.state === 'skipped' ? undefined : { backgroundColor: st.color }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
