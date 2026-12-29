import React, { useMemo, useState } from 'react';
import { getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';
import { formatDateTime, formatTime } from '../../utils/dateFormat';
import { weighbridgeRecordsService } from '../../services/weighbridgeRecordsService';
import { Icon } from '../common/Icon';
import { ImagePreviewModal } from '../common/ImagePreviewModal';
import { Pagination } from '../common/Pagination';
import { SearchableSelect } from '../common/SearchableSelect';
import { StatusBadge } from '../common/StatusBadge';
import { SummaryKpiStrip } from '../common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../common/FilterBar';
import { sortRows } from '../../utils/sortRows';
import { toHref } from '../../utils/appPath';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First', get: (r) => r.recordedAt, dir: 'desc' },
  { value: 'oldest', label: 'Oldest First', get: (r) => r.recordedAt, dir: 'asc' },
  { value: 'vehicle_asc', label: 'Vehicle No. (A–Z)', get: (r) => r.vehicleNumber, dir: 'asc' },
  { value: 'vehicle_desc', label: 'Vehicle No. (Z–A)', get: (r) => r.vehicleNumber, dir: 'desc' },
  { value: 'weight_desc', label: 'Weight (High–Low)', get: (r) => Number(r.weightKg) || 0, dir: 'desc' },
  { value: 'weight_asc', label: 'Weight (Low–High)', get: (r) => Number(r.weightKg) || 0, dir: 'asc' },
];

const INITIAL_STATUS_OPTIONS = [
  { value: 'WEIGHMENT BRIDGE', label: 'WEIGHMENT BRIDGE' },
  { value: 'ALLOTTED', label: 'ALLOTTED' },
  { value: 'PREMISES', label: 'PREMISES' },
  { value: 'RE-ENTRY', label: 'RE-ENTRY' },
  { value: 'EXITED', label: 'EXITED' },
  { value: 'BAY OUT', label: 'BAY OUT' },
];

const RESULT_OPTIONS = [
  { value: 'SUCCESS', label: 'SUCCESS' },
  { value: 'FAIL', label: 'FAIL' },
];

function getStatusVariant(status) {
  if (status === 'COMPLETED' || status === 'WEIGHMENT DONE') return 'success';
  if (status === 'ALLOTTED' || status === 'WEIGHMENT BRIDGE') return 'info';
  if (status === 'PREMISES') return 'teal';
  if (status === 'RE-ENTRY') return 'warning';
  if (status === 'FAILED') return 'error';
  return 'neutral';
}

const WEIGHBRIDGE_OPTIONS = [
  { value: 'KAD-01-WB01', label: 'KAD-01-WB01' },
  { value: 'KAD-01-WB02', label: 'KAD-01-WB02' },
  { value: 'KAD-01-WB03', label: 'KAD-01-WB03' },
  { value: 'KAD-01-WB04', label: 'KAD-01-WB04' },
];

