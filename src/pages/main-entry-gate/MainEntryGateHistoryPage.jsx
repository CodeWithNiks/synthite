import React, { useMemo, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { mainGateHistoryService } from '../../services/mainGateHistoryService';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'vehicle_asc', label: 'Vehicle No. (A–Z)' },
  { value: 'vehicle_desc', label: 'Vehicle No. (Z–A)' },
  { value: 'status', label: 'Gate Status' },
];

const SORTERS = {
  newest: (a, b) => (b.enteredAt || '').localeCompare(a.enteredAt || ''),
  oldest: (a, b) => (a.enteredAt || '').localeCompare(b.enteredAt || ''),
  vehicle_asc: (a, b) => (a.plateNumber || '').localeCompare(b.plateNumber || ''),
  vehicle_desc: (a, b) => (b.plateNumber || '').localeCompare(a.plateNumber || ''),
  status: (a, b) =>
    (a.gateStatus || '').localeCompare(b.gateStatus || '') ||
    (b.enteredAt || '').localeCompare(a.enteredAt || ''),
};

const GATE_STATUS_OPTIONS = [
  { value: 'ENTERED', label: 'ENTERED' },
  { value: 'RE-ENTERED', label: 'RE-ENTERED' },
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

export function MainEntryGateHistoryPage({ session }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [gateStatusFilter, setGateStatusFilter] = useState('');
  const [plateEditFilter, setPlateEditFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const allEntries = useMemo(() => mainGateHistoryService.getAll(), []);

  const stats = useMemo(() => {
    const total = allEntries.length;
    const enteredCount = allEntries.filter((e) => e.gateStatus === 'ENTERED').length;
    const reenteredCount = allEntries.filter((e) => e.gateStatus === 'RE-ENTERED').length;
    const rejectedCount = allEntries.filter((e) => e.gateStatus === 'REJECTED').length;
    return { total, enteredCount, reenteredCount, rejectedCount };
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows = allEntries.filter((entry) => {
      const entryDate = entry.enteredAt ? entry.enteredAt.slice(0, 10) : '';
      if (fromDate && entryDate < fromDate) return false;
      if (endDate && entryDate > endDate) return false;
      if (gateStatusFilter && entry.gateStatus !== gateStatusFilter) return false;
      if (plateEditFilter === 'edited' && !entry.manuallyEdited) return false;
      if (plateEditFilter === 'ocr' && entry.manuallyEdited) return false;
      if (!q) return true;
      return (
        (entry.plateNumber || '').toLowerCase().includes(q) ||
        (entry.id || '').toLowerCase().includes(q) ||
        (entry.operatorName || '').toLowerCase().includes(q) ||
        (entry.overrideReason || '').toLowerCase().includes(q) ||
        (entry.vehicleStatus || '').toLowerCase().includes(q)
      );
    });
    return [...rows].sort(SORTERS[sortBy] || SORTERS.newest);
  }, [allEntries, searchQuery, fromDate, endDate, gateStatusFilter, plateEditFilter, sortBy]);

  const paginatedEntries = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEntries.slice(start, start + pageSize);
  }, [filteredEntries, currentPage, pageSize]);

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-3">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/main-entry-gate/terminal')}
                className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={16} />
                Back
              </button>
              <div>
                <h1 className="font-display text-headline-md text-ink-primary">
                  Gate Entry Records
                </h1>
                <div className="font-mono text-mono-sm text-primary dark:text-primary-tint font-bold">
                  {filteredEntries.length} RECORDS
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/main-entry-gate/terminal?start=1')}
              className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="photo_camera" size={16} />
              Start New Scan
            </button>
          </div>

          {/* Summary KPI Strip */}
          <SummaryKpiStrip
            columnsClass="grid-cols-2 lg:grid-cols-4"
            cards={[
              {
                key: 'ALL',
                label: 'TOTAL ENTRIES',
                val: stats.total,
                icon: 'garage',
                bg: 'bg-[#1D4ED8]',
                ring: 'ring-[#1D4ED8]',
                selected: !gateStatusFilter,
                onClick: () => {
                  setGateStatusFilter('');
                  setCurrentPage(1);
                },
              },
              {
                key: 'ENTERED',
                label: 'ENTERED',
                val: stats.enteredCount,
                icon: 'check_circle',
                bg: 'bg-[#16A34A]',
                ring: 'ring-[#16A34A]',
                selected: gateStatusFilter === 'ENTERED',
                onClick: () => {
                  setGateStatusFilter((p) => (p === 'ENTERED' ? '' : 'ENTERED'));
                  setCurrentPage(1);
                },
              },
              {
                key: 'RE-ENTERED',
                label: 'RE-ENTERED',
                val: stats.reenteredCount,
                icon: 'sync',
                bg: 'bg-[#7C3AED]',
                ring: 'ring-[#7C3AED]',
                selected: gateStatusFilter === 'RE-ENTERED',
                onClick: () => {
                  setGateStatusFilter((p) => (p === 'RE-ENTERED' ? '' : 'RE-ENTERED'));
                  setCurrentPage(1);
                },
              },
              {
                key: 'REJECTED',
                label: 'REJECTED',
                val: stats.rejectedCount,
                icon: 'block',
                bg: 'bg-[#DC2626]',
                ring: 'ring-[#DC2626]',
                selected: gateStatusFilter === 'REJECTED',
                onClick: () => {
                  setGateStatusFilter((p) => (p === 'REJECTED' ? '' : 'REJECTED'));
                  setCurrentPage(1);
                },
              },
            ]}
          />

          {/* Filters Bar — 3 inputs per row (Search, dates, 2 dropdowns, Sort by) */}
          <FilterBar columnsClass="sm:grid-cols-2 lg:grid-cols-3">
            <FilterSearchInput
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setCurrentPage(1);
              }}
              placeholder="Search vehicle, entry ID, operator..."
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
              value={gateStatusFilter}
              onChange={(v) => {
                setGateStatusFilter(v);
                setCurrentPage(1);
              }}
              options={GATE_STATUS_OPTIONS}
              allLabel="All Gate Statuses"
              placeholder="Gate Status"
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
            <SearchableSelect
              value={sortBy}
              onChange={(v) => {
                setSortBy(v || 'newest');
                setCurrentPage(1);
              }}
              options={SORT_OPTIONS}
              placeholder="Sort by"
            />
          </FilterBar>

          {/* Table (Tablet & Laptop) — Fixed column widths so columns never shift across pages */}
          <div className="hidden md:block uws-card rounded-none overflow-hidden">
            <div className="overflow-x-auto">
              <table className="uws-table w-full min-w-[920px] table-fixed text-left border-collapse">
                <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                  <tr>
                    <th className="w-[18%] px-4 py-3">Visit ID / Time</th>
                    <th className="w-[24%] px-4 py-3">Vehicle</th>
                    <th className="w-[14%] px-4 py-3">Entry Type</th>
                    <th className="w-[19%] px-4 py-3">Reason / Type</th>
                    <th className="w-[16%] px-4 py-3">Gate Status</th>
                    <th className="w-[9%] px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {paginatedEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-ink-secondary">
                        No gate entry records found.
                      </td>
                    </tr>
                  ) : (
                    paginatedEntries.map((entry) => {
                      const isReentry =
                        entry.entryType === 'Re-entry' || entry.gateStatus === 'RE-ENTERED';
                      const gateStatusClass =
                        entry.gateStatus === 'ENTERED'
                          ? 'bg-[#16A34A] text-white'
                          : entry.gateStatus === 'RE-ENTERED'
                            ? 'bg-[#7C3AED] text-white'
                            : 'bg-[#DC2626] text-white';
                      return (
                        <tr key={entry.id} className="hover:bg-surface-low transition-colors">
                          <td className="px-4 py-2.5 truncate">
                            <button
                              type="button"
                              onClick={() => navigate(`/main-entry-gate/history/${entry.id}`)}
                              className="font-mono font-bold text-primary dark:text-primary-tint truncate hover:underline text-left block max-w-full cursor-pointer"
                              title={entry.txnNumber && entry.txnNumber !== '—' ? entry.txnNumber : entry.id}
                            >
                              {entry.txnNumber && entry.txnNumber !== '—' ? entry.txnNumber : entry.id}
                            </button>
                            <div className="font-mono text-mono-sm text-ink-secondary truncate">
                              {formatDateTime(entry.enteredAt, entry.enteredTime)}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 truncate">
                            <div className="font-mono font-bold text-ink-primary truncate">
                              {entry.plateNumber}
                            </div>
                            <div className="text-[11px] text-ink-secondary truncate">
                              {entry.vehicleType || 'Commercial Vehicle'}
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                                isReentry
                                  ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                  : 'bg-[#16A34A] text-white border-[#16A34A]'
                              }`}
                            >
                              {isReentry ? 'Re-entry' : 'Entry'}
                            </span>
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
                            <span
                              className={`uws-pill w-[104px] inline-flex items-center justify-center font-mono ${gateStatusClass}`}
                            >
                              {entry.gateStatus}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => navigate(`/main-entry-gate/history/${entry.id}`)}
                              className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint"
                              title="View Entry Details"
                              aria-label="View Entry Details"
                            >
                              <Icon name="open_in_new" size={17} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List (< md) */}
          <div className="md:hidden space-y-2.5">
            {paginatedEntries.length === 0 ? (
              <div className="uws-card rounded-none p-8 text-center text-body-sm text-ink-secondary">
                No gate entry records found.
              </div>
            ) : (
              paginatedEntries.map((entry) => {
                const isReentry =
                  entry.entryType === 'Re-entry' || entry.gateStatus === 'RE-ENTERED';
                const gateStatusClass =
                  entry.gateStatus === 'ENTERED'
                    ? 'bg-[#16A34A] text-white'
                    : entry.gateStatus === 'RE-ENTERED'
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#DC2626] text-white';
                return (
                  <div key={entry.id} className="uws-card rounded-none p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-title-md text-ink-primary truncate">
                          {entry.plateNumber}
                        </div>
                        <div className="font-mono text-[11px] text-ink-secondary truncate">
                          {entry.id}
                        </div>
                      </div>
                      <span
                        className={`uws-pill w-[100px] inline-flex items-center justify-center font-mono shrink-0 ${gateStatusClass}`}
                      >
                        {entry.gateStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                          isReentry
                            ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                            : 'bg-[#16A34A] text-white border-[#16A34A]'
                        }`}
                      >
                        {isReentry ? 'Re-entry' : 'Entry'}
                      </span>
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
                        {formatDateTime(entry.enteredAt, entry.enteredTime)}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/main-entry-gate/history/${entry.id}`)}
                        className="h-9 px-2.5 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center gap-1 text-primary dark:text-primary-tint font-semibold"
                      >
                        <Icon name="open_in_new" size={14} />
                        Details
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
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
