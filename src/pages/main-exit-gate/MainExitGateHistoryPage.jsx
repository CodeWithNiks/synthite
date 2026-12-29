import React, { useMemo, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { mainExitGateHistoryService } from '../../services/mainExitGateHistoryService';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { sortRows } from '../../utils/sortRows';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First', get: (r) => r.exitAt, dir: 'desc' },
  { value: 'oldest', label: 'Oldest First', get: (r) => r.exitAt, dir: 'asc' },
  { value: 'vehicle_asc', label: 'Vehicle No. (A–Z)', get: (r) => r.plateNumber, dir: 'asc' },
  { value: 'vehicle_desc', label: 'Vehicle No. (Z–A)', get: (r) => r.plateNumber, dir: 'desc' },
  { value: 'status', label: 'Exit Status', get: (r) => r.exitStatus, dir: 'asc' },
];

const EXIT_STATUS_OPTIONS = [
  { value: 'EXITED', label: 'EXITED' },
  { value: 'RE-ENTRY', label: 'RE-ENTRY' },
  { value: 'REJECTED', label: 'REJECTED' },
];

const ENTRY_REASON_LABELS = {
  loading: 'Loading',
  unloading: 'Unloading',
};

const TRANSACTION_TYPE_LABELS = {
  normal: 'Normal',
  no_allotment: 'No Allotment',
  no_weighment: 'No Weighment',
};

const PLATE_EDIT_OPTIONS = [
  { value: 'edited', label: 'Manually Edited' },
  { value: 'ocr', label: 'OCR Direct' },
];

function getVehicleStatusVariant(status) {
  if (status === 'COMPLETED' || status === 'WEIGHMENT DONE') return 'success';
  if (status === 'ALLOTTED' || status === 'WEIGHMENT BRIDGE') return 'info';
  if (status === 'PREMISES') return 'teal';
  if (status === 'RE-ENTRY' || status === 'SLOT OVERDUE') return 'warning';
  if (status === 'UNREGISTERED' || status === 'SUSPICIOUS TRANSACTION') return 'error';
  return 'neutral';
}

function getExitStatusPillClass(status) {
  if (status === 'RE-ENTRY') return 'bg-[#5B21B6] text-white';
  if (status === 'REJECTED') return 'bg-[#DC2626] text-white';
  return 'bg-[#16A34A] text-white';
}