function createRecordQrSvg(value) {
  const cells = [];
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 9973;
  }
  const size = 21;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
      const finderBorder =
        inFinder &&
        (r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          r === size - 1 ||
          r === size - 7 ||
          c === size - 1 ||
          c === size - 7 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4) ||
          (r >= 2 && r <= 4 && c >= size - 5 && c <= size - 3) ||
          (r >= size - 5 && r <= size - 3 && c >= 2 && c <= 4));
      const filled = inFinder ? finderBorder : ((r * 17 + c * 31 + hash) % 3) === 0;
      if (filled) {
        cells.push(
          `<rect x="${16 + c * 8}" y="${16 + r * 8}" width="8" height="8" fill="#0F172A"/>`
        );
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#FFFFFF"/>
    ${cells.join('')}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function WeighbridgeRecordsView({
  recordId,
  onSelectRecord,
  onBackToRecords,
  onStartNew,
  onBackIdle,
  recordsBasePath = '/weighbridge-operator/records',
}) {
  const [records] = useState(() => weighbridgeRecordsService.getAll());
  const selectedRecord = useMemo(
    () => (recordId ? records.find((r) => r.id === recordId) || null : null),
    [records, recordId]
  );
  const [previewImage, setPreviewImage] = useState(null);
  const [weighmentOpen, setWeighmentOpen] = useState(true);
  const [camerasOpen, setCamerasOpen] = useState(false);
  const [otherWeighmentsOpen, setOtherWeighmentsOpen] = useState(false);

  const otherVisitRecords = useMemo(
    () =>
      selectedRecord
        ? records.filter((r) => r.txnNumber === selectedRecord.txnNumber && r.id !== selectedRecord.id)
        : [],
    [records, selectedRecord]
  );

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [resultFilter, setResultFilter] = useState('all');
  const [wbFilter, setWbFilter] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stats = useMemo(() => {
    const total = records.length;
    const success = records.filter((r) => r.result === 'SUCCESS').length;
    const fail = records.filter((r) => r.result === 'FAIL').length;
    const qrIssued = records.filter((r) => Boolean(r.qrId)).length;
    const noQr = total - qrIssued;
    return { total, success, fail, qrIssued, noQr };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.initialStatus !== statusFilter) return false;
      if (resultFilter !== 'all' && r.result !== resultFilter) return false;
      if (wbFilter !== 'all' && r.terminalId !== wbFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.vehicleNumber.toLowerCase().includes(q) ||
        r.txnNumber.toLowerCase().includes(q) ||
        (r.entryId || '').toLowerCase().includes(q) ||
        (r.allottedId || '').toLowerCase().includes(q) ||
        (r.terminalId || '').toLowerCase().includes(q) ||
        (r.qrId || '').toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter, resultFilter, wbFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const sortedRows = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const pagedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  if (selectedRecord) {
    return (
      <div className="flex flex-col gap-4 animate-surface-enter">
        {/* Top Bar — Record Header */}
        <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToRecords}
              className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
            >
              <Icon name="arrow_back" size={17} />
              Back
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                  {selectedRecord.id}
                </span>
                <span className="text-ink-secondary">·</span>
                <span className="font-mono text-mono-sm font-semibold text-ink-primary">
                  {selectedRecord.txnNumber}
                </span>
              </div>
              <div className="font-mono text-mono-sm text-ink-secondary">
                {formatDateTime(selectedRecord.recordedAt)} · {selectedRecord.terminalId}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearch(selectedRecord.txnNumber || '');
              setStatusFilter('all');
              setResultFilter('all');
              setWbFilter('all');
              setCurrentPage(1);
              onBackToRecords?.();
            }}
            className="uws-btn-primary rounded-none h-9 px-3.5 text-body-sm"
          >
            <Icon name="list_alt" size={17} />
            Show All Weighments
          </button>
        </div>

        {/* Details Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT COLUMN: Vehicle & Driver Details + Images + Status + Weighment Timing */}
          <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
            <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="directions_car" size={19} />
                <h2 className="font-display text-title-md font-bold">
                  Vehicle & Driver Details
                </h2>
              </div>
              <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                {selectedRecord.vehicleNumber}
              </span>
            </header>

            <div className="p-4 space-y-4">
              {/* Vehicle, Number Plate & Driver Images */}
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <div className="text-label-sm uppercase text-ink-secondary truncate">
                    Vehicle Image
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: selectedRecord.images.anprFull,
                        title: `Vehicle Image — ${selectedRecord.vehicleNumber}`,
                      })
                    }
                    className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <img
                      src={selectedRecord.images.anprFull}
                      alt="Vehicle"
                      className="w-full h-20 object-cover bg-surface border border-border-subtle"
                    />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="text-label-sm uppercase text-ink-secondary truncate">
                    Number Plate
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: selectedRecord.images.plateCropped,
                        title: `Number Plate — ${selectedRecord.vehicleNumber}`,
                      })
                    }
                    className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <img
                      src={selectedRecord.images.plateCropped}
                      alt="Number plate"
                      className="w-full h-20 object-contain bg-ink-primary border border-border-subtle"
                    />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="text-label-sm uppercase text-ink-secondary truncate">
                    Driver Photo
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImage({
                        src: selectedRecord.images.cabinPerson,
                        title: `Driver Photo — ${selectedRecord.driverName}`,
                      })
                    }
                    className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <img
                      src={selectedRecord.images.cabinPerson}
                      alt="Driver"
                      className="w-full h-20 object-cover bg-surface border border-border-subtle"
                    />
                  </button>
                </div>
              </div>

              {/* Entry Type, Status & Weighment Timing */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-label-sm uppercase text-primary font-semibold">
                    Entry Type
                  </span>
                  <span
                    className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                      (selectedRecord.entryType === 'Re-entry' || selectedRecord.isReentry)
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-[#16A34A] text-white border-[#16A34A]'
                    }`}
                  >
                    {selectedRecord.entryType || (selectedRecord.isReentry ? 'Re-entry' : 'Entry')}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-body-sm">
                  <span className="text-ink-secondary">Vehicle Entry Time</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    {formatTime(selectedRecord.entryTime || selectedRecord.recordedAt?.slice(11, 16))}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-label-sm uppercase text-primary font-semibold">
                    Previous Status
                  </span>
                  <StatusBadge
                    variant={getStatusVariant(selectedRecord.initialStatus)}
                    className="w-[155px]"
                  >
                    {selectedRecord.initialStatus}
                  </StatusBadge>
                </div>

                <div className="flex items-center justify-between gap-3 text-body-sm">
                  <span className="text-ink-secondary">Weighment Timing</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    {formatDateTime(selectedRecord.recordedAt)}
                  </span>
                </div>
              </div>

              {/* Vehicle Details */}
              <div className="space-y-2">
                <div className="text-label-sm uppercase text-primary font-semibold">
                  Vehicle Details
                </div>
                <dl className="space-y-2 text-body-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Vehicle Number</dt>
                    <dd className="font-mono text-mono-md font-semibold text-ink-primary">
                      {selectedRecord.vehicleNumber}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Vehicle Type</dt>
                    <dd className="text-ink-primary font-medium">{selectedRecord.vehicleType}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Entry Reason</dt>
                    <dd className="capitalize text-ink-primary font-medium">{selectedRecord.entryReason}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Transaction Type</dt>
                    <dd className="capitalize text-ink-primary font-medium">
                      {(selectedRecord.transactionType || 'normal').replace('_', ' ')}
                    </dd>
                  </div>
                  {selectedRecord.specialWeighment && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Special Micro-Weighment</dt>
                      <dd>
                        <span className="uws-pill bg-[#7C3AED] text-white font-mono">
                          Yes
                        </span>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Driver Details */}
              <div className="space-y-2">
                <div className="text-label-sm uppercase text-primary font-semibold">
                  Driver Details
                </div>
                <dl className="space-y-2 text-body-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Driver Name</dt>
                    <dd className="text-ink-primary font-medium">{selectedRecord.driverName}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Phone Number</dt>
                    <dd className="font-mono text-ink-primary">{selectedRecord.driverPhone}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Driving License</dt>
                    <dd className="font-mono text-ink-primary">
                      {selectedRecord.driverLicense || 'KL0720170088123'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Local Driver</dt>
                    <dd className="text-ink-primary">
                      {selectedRecord.isLocalDriver === false ? 'No' : 'Yes'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Weighment Details + Camera Captures (Accordions) */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <section className="uws-card rounded-none overflow-hidden">
              <button
                type="button"
                onClick={() => setWeighmentOpen((v) => !v)}
                className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Icon name="scale" size={18} />
                  <span className="font-display text-title-md font-bold">
                    Weighment Details
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                    {selectedRecord.terminalId}
                  </span>
                  <Icon name={weighmentOpen ? 'expand_more' : 'chevron_right'} size={20} />
                </div>
              </button>

              {weighmentOpen && (
              <div className="p-4 space-y-4 text-body-sm">
                {/* Summary Cubes: Result, Invoice, Captured Weight, Entry ID, Allocated ID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="border border-border-subtle bg-surface-low p-3 space-y-1">
                    <div className="text-label-sm uppercase text-ink-secondary font-bold">
                      Result
                    </div>
                    <div>
                      <span
                        className={`px-2.5 py-1 inline-flex items-center justify-center font-mono text-mono-sm font-bold ${
                          selectedRecord.result === 'SUCCESS'
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-[#DC2626] text-white'
                        }`}
                      >
                        {selectedRecord.result}
                      </span>
                    </div>
                  </div>

                  <div className="border border-border-subtle bg-surface-low p-3 space-y-1">
                    <div className="text-label-sm uppercase text-ink-secondary font-bold">
                      PO Number
                    </div>
                    <div className="font-mono font-bold text-ink-primary">
                      {getInvoicePoNumber(selectedRecord.currentInvoice) || '—'}
                    </div>
                  </div>

                  <div className="border border-border-subtle bg-surface-low p-3 space-y-1">
                    <div className="text-label-sm uppercase text-ink-secondary font-bold">
                      Invoice Number
                    </div>
                    <div className="font-mono font-bold text-ink-primary">
                      {getInvoiceNumber(selectedRecord.currentInvoice) || '—'}
                    </div>
                  </div>

                  <div className="border border-border-subtle bg-surface-low p-3 space-y-1">
                    <div className="text-label-sm uppercase text-ink-secondary font-bold">
                      Captured Weight
                    </div>
                    <div className="font-mono font-bold text-primary">
                      {selectedRecord.weightKg > 0
                        ? `${selectedRecord.weightKg.toLocaleString()} KG`
                        : '—'}
                    </div>
                  </div>

                  <div className="border border-border-subtle bg-surface-low p-3 space-y-1">
                    <div className="text-label-sm uppercase text-ink-secondary font-bold">
                      Entry ID
                    </div>
                    <div className="font-mono font-bold text-ink-primary">
                      {selectedRecord.entryId || 'Null'}
                    </div>
                  </div>

                  <div className="border border-border-subtle bg-surface-low p-3 space-y-1">
                    <div className="text-label-sm uppercase text-ink-secondary font-bold">
                      Allocated ID
                    </div>
                    <div className="font-mono font-bold text-ink-primary">
                      {selectedRecord.allottedId || 'Null'}
                    </div>
                  </div>
                </div>

                {/* Verification Cubes: ANPR Camera, Foreign Object Detection, Cabin Crew, Micro Sensor */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      title: 'ANPR Camera',
                      overridden: selectedRecord.source === 'Manual Override',
                      reason:
                        selectedRecord.anprOverrideReason ||
                        (selectedRecord.source === 'Manual Override'
                          ? 'Plate manually verified at terminal'
                          : ''),
                      extra: `Plate: ${selectedRecord.vehicleNumber}`,
                    },
                    {
                      title: 'Foreign Object Detection',
                      overridden: Boolean(selectedRecord.objectOverrideReason),
                      reason: selectedRecord.objectOverrideReason,
                      extra: 'Platform Check',
                    },
                    {
                      title: 'Cabin Crew',
                      overridden: Boolean(selectedRecord.cabinOverrideReason),
                      reason: selectedRecord.cabinOverrideReason,
                      extra: `Detected: ${selectedRecord.cabinDetectedCount ?? 1} Person(s)`,
                    },
                    {
                      title: 'Micro Sensor',
                      overridden: Boolean(selectedRecord.microOverrideReason),
                      reason: selectedRecord.microOverrideReason,
                      extra: 'Sensor Check',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="border border-border-subtle bg-surface-low p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-label-sm uppercase font-bold text-ink-primary">
                          {item.title}
                        </span>
                        <span
                          className={`uws-pill font-mono text-white ${
                            item.overridden ? 'bg-[#D97706]' : 'bg-[#16A34A]'
                          }`}
                        >
                          {item.overridden ? 'Manual Override' : 'Verified'}
                        </span>
                      </div>
                      <div className="font-mono text-mono-sm text-ink-secondary">
                        {item.extra}
                      </div>
                      {item.overridden && item.reason && (
                        <div className="text-body-sm text-ink-primary pt-1 border-t border-border-subtle">
                          <span className="text-ink-secondary">Reason: </span>
                          <span className="font-medium">{item.reason}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {(selectedRecord.bridgeDiffKg !== null &&
                  selectedRecord.bridgeDiffKg !== undefined) && (
                  <div className="pt-2 border-t border-border-subtle space-y-2">
                    <div className="text-label-sm uppercase font-bold text-primary">
                      {selectedRecord.isReentry
                        ? 'Re-entry Weight & Invoice Match'
                        : 'Final Weighment & Invoice Match'}
                    </div>
                    {selectedRecord.previousWeightKg > 0 && (
                      <div className="flex justify-between gap-2">
                        <span className="text-ink-secondary">
                          {selectedRecord.isReentry
                            ? `Last Invoice Final${selectedRecord.lastInvoiceNumber ? ` (${selectedRecord.lastInvoiceNumber})` : ''}`
                            : 'Previous Weight'}
                        </span>
                        <span className="font-mono font-semibold text-ink-primary">
                          {Number(selectedRecord.previousWeightKg).toLocaleString()} KG
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-secondary">Difference (Net) Weight</span>
                      <span className="font-mono font-bold text-primary">
                        {Number(selectedRecord.bridgeDiffKg).toLocaleString()} KG
                      </span>
                    </div>
                    {selectedRecord.microNetKg !== null &&
                      selectedRecord.microNetKg !== undefined && (
                        <>
                          <div className="flex justify-between gap-2">
                            <span className="text-ink-secondary">Special Micro-Weighment</span>
                            <span className="font-mono font-semibold text-ink-primary">
                              {Number(selectedRecord.microNetKg).toLocaleString()} KG
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-ink-secondary">Micro vs Main Diff</span>
                            <span className="font-mono font-bold text-[#7C3AED]">
                              {Number(selectedRecord.microVsMainDiffKg || 0).toLocaleString()} KG
                            </span>
                          </div>
                        </>
                      )}
                    {selectedRecord.invoiceMatchStatus && (
                      <div className="flex justify-between gap-2 items-center">
                        <span className="text-ink-secondary">Invoice Match</span>
                        <div className="flex items-center gap-2">
                          {selectedRecord.invoiceVarianceKg !== null &&
                            selectedRecord.invoiceVarianceKg !== undefined && (
                              <span className="font-mono text-[12px] text-ink-secondary">
                                ({selectedRecord.invoiceVarianceKg > 0 ? '+' : ''}
                                {Number(selectedRecord.invoiceVarianceKg).toLocaleString()} KG)
                              </span>
                            )}
                          <span
                            className={`uws-pill font-mono text-white ${
                              selectedRecord.invoiceMatchStatus === 'MATCHED'
                                ? 'bg-[#16A34A]'
                                : 'bg-[#DC2626]'
                            }`}
                          >
                            {selectedRecord.invoiceMatchStatus}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              )}
            </section>

            {/* All Weighbridge Camera Images (Accordion) */}
            <section className="uws-card rounded-none overflow-hidden">
              <button
                type="button"
                onClick={() => setCamerasOpen((v) => !v)}
                className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Icon name="photo_library" size={19} />
                  <h3 className="font-display text-title-md font-bold">
                    Weighbridge Camera Captures
                  </h3>
                </div>
                <Icon name={camerasOpen ? 'expand_more' : 'chevron_right'} size={20} />
              </button>

              {camerasOpen && (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    label: 'ANPR Full Vehicle (CAM-ANPR-WB04)',
                    src: selectedRecord.images.anprFull,
                    note: selectedRecord.vehicleNumber,
                  },
                  {
                    label: 'Cropped Number Plate',
                    src: selectedRecord.images.plateCropped,
                    note: selectedRecord.vehicleNumber,
                  },
                  {
                    label: 'Weigh Object Camera (CAM-OBJ-WB04)',
                    src: selectedRecord.images.weighObject,
                    note: selectedRecord.objectOverrideReason
                      ? `Override: ${selectedRecord.objectOverrideReason}`
                      : 'Status: CLEAR',
                  },
                  {
                    label: 'Cabin Person Camera (CAM-CAB-WB04)',
                    src: selectedRecord.images.cabinPerson,
                    note: selectedRecord.cabinOverrideReason
                      ? `Detected: ${selectedRecord.cabinDetectedCount} · Override: ${selectedRecord.cabinOverrideReason}`
                      : `Detected: ${selectedRecord.cabinDetectedCount} Person(s)`,
                  },
                ].map((cam) => (
                  <button
                    key={cam.label}
                    type="button"
                    onClick={() => setPreviewImage({ src: cam.src, title: cam.label })}
                    className="text-left border border-border-subtle bg-surface-low p-2.5 hover:border-primary transition-colors space-y-1.5"
                  >
                    <div className="text-label-sm uppercase font-bold text-ink-primary truncate">
                      {cam.label}
                    </div>
                    <div className="aspect-[16/9] bg-[#0F172A] overflow-hidden border border-border-subtle">
                      <img src={cam.src} alt={cam.label} className="w-full h-full object-cover" />
                    </div>
                    <div className="font-mono text-mono-sm text-ink-secondary truncate">
                      {cam.note}
                    </div>
                  </button>
                ))}
              </div>
              )}
            </section>

            {/* Other Weighments for This Visit ID (Accordion) */}
            <section className="uws-card rounded-none overflow-hidden">
              <button
                type="button"
                onClick={() => setOtherWeighmentsOpen((v) => !v)}
                className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Icon name="history" size={19} />
                  <h3 className="font-display text-title-md font-bold">
                    Other Weighments for This Visit ID
                  </h3>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                    {selectedRecord.txnNumber}
                  </span>
                  <Icon name={otherWeighmentsOpen ? 'expand_more' : 'chevron_right'} size={20} />
                </div>
              </button>

              {otherWeighmentsOpen && (
                <div className="p-4">
                  {otherVisitRecords.length === 0 ? (
                    <div className="text-body-sm text-ink-secondary py-4 text-center">
                      No other weighment records found for Visit ID{' '}
                      <span className="font-mono font-semibold text-ink-primary">
                        {selectedRecord.txnNumber}
                      </span>
                      .
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-border-subtle">
                      <table className="uws-table w-full min-w-[620px] text-left border-collapse">
                        <thead className="bg-surface-low text-ink-secondary font-mono text-label-sm uppercase border-b border-border-subtle">
                          <tr>
                            <th className="px-3 py-2.5">Weighment ID</th>
                            <th className="px-3 py-2.5">Weighbridge</th>
                            <th className="px-3 py-2.5">Time</th>
                            <th className="px-3 py-2.5">Weight</th>
                            <th className="px-3 py-2.5">Result</th>
                            <th className="px-3 py-2.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle text-body-sm">
                          {otherVisitRecords.map((rec) => (
                            <tr key={rec.id} className="hover:bg-surface-low/70">
                              <td className="px-3 py-2.5 font-mono font-bold text-primary whitespace-nowrap">
                                {rec.id}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-semibold text-ink-primary">
                                {rec.terminalId}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-mono-sm text-ink-secondary whitespace-nowrap">
                                {formatDateTime(rec.recordedAt)}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-bold text-ink-primary whitespace-nowrap">
                                {rec.weightKg > 0 ? `${rec.weightKg.toLocaleString()} KG` : '—'}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`px-2 py-0.5 inline-flex items-center justify-center font-mono text-[11px] font-bold ${
                                    rec.result === 'SUCCESS'
                                      ? 'bg-[#16A34A] text-white'
                                      : 'bg-[#DC2626] text-white'
                                  }`}
                                >
                                  {rec.result}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <a
                                  href={toHref(`${recordsBasePath}/${rec.id}`)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="h-8 w-8 hover:text-primary-container transition-colors inline-flex items-center justify-center text-primary"
                                  title="Open in New Tab"
                                  aria-label={`Open ${rec.id} in new tab`}
                                >
                                  <Icon name="open_in_new" size={17} />
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>

        <ImagePreviewModal
          image={previewImage}
          onClose={() => setPreviewImage(null)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
      {/* Header Card */}
      <div className="shrink-0 uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {onBackIdle ? (
            <button
              type="button"
              onClick={onBackIdle}
              className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
            >
              <Icon name="arrow_back" size={16} />
              Back
            </button>
          ) : null}
          <div>
            <h2 className="font-display text-headline-lg text-ink-primary">
              Weighment Records
            </h2>
            <div className="font-mono text-mono-sm text-primary font-bold">
              {filtered.length} RECORDS
            </div>
          </div>
        </div>
      </div>

      {/* Status Summary Cards (Total Weighments Taken / Weighment Success / Weighment Failed) */}
      <SummaryKpiStrip
        columnsClass="grid-cols-1 sm:grid-cols-3"
        cards={[
          {
            key: 'ALL',
            label: 'TOTAL WEIGHMENTS TAKEN',
            val: stats.total,
            icon: 'scale',
            bg: 'bg-[#1D4ED8]',
            ring: 'ring-[#1D4ED8]',
            selected: resultFilter === 'all',
            onClick: () => {
              setResultFilter('all');
              setCurrentPage(1);
            },
          },
          {
            key: 'SUCCESS',
            label: 'WEIGHMENT SUCCESS',
            val: stats.success,
            icon: 'check_circle',
            bg: 'bg-[#16A34A]',
            ring: 'ring-[#16A34A]',
            selected: resultFilter === 'SUCCESS',
            onClick: () => {
              setResultFilter((p) => (p === 'SUCCESS' ? 'all' : 'SUCCESS'));
              setCurrentPage(1);
            },
          },
          {
            key: 'FAIL',
            label: 'WEIGHMENT FAILED',
            val: stats.fail,
            icon: 'error',
            bg: 'bg-[#DC2626]',
            ring: 'ring-[#DC2626]',
            selected: resultFilter === 'FAIL',
            onClick: () => {
              setResultFilter((p) => (p === 'FAIL' ? 'all' : 'FAIL'));
              setCurrentPage(1);
            },
          },
        ]}
      />

      {/* Filters */}
      <FilterBar
    sortOptions={SORT_OPTIONS}
    sortValue={sortBy}
    onSortChange={(v) => {
      setSortBy(v);
      setCurrentPage(1);
    }}
  >
        <FilterSearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setCurrentPage(1);
          }}
          placeholder="Search weighment ID, visit ID, vehicle, WB ID..."
        />
        <SearchableSelect
          value={wbFilter}
          onChange={(v) => {
            setWbFilter(v);
            setCurrentPage(1);
          }}
          options={WEIGHBRIDGE_OPTIONS}
          allLabel="All Weighbridges"
          placeholder="Weighbridge ID"
        />
        <SearchableSelect
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setCurrentPage(1);
          }}
          options={INITIAL_STATUS_OPTIONS}
          allLabel="All Previous Statuses"
          placeholder="Previous Status"
        />
        <SearchableSelect
          value={resultFilter}
          onChange={(v) => {
            setResultFilter(v);
            setCurrentPage(1);
          }}
          options={RESULT_OPTIONS}
          allLabel="All Results"
          placeholder="Result"
        />
      </FilterBar>

      {/* Table */}
      <div className="uws-card rounded-none flex flex-col">
        <div className="overflow-x-auto">
          <table className="uws-table w-full min-w-[1060px] text-left border-collapse">
            <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
              <tr>
                <th className="px-4 py-3">Weighment ID</th>
                <th className="px-4 py-3">Visit ID / Time</th>
                <th className="px-4 py-3">Entry ID</th>
                <th className="px-4 py-3">Weighbridge</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Previous Status</th>
                <th className="px-4 py-3">Weight</th>
                <th className="px-4 py-3">Allocated</th>
                <th className="px-4 py-3">QR</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-body-sm">
              {pagedRecords.map((rec) => {
                const isAllocated =
                  typeof rec.isAllocated === 'boolean'
                    ? rec.isAllocated
                    : Boolean(rec.allottedId) ||
                      rec.initialStatus === 'ALLOTTED' ||
                      rec.initialStatus === 'BAY OUT' ||
                      rec.initialStatus === 'EXITED';
                return (
                <tr key={rec.id} className="hover:bg-surface-low/70">
                  <td className="px-4 py-2.5 font-mono font-bold text-ink-primary whitespace-nowrap">
                    {rec.id}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-mono font-bold text-primary">{rec.txnNumber}</div>
                    <div className="font-mono text-mono-sm text-ink-secondary">
                      {formatDateTime(rec.recordedAt)}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-ink-primary whitespace-nowrap">
                    {rec.entryId || 'Null'}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-ink-primary">
                    {rec.terminalId}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-mono font-bold text-ink-primary">
                      {rec.vehicleNumber}
                    </div>
                    <div className="text-mono-sm text-ink-secondary">{rec.vehicleType}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      variant={getStatusVariant(rec.initialStatus)}
                      className="w-[155px]"
                    >
                      {rec.initialStatus}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-2.5 font-mono font-bold text-ink-primary">
                    {rec.weightKg > 0 ? `${rec.weightKg.toLocaleString()} KG` : '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold">
                    <span
                      className={`uws-pill text-white ${
                        isAllocated ? 'bg-[#1D4ED8]' : 'bg-[#475569]'
                      }`}
                    >
                      {isAllocated ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold">
                    <span
                      className={`uws-pill text-white ${
                        rec.qrId ? 'bg-[#0D9488]' : 'bg-[#475569]'
                      }`}
                    >
                      {rec.qrId ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`uws-pill w-[88px] inline-flex items-center justify-center font-mono ${
                        rec.result === 'SUCCESS'
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[#DC2626] text-white'
                      }`}
                    >
                      {rec.result}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectRecord?.(rec)}
                      className="h-8 w-8 hover:text-primary-container transition-colors inline-flex items-center justify-center text-primary"
                      title="View Record Details"
                      aria-label="View Record Details"
                    >
                      <Icon name="open_in_new" size={17} />
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setCurrentPage(1);
          }}
        />
      </div>
    </div>
  );
}
