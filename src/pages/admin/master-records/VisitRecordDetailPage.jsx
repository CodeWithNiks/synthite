import React, { createContext, useContext, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { WeighmentSections } from '../../../components/bay-operator/WeighmentSections';
import { DataTable } from '../../../components/common/DataTable';
import { ImagePreviewModal } from '../../../components/common/ImagePreviewModal';
import { Icon } from '../../../components/common/Icon';
import { Navbar } from '../../../components/common/Navbar';
import { InvoiceRefBadges } from '../../../components/common/PoNumberBadge';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { SummaryKpiStrip } from '../../../components/common/SummaryKpiStrip';
import { masterRecordsService } from '../../../services/masterRecordsService';
import { OPERATOR_ROLES } from '../../../services/visitJourney';
import { formatDate, formatDateTime, formatTime } from '../../../utils/dateFormat';
import { formatQuantityKg } from '../../../utils/quantity';
import { DRIVERS_PATH, VEHICLES_PATH } from './masterRecordsShared';
import {
  JourneyDots,
  SEVERITY_VARIANT,
  TabBar,
  VISITS_PATH,
  VisitStatusBadge,
  anomalyCapture,
  detailValue,
  formatDuration,
  stepState,
} from './visitRecordsShared';

const kg = (n) => (n === null || n === undefined ? '—' : `${Number(n).toLocaleString('en-IN')} KG`);
const signedKg = (n) => `${n > 0 ? '+' : ''}${Number(n).toLocaleString('en-IN')} KG`;

/* ------------------------------------------------------------------ */
/* Accordion card: navy header that opens / closes the body             */
/* ------------------------------------------------------------------ */
function Accordion({ icon, title, sub, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="uws-card rounded-none overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon name={icon} size={19} />
          <h2 className="font-display text-title-md font-bold truncate">{title}</h2>
        </span>
        <span className="flex items-center gap-3 shrink-0">
          {sub && <span className="font-mono text-mono-sm font-bold text-primary-tint hidden sm:inline">{sub}</span>}
          <Icon name={open ? 'expand_less' : 'expand_more'} size={22} />
        </span>
      </button>
      {open && children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Journey map: every trip as a row of steps                           */
/* ------------------------------------------------------------------ */
function JourneyMap({ journey }) {
  return (
      <div className="p-4 space-y-4 overflow-x-auto">
        {journey.trips.map((tr) => (
          <div key={tr.index} className="flex items-start gap-3 min-w-[860px]">
            <div className="w-24 shrink-0 pt-1.5">
              <StatusBadge variant={tr.index ? 'purple' : 'primary'}>{tr.label}</StatusBadge>
            </div>
            <ol className="flex-1 flex items-start">
              {tr.steps.map((s, i) => {
                const st = stepState(s);
                const skipped = s.state === 'skipped';
                const next = tr.steps[i + 1];
                const at = s.startedAt;
                return (
                  <li key={s.id} className="flex items-start flex-1 min-w-0 last:flex-none">
                    <div className="flex flex-col items-center w-[92px] shrink-0 text-center" title={s.note || s.label}>
                      <span
                        className={`w-9 h-9 flex items-center justify-center ${
                          skipped ? 'border border-dashed border-border-subtle text-ink-secondary' : 'text-white'
                        }`}
                        style={skipped ? undefined : { backgroundColor: st.color }}
                      >
                        <Icon
                          name={s.state === 'rejected' ? 'block' : s.state === 'in_progress' ? 'progress_activity' : s.icon}
                          size={18}
                        />
                      </span>
                      <span className={`mt-1.5 text-[11.5px] font-semibold leading-tight ${skipped ? 'text-ink-secondary' : 'text-ink-primary'}`}>
                        {s.label}
                      </span>
                      <span className="font-mono text-[11px] text-ink-secondary">
                        {skipped ? st.label : s.state === 'pending' ? 'Pending' : formatTime(at)}
                      </span>
                      {s.anomalies.length > 0 && (
                        <span className="mt-0.5 font-mono text-[10.5px] font-bold text-[#EA580C]">
                          {s.anomalies.length} ANOMAL{s.anomalies.length > 1 ? 'IES' : 'Y'}
                        </span>
                      )}
                    </div>
                    {next && (
                      <span
                        className="flex-1 h-0.5 mt-[17px] min-w-[12px]"
                        style={{
                          backgroundColor:
                            next.state === 'done' || next.state === 'rejected' || next.state === 'in_progress'
                              ? '#16A34A'
                              : '#CBD5E1',
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
  );
}

/* ------------------------------------------------------------------ */
/* Visit, Vehicle & Driver details: one full-width card, three columns  */
/* ------------------------------------------------------------------ */
function ColumnHead({ icon, title, action }) {
  return (
    <div className="h-11 px-4 bg-primary text-primary-foreground border-t border-white/15 flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-label-sm uppercase font-bold">
        <Icon name={icon} size={17} />
        {title}
      </span>
      {action}
    </div>
  );
}

/** Label / value row of the details card: navy label, no divider lines. */
function DetailRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <dt className="text-body-sm font-semibold text-primary dark:text-primary-tint shrink-0">{label}</dt>
      <dd className="text-body-sm text-ink-primary text-right min-w-0 break-words">{children}</dd>
    </div>
  );
}

function OpenLink({ to, label }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-[12px] font-semibold text-primary-tint hover:underline">
      {label}
      <Icon name="open_in_new" size={14} />
    </Link>
  );
}

function VisitColumn({ visit }) {
  const j = visit.journey;
  return (
    <div className="min-w-0">
      <ColumnHead icon="receipt_long" title="Visit Details" />
      <dl className="px-4 py-2">
        <DetailRow label="Visit ID">
          <span className="font-mono font-bold text-primary dark:text-primary-tint">{visit.txnNumber}</span>
        </DetailRow>
        <DetailRow label="Status">
          <VisitStatusBadge status={j.status} />
        </DetailRow>
        <DetailRow label="Operation">{j.operation}</DetailRow>
        <DetailRow label="Transaction Type">{j.transactionTypeLabel}</DetailRow>
        <DetailRow label="Company">{j.companyLabel}</DetailRow>
        <DetailRow label={j.operation === 'Loading' ? 'Customer' : 'Vendor'}>{j.party || '—'}</DetailRow>
        <DetailRow label="Plant">TastePark Plant</DetailRow>
        <DetailRow label="Started">{formatDateTime(j.startedAt)}</DetailRow>
        <DetailRow label="Ended">{j.endedAt ? formatDateTime(j.endedAt) : 'Still in plant'}</DetailRow>
        <DetailRow label="Turnaround">
          <strong className="font-mono">{formatDuration(j.tatMin)}</strong>
        </DetailRow>
        <DetailRow label="Trips">
          {j.tripCount} {j.reentryCount > 0 && <span className="text-ink-secondary">({j.reentryCount} re-entr{j.reentryCount > 1 ? 'ies' : 'y'})</span>}
        </DetailRow>
        {j.rejection && (
          <DetailRow label="Rejected At">
            <span className="font-semibold text-[#DC2626]">
              {j.rejection.stepLabel} · {j.rejection.tripLabel}
            </span>
          </DetailRow>
        )}
      </dl>
    </div>
  );
}

/** Clickable image tile with a small label (same as the Vehicle Entry operator page). */
function ImageTile({ label, src, title, dark = false, onPreview }) {
  return (
    <div className="space-y-1 min-w-0">
      <div className="text-body-sm font-semibold text-primary dark:text-primary-tint truncate">{label}</div>
      <button
        type="button"
        onClick={() => onPreview({ src, title })}
        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
      >
        <img src={src} alt={label} className={`w-full h-20 object-contain border border-border-subtle ${dark ? 'bg-[#0F172A]' : 'bg-surface'}`} />
      </button>
    </div>
  );
}

function VehicleColumn({ visit, onPreview }) {
  const vehicle = masterRecordsService.getVehicleById(visit.vehicleId);
  const j = visit.journey;
  const reg = j.trips[0]?.steps[0];
  const read = (k) => reg?.details.find(([key]) => key === k)?.[1];
  const overridden = String(read('Plate Override') || 'No').startsWith('Yes');
  const ocr = read('Plate OCR (ANPR)') || visit.vehicleNumber;
  const photo = vehicle?.photo;
  const plateImg = captureImage({ kind: 'plate', tag: 'ANPR · ENTRY DESK', big: ocr, foot: visit.vehicleNumber, at: j.startedAt, alert: overridden });
  return (
    <div className="min-w-0">
      <ColumnHead
        icon="local_shipping"
        title="Vehicle Details"
        action={vehicle && <OpenLink to={`${VEHICLES_PATH}/${vehicle.id}`} label="Vehicle Record" />}
      />
      <div className="px-4 py-3 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {photo && <ImageTile label="Vehicle Image" src={photo} title={`Vehicle Image — ${visit.vehicleNumber}`} dark onPreview={onPreview} />}
          <ImageTile label="Number Plate" src={plateImg} title={`Number Plate — ${ocr}`} dark onPreview={onPreview} />
        </div>
        <dl>
          <DetailRow label="Vehicle Number">
            <span className="uws-pill bg-[#FACC15] text-[#0F172A] font-mono">{visit.vehicleNumber}</span>
          </DetailRow>
          <DetailRow label="Vehicle Type">{visit.vehicleTypeLabel || vehicle?.type || '—'}</DetailRow>
          <DetailRow label="Entry Reason">{j.operation}</DetailRow>
          <DetailRow label="Transaction Type">{j.transactionTypeLabel}</DetailRow>
        </dl>
      </div>
    </div>
  );
}

function DriverColumn({ visit, onPreview }) {
  const driver = masterRecordsService.getDriverById(visit.driverId);
  const photo = visit.driverPhoto || driver?.photo;
  return (
    <div className="min-w-0">
      <ColumnHead
        icon="badge"
        title="Driver Details"
        action={driver && <OpenLink to={`${DRIVERS_PATH}/${driver.id}`} label="Driver Record" />}
      />
      <div className="px-4 py-3 space-y-3">
        {photo && (
          <div className="grid grid-cols-2 gap-2">
            <ImageTile label="Driver Photo" src={photo} title={`Driver Photo — ${visit.driverName}`} onPreview={onPreview} />
          </div>
        )}
        <dl>
          <DetailRow label="Driver Name"><span className="font-medium">{visit.driverName}</span></DetailRow>
          <DetailRow label="Phone Number"><span className="font-mono">{visit.driverPhone || driver?.phone || '—'}</span></DetailRow>
          <DetailRow label="Driving License"><span className="font-mono">{visit.driverLicense || driver?.license || '—'}</span></DetailRow>
          <DetailRow label="Local Driver">{(driver ? driver.isLocalDriver : visit.isLocalDriver) ? 'Yes' : 'No'}</DetailRow>
        </dl>
      </div>
    </div>
  );
}

function DetailsCard({ visit }) {
  const [previewImage, setPreviewImage] = useState(null);
  return (
    <Accordion icon="info" title="Visit, Vehicle & Driver Details">
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
        <VisitColumn visit={visit} />
        <VehicleColumn visit={visit} onPreview={setPreviewImage} />
        <DriverColumn visit={visit} onPreview={setPreviewImage} />
      </div>
      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </Accordion>
  );
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                */
/* ------------------------------------------------------------------ */
function Meta({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-[10.5px] uppercase font-bold tracking-wide text-ink-secondary">{label}</div>
      <div className="font-mono text-[12.5px] text-ink-primary truncate">{children}</div>
    </div>
  );
}

function AnomalyItem({ a, showImage = false }) {
  const img = showImage ? anomalyCapture(a.capture, a.at) : '';
  return (
    <div className="border border-border-subtle border-l-4 border-l-[#EA580C] bg-surface-bright p-3.5 flex flex-col sm:flex-row gap-3.5 items-start">
      {img && (
        <img
          src={img}
          alt="Anomaly capture"
          className="w-full sm:w-40 h-24 object-cover shrink-0 border border-border-subtle bg-[#0F172A]"
        />
      )}
      <div className="min-w-0 flex-1 space-y-2 w-full">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="orange">{a.stepLabel || a.role}</StatusBadge>
          <span className="font-semibold text-[13.5px] text-ink-primary">{a.title}</span>
          <span className="ml-auto font-mono text-[11.5px] text-ink-secondary">
            {formatDateTime(a.at)}
          </span>
        </div>
        <p className="text-[12.5px] text-ink-primary">{a.reason}</p>
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-surface-low border border-border-subtle text-ink-secondary font-medium">
            <Icon name="person" size={13} />
            {a.role}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-surface-low border border-border-subtle font-mono text-ink-secondary">
            {a.tripLabel}
          </span>
          {a.resolution && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#16A34A] text-white font-semibold">
              <Icon name="check_circle" size={13} />
              {a.resolution}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Trip step details: what happened at every step of the trip           */
/* ------------------------------------------------------------------ */
const ATTEMPT_VARIANT = {
  ALLOTTED: 'success',
  REALLOTTED: 'purple',
  REJECTED: 'error',
  UNSTABLE: 'warning',
  ACCEPTED: 'success',
  HELD: 'orange',
  CLEARED: 'success',
};

const MICRO_COLUMNS = [
  { key: 'n', header: 'Weight', width: '11%', variant: 'id', value: (w) => `#${w.n}` },
  { key: 'at', header: 'Recorded', width: '15%', variant: 'mono', value: (w) => formatTime(w.at) },
  { key: 'gross', header: 'Gross', width: '14%', variant: 'mono', value: (w) => kg(w.grossKg) },
  { key: 'tare', header: 'Tare', width: '13%', variant: 'mono', value: (w) => kg(w.tareKg) },
  { key: 'net', header: 'Net', width: '14%', variant: 'strong', value: (w) => kg(w.netKg) },
  {
    key: 'status',
    header: 'Screening',
    width: '33%',
    render: (w) => <StatusBadge variant={w.status === 'OK' ? 'success' : 'error'}>{w.status === 'OK' ? 'Screening OK' : 'Anomaly'}</StatusBadge>,
  },
];

const LABEL = 'text-primary dark:text-primary-tint';
const PreviewContext = createContext(() => {});

const xml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Camera / document capture for a step (demo image): a dark camera frame with a tag, the
 * subject (truck, plate, scale, QR, invoice) and the reading, plus plate · place · time.
 */
function captureImage({ kind = 'truck', tag, big = '', foot = '', at, alert = false }) {
  const accent = alert ? '#EF4444' : '#22C55E';
  const subject = {
    truck:
      '<rect x="34" y="66" width="150" height="62" fill="#334155"/><path d="M188 128 V90 h34 l24 24 v14 z" fill="#1E293B"/><rect x="196" y="96" width="20" height="14" fill="#64748B"/><circle cx="66" cy="132" r="12" fill="#020617"/><circle cx="150" cy="132" r="12" fill="#020617"/><circle cx="222" cy="132" r="12" fill="#020617"/>',
    plate: '<rect x="60" y="60" width="200" height="56" fill="#FACC15" stroke="#0F172A" stroke-width="3"/>',
    scale:
      '<rect x="40" y="118" width="240" height="14" fill="#475569"/><rect x="70" y="70" width="70" height="48" fill="#334155"/><rect x="146" y="82" width="58" height="36" fill="#334155"/>',
    qr: Array.from({ length: 36 }, (_, i) => (((i * 7) % 5) % 2 ? '' : `<rect x="${110 + (i % 6) * 16}" y="${40 + Math.floor(i / 6) * 16}" width="14" height="14" fill="#E2E8F0"/>`)).join(''),
    doc:
      '<rect x="105" y="26" width="110" height="132" fill="#F8FAFC"/>' +
      Array.from({ length: 7 }, (_, i) => `<rect x="117" y="${48 + i * 14}" width="${i % 3 ? 86 : 60}" height="5" fill="#CBD5E1"/>`).join(''),
  }[kind];
  const bigText =
    kind === 'plate'
      ? `<text x="160" y="97" fill="#0F172A" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">${xml(big)}</text>`
      : kind === 'doc'
        ? `<text x="160" y="42" fill="#0F172A" font-family="monospace" font-size="9" font-weight="bold" text-anchor="middle">${xml(big)}</text>`
        : big
          ? `<rect x="196" y="30" width="116" height="26" fill="#020617" stroke="${accent}"/><text x="254" y="48" fill="${accent}" font-family="monospace" font-size="13" font-weight="bold" text-anchor="middle">${xml(big)}</text>`
          : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#0F172A"/>${subject}${bigText}<rect x="8" y="8" width="${Math.min(180, 12 + String(tag).length * 6.4)}" height="16" fill="${accent}"/><text x="14" y="20" fill="#fff" font-family="monospace" font-size="10" font-weight="bold">${xml(tag)}</text><circle cx="306" cy="16" r="5" fill="#EF4444"/><text x="10" y="172" fill="#94A3B8" font-family="monospace" font-size="10">${xml(foot)}${at ? ` · ${xml(formatDateTime(at))}` : ''}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function Box({ label, children, tone }) {
  const toneCls =
    tone === 'success'
      ? 'bg-[#16A34A] border-[#16A34A] text-white'
      : tone === 'error'
        ? 'bg-[#DC2626] border-[#DC2626] text-white'
        : tone === 'purple'
          ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
          : tone === 'warning'
            ? 'bg-[#EA580C] border-[#EA580C] text-white'
            : 'bg-surface border-border-subtle';
  const hasSolidTone = tone === 'success' || tone === 'error' || tone === 'purple' || tone === 'warning';
  return (
    <div className={`p-2.5 border min-w-0 ${toneCls}`}>
      <div className={`text-[10px] uppercase font-mono font-bold ${hasSolidTone ? 'text-white/90' : LABEL}`}>{label}</div>
      <div className={`font-mono text-[12.5px] font-bold mt-0.5 break-words ${hasSolidTone ? 'text-white' : 'text-ink-primary'}`}>{children}</div>
    </div>
  );
}

function BoxGrid({ rows, cols = 'grid-cols-2 md:grid-cols-4' }) {
  if (!rows.length) return null;
  return (
    <div className={`grid ${cols} gap-2`}>
      {rows.map(([k, v, tone]) => (
        <Box key={k} label={k} tone={tone}>
          {detailValue(v)}
        </Box>
      ))}
    </div>
  );
}

function SubHead({ children }) {
  return <div className={`text-[11px] uppercase font-bold tracking-wide mb-1.5 ${LABEL}`}>{children}</div>;
}

function ImageStrip({ images }) {
  const preview = useContext(PreviewContext);
  if (!images.length) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {images.map((img) => (
        <button key={img.title} type="button" onClick={() => preview(img)} className="text-left hover:opacity-90 transition-opacity">
          <img src={img.src} alt={img.title} className="w-44 h-24 object-cover bg-[#0F172A] border border-border-subtle" />
          <span className="block mt-1 text-[11px] font-semibold text-ink-secondary w-44 truncate">{img.title}</span>
        </button>
      ))}
    </div>
  );
}

function AttemptList({ title, attempts }) {
  if (!attempts.length) return null;
  return (
    <div className="space-y-1.5">
      <SubHead>{title}</SubHead>
      {attempts.map((a, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 text-[12.5px] p-2 bg-surface border border-border-subtle">
          <StatusBadge variant={ATTEMPT_VARIANT[a.result] || 'neutral'}>{a.result}</StatusBadge>
          <span className="font-semibold">{a.label}</span>
          <span className="font-mono text-ink-secondary">{formatDateTime(a.at)}</span>
          {a.detail && <span className="text-ink-primary">· {a.detail}</span>}
          {a.slot && <span className="text-ink-primary">· slot {formatDateTime(a.slot)}</span>}
        </div>
      ))}
    </div>
  );
}

function RejectionBox({ step }) {
  if (!step.rejection) return null;
  return (
    <div className="bg-[#DC2626] text-white px-3 py-2.5 flex items-start gap-2.5">
      <Icon name="block" size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-[11px] font-bold uppercase tracking-wide">
          {step.key === 'bay' ? 'Material rejected' : step.key === 'gate_exit' ? 'Vehicle detained' : 'Rejected'} · {formatDateTime(step.rejection.at)}
        </div>
        <div className="text-[13px] font-semibold">{step.rejection.reason}</div>
        <div className="text-[11.5px] opacity-90">By {step.operator}</div>
      </div>
    </div>
  );
}

function AnomalyList({ anomalies }) {
  if (!anomalies.length) return null;
  return (
    <div className="space-y-2">
      <SubHead>Anomalies</SubHead>
      {anomalies.map((a) => (
        <AnomalyItem key={a.id} a={a} />
      ))}
    </div>
  );
}

/** Bay micro-weighment in the same layout as the Bay Operation / Micro-Weighment records. */
function MicroWeighments({ step, plate }) {
  const preview = useContext(PreviewContext);
  const b = step.bay;
  const toWeight = (w, title) => ({
    id: w.id,
    index: w.index,
    time: w.at,
    anomalyDetected: w.status === 'ANOMALY',
    anomalyReason: w.reason,
    grossWeightKg: w.grossKg,
    totalTareKg: w.tareKg,
    netWeightKg: w.netKg,
    containers: w.containers,
    pallets: w.pallets,
    imageDataUrl: captureImage({
      kind: 'scale',
      tag: w.status === 'ANOMALY' ? 'ANOMALY DETECTED' : `${b.microStation} · ${title}`,
      big: `${Number(w.grossKg).toFixed(1)} KG`,
      foot: `${plate} · ${b.code}`,
      at: w.at,
      alert: w.status === 'ANOMALY',
    }),
  });
  const record = {
    operationType: 'unloading',
    status: step.state === 'in_progress' && !b.micro.length ? 'BAY IN' : '',
    weights: b.micro.map((w) => toWeight(w, `WEIGHT ${w.index}`)),
    totalGrossKg: b.micro.reduce((n, w) => n + w.grossKg, 0),
    totalTareKg: b.micro.reduce((n, w) => n + w.tareKg, 0),
    totalNetKg: b.micro.reduce((n, w) => n + w.netKg, 0),
    anomalyWeighments: (b.anomalyWeighments || []).map((g) => ({
      id: g.id,
      run: g.run,
      anomalyIndex: g.anomalyIndex,
      weights: g.weights.map((w) => toWeight(w, `RUN ${g.run} · WEIGHT ${w.index}`)),
    })),
  };
  return (
    <div className="space-y-3">
      <WeighmentSections record={record} setPreviewImage={preview} />
    </div>
  );
}

const pickDetails = (step, keys) => step.details.filter(([k]) => keys.includes(k));

/** Invoice Details block (same fields as the Vehicle Entry details page), one card per invoice. */
/** Label / value row like the Vehicle Entry operator page (navy label, no lines). */
function OpRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className={`font-semibold ${LABEL} shrink-0`}>{label}</dt>
      <dd className="text-ink-primary font-medium text-right min-w-0 break-words">{children}</dd>
    </div>
  );
}

function PanelHead({ icon, title, right }) {
  return (
    <div className="h-11 px-3 bg-primary text-primary-foreground flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-label-sm uppercase font-bold">
        <Icon name={icon} size={16} />
        {title}
      </span>
      {right}
    </div>
  );
}

/**
 * Vehicle Registration / Re-entry, laid out like the Vehicle Entry operator's detail page:
 * vehicle & driver details on the left, the invoices captured at this entry on the right.
 */
function RegistrationDetails({ step, trip, visit, journey }) {
  const preview = useContext(PreviewContext);
  const read = (k) => step.details.find(([key]) => key === k)?.[1];
  const reentry = step.key === 'reentry';
  const plateOverride = String(read('Plate Override') || 'No').startsWith('Yes');
  const ocr = read('Plate OCR (ANPR)') || visit.vehicleNumber;
  const invoiceOcrFailed = String(read('Invoice OCR') || '').startsWith('Failed');
  const manualInvoice = journey.transactionType !== 'courier' && journey.transactionType !== 'no_weighment';
  const [closed, setClosed] = useState(() => new Set());
  const toggle = (key) =>
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
      <div className="lg:col-span-5 border border-border-subtle bg-surface-bright">
        <PanelHead
          icon="directions_car"
          title="Vehicle & Driver Details"
          right={<span className="uws-pill bg-[#FACC15] text-[#0F172A] font-mono">{visit.vehicleNumber}</span>}
        />
        <div className="p-3 space-y-3.5 text-body-sm">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className={`font-semibold ${LABEL}`}>Entry Type</span>
              <StatusBadge variant={reentry ? 'purple' : 'success'}>{reentry ? `Re-entry ${read('Re-entry No') || trip.index}` : 'Entry'}</StatusBadge>
            </div>
            <OpRow label="Vehicle Entry Time"><span className="font-mono">{formatDateTime(step.startedAt)}</span></OpRow>
            {reentry && <OpRow label="Previous Trip">Trip {trip.index}</OpRow>}
          </div>

          <div className="space-y-2">
            <div className={`text-label-sm uppercase font-bold ${LABEL}`}>Vehicle Details</div>
            <dl className="space-y-2">
              <OpRow label="Vehicle Number"><span className="font-mono font-semibold">{visit.vehicleNumber}</span></OpRow>
              <OpRow label="Source">
                <span className={`font-mono font-semibold ${plateOverride ? 'text-[#DC2626]' : LABEL}`}>{plateOverride ? 'Manual Override' : 'OCR Scanned'}</span>
              </OpRow>
              {plateOverride && (
                <>
                  <OpRow label="OCR Scanned"><span className="font-mono text-ink-secondary">{ocr}</span></OpRow>
                  <OpRow label="Override Reason">{read('Plate Override Reason') || '—'}</OpRow>
                  <OpRow label="Override Approved By">{read('Plate Override Approved By') || '—'}</OpRow>
                </>
              )}
              <OpRow label="Vehicle Type">{visit.vehicleTypeLabel}</OpRow>
              <OpRow label="Entry Reason">{journey.operation}</OpRow>
              <OpRow label="Transaction Type">{journey.transactionTypeLabel}</OpRow>
            </dl>
          </div>

          <div className="space-y-2">
            <div className={`text-label-sm uppercase font-bold ${LABEL}`}>Driver Details</div>
            <dl className="space-y-2">
              <OpRow label="Driver Name">{visit.driverName}</OpRow>
              <OpRow label="Phone Number"><span className="font-mono">{visit.driverPhone || '—'}</span></OpRow>
              <OpRow label="Driving License"><span className="font-mono">{visit.driverLicense || '—'}</span></OpRow>
              <OpRow label="Local Driver">{visit.isLocalDriver ? 'Yes' : 'No'}</OpRow>
              <OpRow label="Driver Photo">{read('Driver Photo') || 'Captured'}</OpRow>
            </dl>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 border border-border-subtle bg-surface-bright">
        <PanelHead
          icon="receipt_long"
          title={`Invoice Details · ${trip.invoices.length}`}
          right={<span className="font-mono text-[11px] font-bold text-primary-tint">{reentry ? `RE-ENTRY ${trip.index}` : 'ENTRY'}</span>}
        />
        <div className="p-3 space-y-3">
          {trip.invoices.map((inv, i) => {
            const manual = manualInvoice && invoiceOcrFailed;
            const bill = captureImage({ kind: 'doc', tag: 'INVOICE SCAN', big: inv.invoiceNumber, foot: `${inv.poNumber} · ${inv.materialName}`, at: step.startedAt, alert: manual });
            return (
              <div key={inv.invoiceNumber} className="border border-border-subtle bg-surface">
                <button
                  type="button"
                  onClick={() => toggle(inv.invoiceNumber)}
                  aria-expanded={!closed.has(inv.invoiceNumber)}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left bg-[#334155] dark:bg-[#0F766E] text-white"
                >
                  <span className="flex flex-wrap items-center gap-3 min-w-0">
                    <span className="font-mono text-mono-md font-bold text-[#FACC15]">INVOICE #{i + 1}</span>
                    <InvoiceRefBadges invoice={inv} />
                    <span className="text-body-sm font-bold text-white">{inv.materialName}</span>
                  </span>
                  <Icon
                    name="expand_more"
                    size={20}
                    className={`text-white/85 shrink-0 transition-transform ${closed.has(inv.invoiceNumber) ? '' : 'rotate-180'}`}
                  />
                </button>
                {!closed.has(inv.invoiceNumber) && (
                <div className="p-3 flex flex-col sm:flex-row gap-3 border-t border-border-subtle">
                  <dl className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                    {[
                      ['PO Number', <span className="font-mono font-semibold">{inv.poNumber}</span>],
                      ['Invoice Number', <span className="font-mono font-semibold">{inv.invoiceNumber}</span>],
                      ['Serving Company', inv.companyLabel || journey.companyLabel],
                      [journey.operation === 'Loading' ? 'Customer' : 'Vendor Company', inv.outsideCompany || journey.party || '—'],
                      ['Material', inv.materialName],
                      ['Quantity', <span className="font-mono">{formatQuantityKg(inv.quantity, inv.unit)}</span>],
                      ['Bay', inv.bayId || '—'],
                      ...(manualInvoice
                        ? [['Source', <span className={`font-mono font-semibold ${manual ? 'text-[#DC2626]' : LABEL}`}>{manual ? 'Manual Override' : 'OCR Scanned'}</span>]]
                        : []),
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt className={`font-semibold ${LABEL}`}>{k}</dt>
                        <dd className="text-ink-primary font-medium mt-0.5">{v}</dd>
                      </div>
                    ))}
                    {manual && (
                      <div className="sm:col-span-2 p-2.5 border border-border-subtle bg-surface-low space-y-1">
                        <div className={`text-label-sm uppercase font-bold ${LABEL}`}>OCR Scanned Invoice</div>
                        <div><span className="text-ink-secondary">Result: </span><span className="font-medium">Could not be read</span></div>
                        <div><span className="text-ink-secondary">Override Reason: </span><span className="font-medium">Invoice image unreadable — details entered manually</span></div>
                      </div>
                    )}
                  </dl>
                  <div className="shrink-0">
                    <div className={`text-body-sm font-semibold ${LABEL} mb-1`}>Bill Image</div>
                    <button type="button" onClick={() => preview({ src: bill, title: `Bill Image — Invoice #${i + 1}` })} className="block hover:opacity-90 transition-opacity">
                      <img src={bill} alt={`Bill ${i + 1}`} className="w-40 h-24 object-cover border border-border-subtle bg-[#0F172A]" />
                    </button>
                  </div>
                </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * One trip → its steps in order, each with the same fields the operator's own detail page
 * shows. A bay operation is shown as QR scan, bay operation and micro-weighment.
 */
/** Override, reason and approver boxes — always shown so every step lists its override fields. */
function overrideBoxes(yes, reason, by) {
  return [
    ['Override', yes ? 'Yes' : 'No', yes ? 'error' : undefined],
    ['Override Reason', yes ? reason || '—' : '—'],
    ['Override Approved By', yes ? by || '—' : '—'],
  ];
}
/** Splits a "Yes — reason" detail value. */
function splitOverride(value) {
  const v = String(value || 'No');
  return { yes: v.startsWith('Yes'), reason: v.split(' — ').slice(1).join(' — ') };
}

function AllocationHistorySection({ step, hasSpecialMicro, allottedBay }) {
  const [open, setOpen] = useState(true);
  const historyItems = (step.attempts || [])
    .map((a, idx) => ({
      id: `att-${idx}`,
      at: a.at,
      status: a.result || 'ALLOTTED',
      action: a.label,
      bay: a.detail || allottedBay || '—',
      slot: a.slot,
      note: a.note || (a.result === 'REJECTED' ? a.detail : ''),
    }))
    .sort((a, b) => new Date(a.at || 0).getTime() - new Date(b.at || 0).getTime());

  const statusPillCls = (status) => {
    if (status === 'ALLOTTED') return 'bg-[#2563EB] text-white border-[#2563EB]';
    if (status === 'SLOT OVERDUE') return 'bg-[#EA580C] text-white border-[#EA580C]';
    if (status === 'REALLOTTED') return 'bg-[#7C3AED] text-white border-[#7C3AED]';
    if (status === 'REJECTED') return 'bg-[#DC2626] text-white border-[#DC2626]';
    return 'bg-[#475569] text-white border-[#475569]';
  };

  return (
    <div className="border border-border-subtle bg-surface-bright">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full bg-primary text-primary-foreground px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#164A8E] transition-colors"
      >
        <span className="flex items-center gap-2 text-label-sm uppercase font-bold">
          <Icon name="history" size={17} />
          Allocation History
        </span>
        <Icon
          name="expand_more"
          size={19}
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="p-3 space-y-2">
          {historyItems.length === 0 ? (
            <div className="p-4 text-center border border-border-subtle bg-surface text-body-sm text-ink-secondary">
              No bay allocation history recorded.
            </div>
          ) : (
            historyItems.map((item) => (
              <div
                key={item.id}
                className="p-3 border border-border-subtle bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`uws-pill inline-flex items-center border font-mono ${statusPillCls(item.status)}`}>
                      {item.status}
                    </span>
                    <span className="font-semibold text-body-sm text-ink-primary">{item.action}</span>
                    {hasSpecialMicro && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-secondary-container text-primary border border-primary/20">
                        MICRO-WEIGHMENT
                      </span>
                    )}
                  </div>
                  <div className="text-body-sm text-ink-primary font-mono">
                    {item.bay}
                    {item.slot ? ` · Slot: ${formatDateTime(item.slot)}` : ''}
                  </div>
                  {item.note && <div className="text-[12px] text-ink-secondary">{item.note}</div>}
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="font-mono text-[11.5px] text-ink-primary font-medium">
                    {item.at ? formatDateTime(item.at) : '—'}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    By {step.operator || 'Bay Allocator'} ({step.operatorId || 'BAY-201'})
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function stepEntries(trip, visit, journey) {
  const plate = visit.vehicleNumber;
  const vehiclePhoto = masterRecordsService.getVehicleById(visit.vehicleId)?.photo;
  const out = [];
  const time = (v) => (v ? formatDateTime(v) : '—');
  trip.steps.forEach((step) => {
    const base = { step, state: step.state };
    const read = (k) => step.details.find(([key]) => key === k)?.[1];
    const decisionTone = (v) => (/Reject|Detain/.test(String(v)) ? 'error' : 'success');

    if (step.key === 'bay' && step.bay) {
      const b = step.bay;
      const inv = trip.invoices.find((x) => x.invoiceNumber === b.invoiceNumber) || {};
      out.push({
        ...base,
        id: `${step.id}-qr`,
        icon: 'qr_code_scanner',
        title: `QR Scan · ${b.code}`,
        time: b.qr.at,
        state: step.state === 'pending' ? 'pending' : 'done',
        showRejection: false,
        anomalies: step.anomalies.filter((a) => a.role === 'Bay QR Scanner'),
        images: [
          { src: captureImage({ kind: 'qr', tag: `${b.qr.device} · ${b.qr.method.toUpperCase()}`, foot: `${plate} · ${b.code}`, at: b.qr.at, alert: b.qr.method !== 'QR Scan' }), title: 'QR scan' },
          { src: captureImage({ kind: 'truck', tag: `BAY CAMERA · ${b.code}`, big: plate, foot: `${plate} · ${b.code}`, at: b.qr.at }), title: 'Vehicle at the bay' },
        ],
        boxes: [
          ['Vehicle Number', plate],
          ['Bay', `${b.code} — ${b.name}`],
          ['Scan Time', time(b.qr.at)],
          ['Scan Method', b.qr.method, b.qr.method === 'QR Scan' ? 'success' : 'error'],
          ...overrideBoxes(b.qr.method !== 'QR Scan', b.qr.reason, b.qr.approvedBy),
          ['Wrong Bay', b.qr.wrongBay || 'No'],
          ['Invoice', b.invoiceNumber],
          ['Bay Action', 'Bay In'],
          ['Operator ID', b.qr.operatorId || 'BQR-701'],
          ['Operator Name', b.qr.operator || 'Sanal P'],
        ],
      });
      out.push({
        ...base,
        id: `${step.id}-bay`,
        icon: 'warehouse',
        title: `${step.label} · ${b.code}`,
        time: b.bayIn,
        anomalies: step.anomalies.filter((a) => a.role === 'Bay Operator'),
        images: [{ src: captureImage({ kind: 'truck', tag: `${b.code} · ${journey.operation.toUpperCase()}`, big: kg(b.loadKg), foot: `${plate} · ${b.code}`, at: b.bayIn, alert: step.state === 'rejected' }), title: 'Bay operation' }],
        boxes: [
          ['Vehicle Type', visit.vehicleTypeLabel],
          ['Operation Type', journey.operation],
          ['Special Micro-Weighment', 'No'],
          ['Allotted Bay', `${b.code} — ${b.name}`],
          ['Date', formatDate(b.bayIn)],
          ['Started Time', formatTime(b.bayIn)],
          ['Completed Time', b.bayOut ? formatTime(b.bayOut) : 'At bay'],
          ['Time at Bay', step.endedAt ? formatDuration(step.durMin) : 'In progress'],
          ['Current Invoice', b.invoiceNumber],
          ['Serving Company', inv.companyLabel || journey.companyLabel],
          ['Vendor Company', inv.outsideCompany || journey.party || '—'],
          ['Material', b.material],
          ['Quantity', inv.quantity ? formatQuantityKg(inv.quantity, inv.unit) : '—'],
          ['Loaded / Unloaded', kg(b.loadKg)],
          ['Operator ID', step.operatorId || 'BOP-801'],
          ['Operator Name', step.operator || 'Vikram Nair'],
          ...pickDetails(step, ['Decision']).map(([k, v]) => [k, v, decisionTone(v)]),
        ],
      });
      out.push({
        ...base,
        id: `${step.id}-micro`,
        icon: 'monitor_weight',
        title: `Micro-Weighment · ${b.code}`,
        time: (b.anomalyWeighments?.[0]?.weights[0] || b.micro[0])?.at || null,
        showRejection: false,
        hideAnomalyList: true,
        anomalies: step.anomalies.filter((a) => a.role === 'Micro-Weighment Operator'),
        images: [],
        boxes: [
          ['Operator ID', b.microOperatorId || 'MWO-851'],
          ['Operator Name', b.microOperator || 'Sneha K'],
        ],
        extra: () => <MicroWeighments step={step} plate={plate} />,
      });
      return;
    }

    let images = [];
    let boxes = [];
    let attemptsTitle = '';
    let extra = null;

    if (step.key === 'registration' || step.key === 'reentry') {
      const override = String(read('Plate Override') || 'No');
      if (step.startedAt) {
        if (vehiclePhoto) images.push({ src: vehiclePhoto, title: 'Vehicle' });
        images.push({ src: captureImage({ kind: 'plate', tag: 'ANPR · ENTRY DESK', big: read('Plate OCR (ANPR)') || plate, foot: plate, at: step.startedAt, alert: override.startsWith('Yes') }), title: 'Cropped number plate' });
        if (visit.driverPhoto) images.push({ src: visit.driverPhoto, title: 'Driver photo' });
      }
      boxes = [
        ['Vehicle Number', plate],
        ['Entry Type', step.key === 'reentry' ? `Re-entry ${read('Re-entry No') || trip.index}` : 'Entry'],
        ['Registered At', time(step.startedAt)],
        ['Operator ID', step.operatorId || 'UWS-1042'],
        ['Operator Name', step.operator || 'Anil Kumar'],
        ['Plate Override', override.startsWith('Yes') ? 'Yes' : 'No', override.startsWith('Yes') ? 'error' : undefined],
        ['Invoices', String(trip.invoices.length)],
      ];
      extra = () => <RegistrationDetails step={step} trip={trip} visit={visit} journey={journey} />;
    } else if (step.key === 'allocation') {
      const allottedBay = read('Allotted Bay') || read('Requested Bay') || '—';
      const hasSpecialMicro =
        trip.steps.some((st) => st.key === 'bay' && st.bay?.micro?.length) ||
        Boolean(trip.invoices?.some((inv) => inv.microWeighment));
      const reallotCount = Number(read('Re-allotments') || 0);
      const overdueCount = Math.max(
        reallotCount,
        (step.attempts || []).filter((a) => a.result === 'SLOT OVERDUE' || a.result === 'REALLOTTED').length
      );
      const hasOverdue = overdueCount > 0;
      boxes = [
        ['Allotted Bay', allottedBay],
        ['Slot', read('Slot') || '—'],
        ['Re-allotments', String(reallotCount)],
        ['Slot Overdue', hasOverdue ? 'Yes' : 'No', hasOverdue ? 'warning' : undefined],
        ['Slot Overdue Count', String(overdueCount)],
        ['Special Micro-Weighment', hasSpecialMicro ? 'Yes' : 'No', hasSpecialMicro ? 'purple' : undefined],
        ['Allotted At', time(step.endedAt)],
        ['Operator ID', step.operatorId || 'BAY-201'],
        ['Operator Name', step.operator || 'Priya Menon'],
        ['Transaction Type', journey.transactionTypeLabel],
        ...pickDetails(step, ['Decision']).map(([k, v]) => [k, v, decisionTone(v)]),
      ];
      extra = () => (
        <AllocationHistorySection
          step={step}
          hasSpecialMicro={hasSpecialMicro}
          allottedBay={allottedBay}
        />
      );
    } else if (step.key === 'gate_entry' || step.key === 'gate_exit') {
      const entry = step.key === 'gate_entry';
      const anpr = String(read(entry ? 'Gate ANPR' : 'Exit ANPR') || '');
      const ocr = anpr.startsWith('Read') ? anpr.split(' ')[1] : plate;
      if (step.startedAt) {
        images.push({ src: captureImage({ kind: 'truck', tag: `ANPR · ${String(step.location).toUpperCase()}`, big: ocr, foot: `${plate} · ${step.location}`, at: step.startedAt, alert: anpr.startsWith('Read') }), title: 'ANPR full vehicle' });
        images.push({ src: captureImage({ kind: 'plate', tag: `CROPPED PLATE · ${String(step.location).toUpperCase()}`, big: ocr, foot: plate, at: step.startedAt, alert: anpr.startsWith('Read') }), title: 'Cropped number plate' });
      }
      const decision = read('Decision');
      boxes = entry
        ? [
            ['Vehicle Number', plate],
            ['OCR Scanned', ocr],
            ['Source', anpr.startsWith('Read') ? 'Manual (verified)' : 'ANPR'],
            ['Gate', step.location],
            ['First Scan Time', time(step.startedAt)],
            ['First Entry Time', time(step.endedAt)],
            ['Allotted Slot', read('Allotted Slot') || '—'],
            ...(() => {
              const o = splitOverride(read('Override'));
              return overrideBoxes(o.yes, o.reason, read('Override Approved By'));
            })(),
            ['Entry Status', decision || '—', decision ? decisionTone(decision) : undefined],
          ]
        : [
            ['Vehicle Number', plate],
            ['OCR Scanned', ocr],
            ['Source', 'ANPR'],
            ['Gate', step.location],
            ['Exit Gate Time', time(step.endedAt)],
            ['Weighment Slip', read('Weighment Slip') || '—'],
            ['Re-entry', read('Re-entry') || 'No'],
            ...(() => {
              const o = splitOverride(read('Override'));
              return overrideBoxes(o.yes, o.reason, read('Override Approved By'));
            })(),
            ['Exit Status', decision || '—', decision ? decisionTone(decision) : undefined],
          ];
      attemptsTitle = 'Exit Checks';
    } else if (step.key === 'weigh_in' || step.key === 'weigh_out') {
      const wb = String(step.location || '').replace('Weighbridge ', '');
      const wbCode = `KAD-01-${wb.replace('-', '')}`;
      const camWb = wb.replace('-', '');
      const weight = read('Captured') || '—';
      const cabin = read('Driver Out of Cabin');
      if (step.startedAt && !step.carried) {
        images.push(
          { src: captureImage({ kind: 'truck', tag: `CAM-ANPR-${camWb}`, big: plate, foot: `${plate} · ${wbCode}`, at: step.startedAt }), title: `ANPR Full Vehicle (CAM-ANPR-${camWb})` },
          { src: captureImage({ kind: 'plate', tag: 'CROPPED NUMBER PLATE', big: plate, foot: wbCode, at: step.startedAt }), title: 'Cropped Number Plate' },
          { src: captureImage({ kind: 'scale', tag: `CAM-OBJ-${camWb}`, big: weight, foot: `${plate} · ${wbCode}`, at: step.startedAt }), title: `Weigh Object Camera (CAM-OBJ-${camWb})` },
          { src: captureImage({ kind: 'truck', tag: `CAM-CAB-${camWb}`, big: cabin && cabin !== 'Verified' ? 'DRIVER IN CABIN' : 'CABIN EMPTY', foot: `${plate} · ${wbCode}`, at: step.startedAt, alert: Boolean(cabin && cabin !== 'Verified') }), title: `Cabin Person Camera (CAM-CAB-${camWb})` }
        );
      }
      boxes = [
        ['Vehicle Number', plate],
        ['Weighbridge', wbCode],
        ['Weighment', step.key === 'weigh_in' ? 'Initial' : 'Final'],
        ['Weight Type', read('Weight Type') || '—'],
        ['Weight', weight],
        ['Slip No', read('Slip No') || '—'],
        ['Weighed At', time(step.startedAt)],
        ['Status', step.state === 'rejected' ? 'FAIL' : 'SUCCESS', step.state === 'rejected' ? 'error' : 'success'],
      ];
      if (step.carried) boxes.push(['Source', read('Source') || '—']);
      {
        const o = splitOverride(read('Override'));
        boxes.push(...overrideBoxes(o.yes, o.reason, read('Override Approved By')));
      }
      if (cabin) boxes.push(['Driver Out of Cabin', cabin, cabin === 'Verified' ? undefined : 'error']);
      if (step.weights) {
        boxes.push(
          ['Initial Weight', kg(step.weights.firstKg)],
          ['Net Weight', kg(step.weights.netKg)],
          ['Invoice Qty', `${kg(step.weights.declaredKg)} ± ${step.weights.toleranceKg}`],
          ['Variance', signedKg(step.weights.varianceKg), step.weights.ok ? 'success' : 'error']
        );
      }
      attemptsTitle = 'Readings';
    }

    if (!boxes.some(([k]) => k === 'Operator ID')) {
      const defOps = {
        gate_entry: ['GATE-501', 'Rajan K'],
        gate_exit: ['EXIT-601', 'Babu V'],
        weigh_in: ['WBR-401', 'Midhun Raj'],
        weigh_out: ['WBR-401', 'Midhun Raj'],
      };
      const [defId, defName] = defOps[step.key] || ['OP-001', 'Operator'];
      boxes.push(
        ['Operator ID', step.operatorId || defId],
        ['Operator Name', step.operator || defName]
      );
    }

    out.push({
      ...base,
      id: step.id,
      icon: step.icon,
      title: step.label,
      time: step.startedAt,
      anomalies: step.key === 'allocation' || step.key === 'gate_exit' ? [] : step.anomalies,
      hideAnomalyList: step.key === 'allocation' || step.key === 'gate_exit',
      images,
      boxes,
      attempts: step.key === 'allocation' ? [] : step.attempts,
      attemptsTitle,
      extra,
    });
  });
  const weighOutIdx = out.findIndex((e) => e.step.key === 'weigh_out');
  const gateExitIdx = out.findIndex((e) => e.step.key === 'gate_exit');
  if (weighOutIdx !== -1 && gateExitIdx > weighOutIdx) {
    const [gateExitEntry] = out.splice(gateExitIdx, 1);
    out.splice(weighOutIdx, 0, gateExitEntry);
  }
  return out;
}

function StepCard({ entry, open, onToggle }) {
  const { step, state } = entry;
  const skipped = state === 'skipped';
  const pending = state === 'pending';
  const st = stepState({ ...step, state });
  return (
    <div className="border border-border-subtle bg-surface-bright min-w-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left bg-[#334155] dark:bg-[#0F766E] text-white ${
          open ? 'border-b border-border-subtle' : ''
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon name={entry.icon} size={18} className="text-white/90 shrink-0" />
          <span className="font-semibold text-[14px] text-white truncate">{entry.title}</span>
          {!skipped && !pending && (
            <span className="font-mono text-[11.5px] text-white/80 truncate">{entry.time ? formatDateTime(entry.time) : ''}</span>
          )}
        </span>
        <span className="flex items-center gap-2 shrink-0">
          <Icon name="expand_more" size={20} className={`text-white/85 transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div className="p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-subtle">
            <span className="text-label-sm uppercase font-bold text-ink-secondary">Step Status</span>
            <span className="flex items-center gap-2">
              {entry.anomalies.length > 0 && <StatusBadge variant="orange">{`Anomaly ×${entry.anomalies.length}`}</StatusBadge>}
              <StatusBadge variant={skipped ? 'neutral' : st.variant}>{skipped ? 'Not Required' : pending ? 'Pending' : st.label}</StatusBadge>
            </span>
          </div>
          {skipped ? (
            <p className="text-[12.5px] text-ink-secondary">{step.note}</p>
          ) : pending ? (
            <p className="text-[12.5px] text-ink-secondary">
              Not started yet{step.plannedAt ? ` · expected around ${formatTime(step.plannedAt)}` : ''}.
            </p>
          ) : (
            <>
              <ImageStrip images={entry.images} />
              <BoxGrid rows={entry.boxes} />
              {entry.attempts && <AttemptList title={entry.attemptsTitle} attempts={entry.attempts} />}
              {entry.extra && entry.extra()}
              {entry.showRejection !== false && <RejectionBox step={step} />}
              {step.note && !entry.extra && (
                <p className="flex items-center gap-1.5 text-[12.5px] text-ink-secondary">
                  <Icon name="info" size={15} />
                  {step.note}
                </p>
              )}
              {!entry.hideAnomalyList && <AnomalyList anomalies={entry.anomalies} />}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Right panel: Trips (trip-wise entry / exit / re-entry, invoices,     */
/* materials and weighments, with a summary of every entry)             */
/* ------------------------------------------------------------------ */
function tripSummary(tr, journey) {
  const find = (key) => tr.steps.find((s) => s.key === key && s.state !== 'skipped');
  const reg = tr.steps[0];
  const entry = find('gate_entry');
  const exit = find('gate_exit');
  const weighIn = find('weigh_in');
  const weighOut = tr.steps.find((s) => s.key === 'weigh_out' && s.weights);
  const rejected = tr.steps.find((s) => s.state === 'rejected');
  const reentry = exit?.state === 'done' && exit.details.some(([k, v]) => k === 'Re-entry' && v === 'Approved');
  const anomalies = tr.steps.reduce((n, s) => n + s.anomalies.length, 0);
  const micro = tr.steps.reduce((n, s) => n + (s.bay?.micro.length || 0), 0);
  let result;
  if (rejected) result = { label: 'Rejected', variant: 'error' };
  else if (reentry) result = { label: 'Re-entry', variant: 'purple' };
  else if (exit?.state === 'done') result = { label: 'Exited', variant: 'success' };
  else result = { label: 'In Plant', variant: 'info' };
  const started = reg?.startedAt;
  const ended = exit?.state === 'done' ? exit.endedAt : rejected && !exit?.endedAt ? rejected.rejection.at : null;
  const minutes = started ? Math.round(((ended ? new Date(ended) : new Date()) - new Date(started)) / 60000) : null;
  const invoices = tr.invoices.map((inv) => {
    const bayStep = tr.steps.find((s) => s.bay && s.bay.invoiceNumber === inv.invoiceNumber);
    let bayStatus;
    if (journey.transactionType === 'courier') bayStatus = { label: 'Handed Over', variant: 'teal' };
    else if (!bayStep) bayStatus = { label: 'Not Reached', variant: 'neutral' };
    else if (bayStep.state === 'rejected') bayStatus = { label: 'Rejected', variant: 'error' };
    else if (bayStep.state === 'done') bayStatus = { label: journey.operation === 'Loading' ? 'Loaded' : 'Unloaded', variant: 'success' };
    else if (bayStep.state === 'in_progress') bayStatus = { label: 'At Bay', variant: 'info' };
    else bayStatus = { label: 'Pending', variant: 'neutral' };
    return { ...inv, bayStep, bayStatus };
  });
  return { tr, reg, entry, exit, weighIn, weighOut, rejected, reentry, anomalies, micro, result, started, ended, minutes, invoices };
}

function TripSummaryCard({ journey, trips, selected, onSelect }) {
  const [previewImage, setPreviewImage] = useState(null);
  const columns = [
    {
      key: 'trip',
      header: 'Trip',
      width: '12%',
      render: (t) => (
        <div className="min-w-0">
          <StatusBadge variant={t.tr.index === selected ? 'primary' : 'neutral'}>{t.tr.label}</StatusBadge>
          <div className="mt-1.5">
            <JourneyDots trips={[t.tr]} />
          </div>
        </div>
      ),
    },
    {
      key: 'entry',
      header: 'Gate Entry',
      width: '13%',
      variant: 'mono',
      value: (t) => (t.entry?.startedAt ? formatTime(t.entry.startedAt) : t.entry ? 'Pending' : 'Not entered'),
      secondary: (t) => (t.entry?.startedAt ? formatDate(t.entry.startedAt) : ''),
    },
    {
      key: 'exit',
      header: 'Gate Exit',
      width: '13%',
      variant: 'mono',
      value: (t) => (t.exit?.endedAt ? formatTime(t.exit.endedAt) : t.exit?.state === 'rejected' ? 'Detained' : t.exit ? 'Pending' : '—'),
      secondary: (t) => (t.exit?.endedAt ? formatDate(t.exit.endedAt) : ''),
    },
    { key: 'time', header: 'Time', width: '9%', variant: 'mono', value: (t) => formatDuration(t.minutes) },
    {
      key: 'invoices',
      header: 'Invoice / Material',
      width: '19%',
      render: (t) => {
        const firstInv = t.invoices[0];
        const materials = [...new Set(t.invoices.map((i) => i.materialName))].join(', ') || '—';
        if (!firstInv) return <span className="text-ink-secondary">—</span>;
        const billSrc =
          firstInv.billImageDataUrl ||
          captureImage({
            kind: 'doc',
            tag: 'INVOICE SCAN',
            big: firstInv.invoiceNumber,
            foot: materials,
            at: t.started,
          });
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewImage({
                  src: billSrc,
                  title: `Invoice ${firstInv.invoiceNumber} — ${materials}`,
                });
              }}
              title="Click to view invoice image"
              className="shrink-0 border border-border-subtle hover:border-primary transition-colors cursor-pointer"
            >
              <img src={billSrc} alt={firstInv.invoiceNumber} className="w-11 h-8 object-cover block" />
            </button>
            <div className="min-w-0">
              <div className="font-medium text-ink-primary truncate" title={materials}>
                {materials}
              </div>
              <div className="font-mono text-[11.5px] text-ink-secondary truncate">
                {firstInv.invoiceNumber}
                {t.invoices.length > 1 ? ` +${t.invoices.length - 1}` : ''}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'net',
      header: 'Net Weight',
      width: '12%',
      variant: 'strong',
      value: (t) => (t.weighOut ? kg(t.weighOut.weights.netKg) : '—'),
      secondary: (t) => (t.micro ? `${t.micro} micro-weights` : ''),
    },
    { key: 'anomalies', header: 'Anom.', width: '8%', align: 'center', variant: 'strong', value: (t) => t.anomalies },
    {
      key: 'result',
      header: 'Result',
      width: '14%',
      render: (t) => <StatusBadge variant={t.result.variant}>{t.result.label}</StatusBadge>,
    },
  ];
  return (
      <div className="p-4">
        <DataTable
          columns={columns}
          rows={trips}
          rowKey={(t) => t.tr.index}
          minWidth={760}
          className="uws-subtable"
          onRowClick={(t) => onSelect(t.tr.index)}
        />
        <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
      </div>
  );
}

function TripPanel({ t, journey, visit }) {
  const entries = useMemo(() => stepEntries(t.tr, visit, journey), [t.tr, visit, journey]);
  // Every step opens with the trip.
  const [open, setOpen] = useState(() => new Set(entries.map((e) => e.id)));
  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const w = t.weighOut?.weights;
  const firstKgVal =
    w?.firstKg ??
    (() => {
      const raw = t.weighIn?.details?.find(([k]) => k === 'Captured')?.[1];
      const num = raw ? parseFloat(String(raw).replace(/[^0-9.]/g, '')) : NaN;
      return Number.isFinite(num) ? num : null;
    })();
  const secondKgVal = w?.secondKg ?? null;
  const netKgVal = w?.netKg ?? null;
  const invoiceKgVal =
    w?.declaredKg ??
    (t.invoices.length
      ? t.invoices.reduce((sum, inv) => sum + (Number(inv.quantity) || 0), 0)
      : null);
  const invoiceDiffVal = w?.varianceKg ?? null;
  const microTotalKg = t.tr.steps.reduce(
    (sum, s) => sum + (s.bay?.micro || []).reduce((m, r) => m + (Number(r.netKg) || 0), 0),
    0
  );
  const hasMicro = t.micro > 0;
  const microVsWbDiff =
    hasMicro && netKgVal !== null && netKgVal !== undefined
      ? Math.round((microTotalKg - netKgVal) * 10) / 10
      : null;

  const weightSummaryBoxes = [
    ['Initial Weight', kg(firstKgVal)],
    ['Final Weight', kg(secondKgVal)],
    ['Weight Difference', kg(netKgVal)],
    ['Invoice Weight', kg(invoiceKgVal)],
    [
      'Invoice Difference',
      invoiceDiffVal !== null && invoiceDiffVal !== undefined ? signedKg(invoiceDiffVal) : '—',
      invoiceDiffVal !== null && invoiceDiffVal !== undefined ? (w?.ok ? 'success' : 'error') : undefined,
    ],
    ['Bay Micro-Weighment', hasMicro ? kg(Math.round(microTotalKg * 10) / 10) : '—'],
    [
      'Micro vs Weighbridge Diff',
      microVsWbDiff !== null ? signedKg(microVsWbDiff) : '—',
    ],
  ];

  return (
    <div>
      <div className="p-4 space-y-3 border-b border-border-subtle">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <Meta label={t.tr.index ? 'Re-entry Registered' : 'Registered'}>{t.started ? formatDateTime(t.started) : '—'}</Meta>
          <Meta label="Gate Entry">{t.entry?.startedAt ? formatDateTime(t.entry.startedAt) : t.entry ? 'Pending' : 'Not entered'}</Meta>
          <Meta label="Gate Exit">
            {t.exit?.endedAt ? formatDateTime(t.exit.endedAt) : t.exit?.state === 'rejected' ? 'Detained' : t.exit ? 'Pending' : '—'}
          </Meta>
          <Meta label="Trip Time">{formatDuration(t.minutes)}</Meta>
          <Meta label="Result">
            <StatusBadge variant={t.result.variant}>{t.result.label}</StatusBadge>
          </Meta>
        </div>
        <BoxGrid cols="grid-cols-2 sm:grid-cols-4" rows={weightSummaryBoxes} />
        {t.rejected && (
          <div className="bg-[#DC2626] text-white px-3 py-2 flex items-start gap-2">
            <Icon name="block" size={17} className="mt-0.5 shrink-0" />
            <div className="text-[12.5px]">
              <strong>Rejected at {t.rejected.label}</strong> — {t.rejected.rejection.reason} · {formatDateTime(t.rejected.rejection.at)}
            </div>
          </div>
        )}
      </div>

        <div className="p-4 space-y-2">
          {entries.map((e) => (
            <StepCard key={e.id} entry={e} open={open.has(e.id)} onToggle={() => toggle(e.id)} />
          ))}
        </div>
    </div>
  );
}

/** "Trip Details" tab: Trip 1…N tabs, then every step of the selected trip. */
function TripDetailsTab({ journey, visit, trips, selected, onSelect }) {
  const [previewImage, setPreviewImage] = useState(null);
  const current = trips.find((t) => t.tr.index === selected) || trips[0];
  return (
    <>
      <div className="border-b border-border-subtle">
        <TabBar
          value={current?.tr.index}
          onChange={onSelect}
          tone="yellow"
          tabs={trips.map((t) => ({
            value: t.tr.index,
            label: t.tr.label,
          }))}
        />
      </div>
      <PreviewContext.Provider value={setPreviewImage}>
        {current && <TripPanel key={current.tr.index} t={current} journey={journey} visit={visit} />}
      </PreviewContext.Provider>
      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Right panel: Timings (Gantt + per role + per step)                   */
/* ------------------------------------------------------------------ */
function TimingsTab({ journey }) {
  const rows = journey.steps.filter((s) => s.startedAt);

  const columns = [
    { key: 'trip', header: 'Trip / Step', width: '24%', value: (s) => s.label, secondary: (s) => s.tripLabel },
    { key: 'operator', header: 'Operator', width: '20%', value: (s) => s.operator || '—', secondary: (s) => s.role },
    { key: 'start', header: 'Started', width: '17%', variant: 'mono', value: (s) => formatTime(s.startedAt), secondary: (s) => formatDate(s.startedAt) },
    { key: 'end', header: 'Ended', width: '13%', variant: 'mono', value: (s) => (s.endedAt ? formatTime(s.endedAt) : 'Running') },
    { key: 'dur', header: 'Duration', width: '13%', variant: 'mono', value: (s) => formatDuration(s.durMin), secondary: (s) => `waited ${formatDuration(s.waitMin)}` },
    { key: 'state', header: 'State', width: '13%', render: (s) => <StatusBadge variant={stepState(s).variant}>{stepState(s).label}</StatusBadge> },
  ];

  return (
    <div className="p-4 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          ['Turnaround', journey.tatMin, 'timer', '#1D4ED8'],
          ['Working Time', journey.workMin, 'engineering', '#16A34A'],
          ['Waiting Time', journey.waitMin, 'hourglass_top', '#D97706'],
        ].map(([label, val, icon, color]) => (
          <div key={label} className="flex items-center gap-3 border border-border-subtle p-3 bg-surface-bright">
            <span className="w-10 h-10 flex items-center justify-center text-white shrink-0" style={{ backgroundColor: color }}>
              <Icon name={icon} size={20} />
            </span>
            <div>
              <div className="font-mono text-[18px] font-bold text-ink-primary leading-tight">{formatDuration(val)}</div>
              <div className="text-[11px] uppercase font-bold tracking-wide text-ink-secondary">{label}</div>
            </div>
          </div>
        ))}
      </div>

      <DataTable columns={columns} rows={rows} rowKey={(s) => s.id} minWidth={720} className="uws-subtable" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Right panel: Anomalies by operator                                   */
/* ------------------------------------------------------------------ */
function AnomaliesTab({ journey }) {
  const [selectedTrip, setSelectedTrip] = useState('all');

  const isWeighAnomaly = (a) =>
    a.role === 'Weighbridge Operator' || a.role === 'Micro-Weighment Operator';

  const relevantAnomalies = useMemo(
    () => journey.anomalies.filter(isWeighAnomaly),
    [journey.anomalies]
  );

  const tripGroups = journey.trips
    .map((tr) => ({
      tr,
      items: relevantAnomalies.filter((a) => a.tripLabel === tr.label),
    }))
    .filter((g) => selectedTrip === 'all' || g.tr.index === selectedTrip);

  const totalShown = tripGroups.reduce((n, g) => n + g.items.length, 0);

  return (
    <>
      <div className="border-b border-border-subtle">
        <TabBar
          value={selectedTrip}
          onChange={setSelectedTrip}
          tone="yellow"
          tabs={[
            { value: 'all', label: 'All Trips', count: relevantAnomalies.length },
            ...journey.trips.map((tr) => ({
              value: tr.index,
              label: tr.label,
              count: relevantAnomalies.filter((a) => a.tripLabel === tr.label).length,
            })),
          ]}
        />
      </div>
      <div className="p-4 space-y-4">
        {totalShown === 0 ? (
          <div className="py-10 flex flex-col items-center gap-2 text-ink-secondary">
            <span className="w-12 h-12 flex items-center justify-center bg-[#16A34A] text-white">
              <Icon name="verified" size={24} />
            </span>
            <span className="text-[13px]">
              {selectedTrip === 'all'
                ? 'No anomalies recorded on this visit.'
                : `No anomalies recorded for ${tripGroups[0]?.tr.label || 'this trip'}.`}
            </span>
          </div>
        ) : (
          tripGroups.map(({ tr, items }) => {
            if (!items.length) return null;
            return (
              <div key={tr.index} className="space-y-2.5">
                <div className="px-3.5 py-2 bg-[#334155] dark:bg-[#0F766E] text-white flex items-center justify-between gap-2">
                  <span className="font-display text-title-sm font-bold flex items-center gap-2">
                    <Icon name="alt_route" size={17} />
                    {tr.label}
                  </span>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-white/20 text-white">
                    {items.length} ANOMAL{items.length === 1 ? 'Y' : 'IES'}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {items.map((a) => (
                    <AnomalyItem key={a.id} a={a} showImage />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Right panel: Weighments                                              */
/* ------------------------------------------------------------------ */
function WeighmentsTab({ journey }) {
  const wbRows = journey.trips
    .map((tr) => {
      const inS = tr.steps.find((s) => s.key === 'weigh_in' && s.state !== 'skipped');
      const outS = tr.steps.find((s) => s.key === 'weigh_out' && s.weights);
      if (!inS) return null;
      const firstKg = inS.details.find(([k]) => k === 'Captured')?.[1];
      return { id: tr.index, trip: tr.label, inS, outS, firstKg, w: outS?.weights };
    })
    .filter(Boolean);

  const wbColumns = [
    { key: 'trip', header: 'Trip / Weighbridge', width: '16%', value: (r) => r.trip, secondary: (r) => r.inS.location },
    {
      key: 'first',
      header: 'Initial Weight',
      width: '17%',
      variant: 'mono',
      value: (r) => (r.inS.state === 'pending' ? 'Pending' : r.firstKg),
      secondary: (r) => (r.inS.carried ? 'Previous trip final' : r.inS.startedAt ? `${r.inS.details[0]?.[1]?.split(' ')[0]} · ${formatTime(r.inS.startedAt)}` : ''),
    },
    {
      key: 'second',
      header: 'Final Weight',
      width: '17%',
      variant: 'mono',
      value: (r) => (r.w ? kg(r.w.secondKg) : r.inS.state === 'rejected' ? 'Not taken' : 'Pending'),
      secondary: (r) => (r.w ? `${r.w.secondType} · ${formatTime(r.outS.startedAt)}` : ''),
    },
    { key: 'net', header: 'Net Weight', width: '14%', variant: 'strong', value: (r) => (r.w ? kg(r.w.netKg) : '—'), secondary: (r) => (r.w?.returned ? 'Material returned' : '') },
    { key: 'declared', header: 'Invoice Qty', width: '14%', variant: 'mono', value: (r) => (r.w ? kg(r.w.declaredKg) : '—'), secondary: (r) => (r.w ? `± ${r.w.toleranceKg} KG` : '') },
    {
      key: 'variance',
      header: 'Variance',
      width: '22%',
      render: (r) =>
        r.w ? (
          <StatusBadge variant={r.w.ok ? 'success' : 'error'}>{signedKg(r.w.varianceKg)}</StatusBadge>
        ) : r.inS.state === 'rejected' ? (
          <StatusBadge variant="error">Rejected</StatusBadge>
        ) : (
          <span className="text-ink-secondary">—</span>
        ),
    },
  ];

  const baySteps = journey.steps.filter((s) => s.bay);

  return (
    <div className="p-4 space-y-5">
      <div>
        <div className="text-label-sm uppercase font-bold text-ink-secondary mb-2">Weighbridge</div>
        {wbRows.length ? (
          <DataTable columns={wbColumns} rows={wbRows} rowKey={(r) => r.id} minWidth={760} className="uws-subtable" />
        ) : (
          <p className="text-[13px] text-ink-secondary py-3">
            No weighbridge weighment — {journey.transactionTypeLabel} transaction or not reached.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <div className="text-label-sm uppercase font-bold text-ink-secondary">Bay Micro-Weighments</div>
        {baySteps.length === 0 && <p className="text-[13px] text-ink-secondary">The vehicle did not reach a bay.</p>}
        {baySteps.map((s) => (
          <div key={s.id} className="border border-border-subtle">
            <div className="px-3 py-2 bg-[#334155] dark:bg-[#0F766E] text-white border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-white">
                {s.bay.code} — {s.bay.name} <span className="text-white/80 font-normal">· {s.tripLabel} · {s.bay.material}</span>
              </span>
              <span className="flex items-center gap-2">
                {s.bay.anomalyRuns.length > 0 && <StatusBadge variant="error">{`Anomaly ×${s.bay.anomalyRuns.length}`}</StatusBadge>}
                <StatusBadge variant="neutral">{`${s.bay.micro.length} weights`}</StatusBadge>
              </span>
            </div>
            {s.bay.micro.length ? (
              <DataTable columns={MICRO_COLUMNS} rows={s.bay.micro} rowKey={(w) => w.n} minWidth={680} className="border-0 uws-subtable" />
            ) : (
              <p className="px-3 py-3 text-[12.5px] text-ink-secondary">
                {'No weights recorded yet.'}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Right panel: Invoices                                                */
/* ------------------------------------------------------------------ */
function InvoicesTab({ journey }) {
  const [previewImage, setPreviewImage] = useState(null);
  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
      {journey.invoices.map((inv) => {
        const billSrc =
          inv.billImageDataUrl ||
          captureImage({
            kind: 'doc',
            tag: 'INVOICE SCAN',
            big: inv.invoiceNumber,
            foot: `${inv.poNumber} · ${inv.materialName}`,
            at: journey.startedAt,
          });
        return (
          <div key={`${inv.tripIndex}-${inv.invoiceNumber}`} className="border border-border-subtle bg-surface-bright">
            <div className="px-3 py-2.5 border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
              <InvoiceRefBadges invoice={inv} />
              <StatusBadge variant={inv.tripIndex ? 'purple' : 'primary'}>{inv.tripLabel}</StatusBadge>
            </div>
            <div className="p-3 flex flex-col sm:flex-row gap-3 items-start">
              <dl className="flex-1 min-w-0 w-full">
                <DetailRow label="Invoice Number"><span className="font-mono">{inv.invoiceNumber}</span></DetailRow>
                <DetailRow label="PO Number"><span className="font-mono">{inv.poNumber}</span></DetailRow>
                <DetailRow label="Material">{inv.materialName}</DetailRow>
                <DetailRow label="Quantity">{formatQuantityKg(inv.quantity, inv.unit)}</DetailRow>
                <DetailRow label="Company">{inv.companyLabel}</DetailRow>
                <DetailRow label={journey.operation === 'Loading' ? 'Customer' : 'Vendor'}>{inv.outsideCompany || '—'}</DetailRow>
                <DetailRow label="Bay">{inv.bayId}</DetailRow>
              </dl>
              <button
                type="button"
                onClick={() =>
                  setPreviewImage({
                    src: billSrc,
                    title: `Invoice ${inv.invoiceNumber} — ${inv.materialName}`,
                  })
                }
                title="Click to view invoice image"
                className="sm:w-40 w-full shrink-0 border border-border-subtle hover:border-primary transition-colors cursor-pointer bg-surface-low"
              >
                <img src={billSrc} alt={`Invoice ${inv.invoiceNumber}`} className="w-full h-28 object-cover block" />
                <span className="block px-2 py-1 text-[10px] font-mono font-bold uppercase text-primary dark:text-primary-tint border-t border-border-subtle">
                  View Invoice Image
                </span>
              </button>
            </div>
          </div>
        );
      })}
      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */
export function VisitRecordDetailPage({ session }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const visit = useMemo(() => masterRecordsService.getVisitById(id), [id]);
  const [params] = useSearchParams();
  const TABS = ['journey', 'summary', 'trips', 'timings', 'anomalies', 'weighments', 'invoices'];
  const [tab, setTab] = useState(() => {
    if (TABS.includes(params.get('tab'))) return params.get('tab');
    return 'trips';
  });
  const j = visit?.journey;
  const trips = useMemo(() => (j ? j.trips.map((tr) => tripSummary(tr, j)) : []), [j]);
  const [selectedTrip, setSelectedTrip] = useState(() => {
    const n = Number(params.get('trip'));
    return n > 0 && n <= trips.length ? n - 1 : 0;
  });
  const tabsRef = useRef(null);
  const openTrip = (index) => {
    setSelectedTrip(index);
    setTab('trips');
    tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />
      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content mx-auto space-y-4">
          <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button type="button" onClick={() => navigate(VISITS_PATH)} className="uws-btn-secondary rounded-none">
                <Icon name="arrow_back" size={16} />
                Back
              </button>
              {visit && (
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">{visit.txnNumber}</span>
                    <VisitStatusBadge status={j.status} />
                    <span className="uws-pill bg-[#FACC15] text-[#0F172A] font-mono">{visit.vehicleNumber}</span>
                  </div>
                  <div className="font-mono text-mono-sm text-ink-secondary">
                    {j.operation} · {j.transactionTypeLabel} · {visit.driverName} · started {formatDateTime(j.startedAt)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {!visit ? (
            <div className="uws-card rounded-none p-8 text-center text-ink-secondary">Visit record not found.</div>
          ) : (
            <>
              {j.rejection && (
                <div className="bg-[#DC2626] text-white px-4 py-3 flex items-start gap-3">
                  <Icon name="block" size={22} className="shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-bold text-[14px]">
                      Rejected at {j.rejection.stepLabel} · {j.rejection.tripLabel}
                    </div>
                    <div className="text-[13px]">{j.rejection.reason}</div>
                    <div className="text-[12px] opacity-90">
                      {formatDateTime(j.rejection.at)} · {j.rejection.operator} ({j.rejection.role}) · {j.rejection.location}
                      {j.exitedAfterRejection && ` · vehicle left the plant ${formatDateTime(j.endedAt)}`}
                    </div>
                  </div>
                </div>
              )}

              <SummaryKpiStrip
                columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                cards={[
                  { key: 'trips', label: 'TRIPS', val: j.tripCount, icon: 'replay', bg: 'bg-[#7C3AED]' },
                  { key: 'invoices', label: 'INVOICES', val: j.invoices.length, icon: 'description', bg: 'bg-[#16A34A]' },
                  { key: 'tat', label: j.endedAt ? 'TAT' : 'IN PLANT FOR', val: formatDuration(j.tatMin), icon: 'timer', bg: 'bg-[#1D4ED8]' },
                  { key: 'first', label: 'FIRST VISIT', val: formatDateTime(j.startedAt), icon: 'login', bg: 'bg-[#0D9488]' },
                  { key: 'final', label: 'FINAL VISIT', val: j.endedAt ? formatDateTime(j.endedAt) : 'In Plant', icon: 'logout', bg: 'bg-[#EA580C]' },
                  { key: 'firstWt', label: 'FIRST WEIGHT', val: j.weighments.length ? kg(j.weighments[0].firstKg) : '—', icon: 'scale', bg: 'bg-[#0369A1]' },
                  { key: 'finalWt', label: 'FINAL WEIGHT', val: j.weighments.length ? kg(j.weighments[j.weighments.length - 1].secondKg) : '—', icon: 'monitor_weight', bg: 'bg-[#334155]' },
                  { key: 'net', label: 'NET WEIGHT', val: j.weighments.length ? kg(j.netKg) : '—', icon: 'balance', bg: 'bg-[#BE185D]' },
                ]}
              />

              <DetailsCard visit={visit} />

              <section ref={tabsRef} className="uws-card rounded-none overflow-hidden min-w-0 scroll-mt-4">
                <TabBar
                  value={tab}
                  onChange={setTab}
                  tabs={[
                    { value: 'journey', label: 'Visit Journey', icon: 'route' },
                    { value: 'summary', label: 'Trip Summary', icon: 'summarize', count: trips.length },
                    { value: 'trips', label: 'Trip Details', icon: 'alt_route' },
                    { value: 'timings', label: 'Timings', icon: 'schedule' },
                    { value: 'anomalies', label: 'Anomalies', icon: 'report', count: j.anomalies.length, alert: j.anomalies.length > 0 },
                    { value: 'weighments', label: 'Weighments', icon: 'scale', count: j.weighments.length + j.microCount },
                    { value: 'invoices', label: 'Invoices', icon: 'description', count: j.invoices.length },
                  ]}
                />
                {tab === 'journey' && <JourneyMap journey={j} />}
                {tab === 'summary' && <TripSummaryCard journey={j} trips={trips} selected={selectedTrip} onSelect={openTrip} />}
                {tab === 'trips' && (
                  <TripDetailsTab journey={j} visit={visit} trips={trips} selected={selectedTrip} onSelect={setSelectedTrip} />
                )}
                {tab === 'timings' && <TimingsTab journey={j} />}
                {tab === 'anomalies' && <AnomaliesTab journey={j} />}
                {tab === 'weighments' && <WeighmentsTab journey={j} />}
                {tab === 'invoices' && <InvoicesTab journey={j} />}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