export function MainExitGateHistoryPage({ session, admin = false }) {
  const detailBase = admin ? '/admin/exit-gate/records' : '/main-exit-gate/history';
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exitStatusFilter, setExitStatusFilter] = useState('');
  const [plateEditFilter, setPlateEditFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const allEntries = useMemo(() => mainExitGateHistoryService.getAll(), []);

  const stats = useMemo(() => {
    const total = allEntries.length;
    const exitedCount = allEntries.filter((e) => e.exitStatus === 'EXITED').length;
    const reentryCount = allEntries.filter((e) => e.exitStatus === 'RE-ENTRY').length;
    const rejectedCount = allEntries.filter((e) => e.exitStatus === 'REJECTED').length;
    return { total, exitedCount, reentryCount, rejectedCount };
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      const entryDate = entry.exitAt ? entry.exitAt.slice(0, 10) : '';
      if (fromDate && entryDate < fromDate) return false;
      if (endDate && entryDate > endDate) return false;
      if (exitStatusFilter && entry.exitStatus !== exitStatusFilter) return false;
      if (plateEditFilter === 'edited' && !entry.manuallyEdited) return false;
      if (plateEditFilter === 'ocr' && entry.manuallyEdited) return false;
      if (!q) return true;
      return (
        (entry.plateNumber || '').toLowerCase().includes(q) ||
        (entry.id || '').toLowerCase().includes(q) ||
        (entry.txnNumber || '').toLowerCase().includes(q) ||
        (entry.overrideReason || '').toLowerCase().includes(q) ||
        (entry.vehicleStatus || '').toLowerCase().includes(q)
      );
    });
  }, [allEntries, searchQuery, fromDate, endDate, exitStatusFilter, plateEditFilter]);

  const sortedRows = useMemo(() => sortRows(filteredEntries, sortBy, SORT_OPTIONS), [filteredEntries, sortBy]);
  const paginatedEntries = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-3">
          {/* Header Card */}
          <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!admin && (
              <button
                type="button"
                onClick={() => navigate('/main-exit-gate/terminal')}
                className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={16} />
                Back
              </button>
              )}
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">
                  Exit Records
                </h1>
                <div className="font-mono text-mono-sm text-primary dark:text-primary-tint font-bold">
                  {filteredEntries.length} RECORDS
                </div>
              </div>
            </div>

            {!admin && (

            <button
              type="button"
              onClick={() => navigate('/main-exit-gate/terminal?start=1')}
              className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="photo_camera" size={16} />
              Start New Scan
            </button>

            )}
          </div>

          {/* Summary KPI Strip */}
          <SummaryKpiStrip
            columnsClass="grid-cols-2 lg:grid-cols-4"
            cards={[
              { label: 'TOTAL EXITS', val: stats.total, icon: 'logout', bg: 'bg-[#1D4ED8]' },
              { label: 'EXITED', val: stats.exitedCount, icon: 'check_circle', bg: 'bg-[#16A34A]' },
              { label: 'RE-ENTRY', val: stats.reentryCount, icon: 'replay', bg: 'bg-[#5B21B6]' },
              { label: 'REJECTED', val: stats.rejectedCount, icon: 'block', bg: 'bg-[#DC2626]' },
            ]}
          />

          {/* Filters Bar */}
          <FilterBar
    sortOptions={SORT_OPTIONS}
    sortValue={sortBy}
    onSortChange={(v) => {
      setSortBy(v);
      setCurrentPage(1);
    }}
  >
            <FilterSearchInput
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setCurrentPage(1);
              }}
              placeholder="Search vehicle, Visit ID, reason..."
            />
            <CustomDatePicker
              value={fromDate}
              onChange={(v) => {
                setFromDate(v);
                setCurrentPage(1);
              }}
              maxDate={endDate || undefined}
              placeholder="From date"
            />
            <CustomDatePicker
              value={endDate}
              onChange={(v) => {
                setEndDate(v);
                setCurrentPage(1);
              }}
              minDate={fromDate || undefined}
              placeholder="End date"
            />
            <SearchableSelect
              value={exitStatusFilter}
              onChange={(v) => {
                setExitStatusFilter(v);
                setCurrentPage(1);
              }}
              options={EXIT_STATUS_OPTIONS}
              allLabel="All Exit Statuses"
              placeholder="Exit Status"
            />
            <SearchableSelect
              value={plateEditFilter}
              onChange={(v) => {
                setPlateEditFilter(v);
                setCurrentPage(1);
              }}
              options={PLATE_EDIT_OPTIONS}
              allLabel="All Plate Captures"
              placeholder="Plate Capture"
            />
          </FilterBar>

          {/* Table (Tablet & Laptop) */}
          <div className="hidden md:block uws-card rounded-none overflow-hidden">
            <div className="overflow-x-auto">
              <table className="uws-table w-full min-w-[920px] table-fixed text-left border-collapse">
                <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                  <tr>
                    <th className="w-[17%] px-4 py-3">Visit ID / Time</th>
                    <th className="w-[21%] px-4 py-3">Vehicle</th>
                    <th className="w-[18%] px-4 py-3">Reason / Type</th>
                    <th className="w-[20%] px-4 py-3">Vehicle Status</th>
                    <th className="w-[15%] px-4 py-3">Exit Status</th>
                    <th className="w-[9%] px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {paginatedEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-ink-secondary">
                        <TableEmptyState message="No exit gate records found." />
                      </td>
                    </tr>
                  ) : (
                    paginatedEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-surface-low transition-colors">
                        <td className="px-4 py-2.5 truncate">
                          <span className="font-mono font-bold text-primary dark:text-primary-tint truncate block max-w-full"
                            title={entry.txnNumber && entry.txnNumber !== '—' ? entry.txnNumber : entry.id}
                          >
                            {entry.txnNumber && entry.txnNumber !== '—' ? entry.txnNumber : entry.id}
                          </span>
                          <div className="font-mono text-mono-sm text-ink-secondary truncate">
                            {formatDateTime(entry.exitAt, entry.exitTime)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="font-mono font-bold text-ink-primary truncate">
                            {entry.plateNumber}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {entry.vehicleType || 'Commercial Vehicle'}
                            {entry.manuallyEdited && entry.ocrPlateNumber
                              ? ` · OCR: ${entry.ocrPlateNumber}`
                              : ''}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="font-semibold text-ink-primary truncate">
                            {ENTRY_REASON_LABELS[entry.entryReason] || entry.entryReason || '—'}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {TRANSACTION_TYPE_LABELS[entry.transactionType] ||
                              entry.transactionType ||
                              'Normal'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            variant={getVehicleStatusVariant(entry.vehicleStatus)}
                            className="w-[145px]"
                          >
                            {entry.vehicleStatus || 'UNKNOWN'}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`uws-pill w-[96px] inline-flex items-center justify-center font-mono ${getExitStatusPillClass(
                              entry.exitStatus
                            )}`}
                          >
                            {entry.exitStatus}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`${detailBase}/${entry.id}`)}
                            className="h-8 w-8 hover:text-primary-container transition-colors inline-flex items-center justify-center text-primary dark:text-primary-tint"
                            title="View Exit Details"
                            aria-label="View Exit Details"
                          >
                            <Icon name="open_in_new" size={17} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List (< md) */}
          <div className="md:hidden space-y-2.5">
            {paginatedEntries.length === 0 ? (
              <div className="uws-card rounded-none p-8 text-center text-body-sm text-ink-secondary">
                No exit gate records found.
              </div>
            ) : (
              paginatedEntries.map((entry) => (
                <div key={entry.id} className="uws-card rounded-none p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-title-md text-ink-primary truncate">
                        {entry.plateNumber}
                      </div>
                      <div className="font-mono text-[11px] text-ink-secondary truncate">
                        {entry.txnNumber && entry.txnNumber !== '—' ? entry.txnNumber : entry.id}
                        {entry.manuallyEdited && entry.ocrPlateNumber
                          ? ` • OCR: ${entry.ocrPlateNumber}`
                          : ''}
                      </div>
                    </div>
                    <span
                      className={`uws-pill w-[92px] inline-flex items-center justify-center font-mono shrink-0 ${getExitStatusPillClass(
                        entry.exitStatus
                      )}`}
                    >
                      {entry.exitStatus}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge
                      variant={getVehicleStatusVariant(entry.vehicleStatus)}
                      className=""
                    >
                      {entry.vehicleStatus || 'UNKNOWN'}
                    </StatusBadge>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-body-sm">
                    <span className="text-ink-secondary">
                      {ENTRY_REASON_LABELS[entry.entryReason] || entry.entryReason || '—'} ·{' '}
                      {TRANSACTION_TYPE_LABELS[entry.transactionType] ||
                        entry.transactionType ||
                        'Normal'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-ink-secondary pt-1 border-t border-border-subtle">
                    <span className="font-mono">
                      {formatDateTime(entry.exitAt, entry.exitTime)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`${detailBase}/${entry.id}`)}
                      className="h-9 px-2.5 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center gap-1 text-primary dark:text-primary-tint font-semibold"
                    >
                      <Icon name="open_in_new" size={14} />
                      Details
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {filteredEntries.length > 0 && (
            <Pagination
              totalItems={filteredEntries.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
