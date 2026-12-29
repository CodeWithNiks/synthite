import React, { useMemo, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { BayOperationShell } from '../../components/bay-operator/BayOperationShell';
import { getSessionBayId, getBayDisplay, getBayDisplayAny, isSameBay } from '../../utils/bayDisplay';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { getInvoiceNumbersLabel, getPoNumbersLabel } from '../../models/vehicleRegistrationModel';
import { sortRows } from '../../utils/sortRows';
import { BAY_FILTER_OPTIONS } from '../../utils/bayOptions';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First', get: (r) => `${r.date || ''} ${r.startedAt || ''}`.trim(), dir: 'desc' },
  { value: 'oldest', label: 'Oldest First', get: (r) => `${r.date || ''} ${r.startedAt || ''}`.trim(), dir: 'asc' },
  { value: 'vehicle_asc', label: 'Vehicle No. (A–Z)', get: (r) => r.vehicleNumber, dir: 'asc' },
  { value: 'vehicle_desc', label: 'Vehicle No. (Z–A)', get: (r) => r.vehicleNumber, dir: 'desc' },
  { value: 'net_desc', label: 'Net Weight (High–Low)', get: (r) => Number(r.totalNetKg) || 0, dir: 'desc' },
  { value: 'net_asc', label: 'Net Weight (Low–High)', get: (r) => Number(r.totalNetKg) || 0, dir: 'asc' },
];

const OPERATION_OPTIONS = [
  { value: 'loading', label: 'Loading' },
  { value: 'unloading', label: 'Unloading' },
];

// Anomalies of a bay operation: anomaly weights + anomaly weighments (runs stopped by the camera).
const getAnomalyCount = (rec) =>
  (rec.weights || []).filter((w) => w.anomalyDetected).length + (rec.anomalyWeighments || []).length;

const STATUS_OPTIONS = [
  { value: 'COMPLETED', label: 'COMPLETED' },
  { value: 'BAY IN', label: 'BAY IN' },
  { value: 'REJECTED', label: 'REJECTED' },
];

const ANOMALY_OPTIONS = [
  { value: 'yes', label: 'Anomaly Found' },
  { value: 'no', label: 'No Anomaly' },
];

function getBayStatusVariant(status) {
  if (status === 'COMPLETED') return 'success';
  if (status === 'BAY IN') return 'info';
  if (status === 'REJECTED') return 'error';
  return 'neutral';
}

export function BayOperatorHistoryPage({ session, mode = 'microweighment' }) {
  const navigate = useNavigate();
  // Bay operator login: same records, limited to the operator's own bay, with the sidebar.
  // Admin: same records for every bay (Bay filter), admin sidebar, read-only.
  const isAdmin = mode === 'admin';
  const isBayOps = mode === 'bay-ops' || isAdmin;
  const basePath = isAdmin
    ? '/admin/bay-operator/weighments'
    : isBayOps
      ? '/bay-operator/weighments'
      : '/microweighment-operator/history';
  const [bayFilter, setBayFilter] = useState('');
  const terminalPath = isBayOps ? '/bay-operator/terminal' : '/microweighment-operator/terminal';
  const assignedBayId = isBayOps && !isAdmin ? getSessionBayId(session) || 'BAY-01' : null;
  const assignedBay = isBayOps ? getBayDisplay(assignedBayId) : null;
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [operationFilter, setOperationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [anomalyFilter, setAnomalyFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const allRecords = useMemo(() => {
    const all = bayOperatorHistoryService.getAll();
    return assignedBayId ? all.filter((r) => isSameBay(r.allottedBay, assignedBayId)) : all;
  }, [isBayOps, assignedBayId]);

  const stats = useMemo(() => {
    const total = allRecords.length;
    const completedCount = allRecords.filter((r) => r.status === 'COMPLETED').length;
    const bayInCount = allRecords.filter((r) => r.status === 'BAY IN').length;
    const rejectedCount = allRecords.filter((r) => r.status === 'REJECTED').length;
    const anomalyCount = allRecords.filter((r) => r.hasAnomaly || getAnomalyCount(r) > 0).length;
    return { total, completedCount, bayInCount, rejectedCount, anomalyCount };
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((rec) => {
      const recDate = rec.date || '';
      if (fromDate && recDate < fromDate) return false;
      if (endDate && recDate > endDate) return false;
      if (operationFilter && rec.operationType !== operationFilter) return false;
      if (statusFilter && rec.status !== statusFilter) return false;
      const anyAnomaly = rec.hasAnomaly || getAnomalyCount(rec) > 0;
      if (anomalyFilter === 'yes' && !anyAnomaly) return false;
      if (anomalyFilter === 'no' && anyAnomaly) return false;
      if (bayFilter && !isSameBay(rec.allottedBay, bayFilter)) return false;
      if (!q) return true;
      return (
        (rec.txnNumber || '').toLowerCase().includes(q) ||
        (rec.vehicleNumber || '').toLowerCase().includes(q) ||
        (rec.driverName || '').toLowerCase().includes(q) ||
        (rec.allottedBay || '').toLowerCase().includes(q)
      );
    });
  }, [allRecords, searchQuery, fromDate, endDate, operationFilter, statusFilter, anomalyFilter, bayFilter]);

  const sortedRows = useMemo(() => sortRows(filteredRecords, sortBy, SORT_OPTIONS), [filteredRecords, sortBy]);
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  return (
    <BayOperationShell isBayOps={isBayOps} admin={isAdmin} session={session}>

      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-3">
          {/* Header Card */}
          <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!isAdmin && (
              <button
                type="button"
                onClick={() => navigate(terminalPath)}
                className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={16} />
                Back
              </button>
              )}
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">
                  {isBayOps ? 'Micro-Weighment Records' : 'Bay Operation Listing'}
                </h1>
                <div className="font-mono text-mono-sm text-primary dark:text-primary-tint font-bold">
                  {filteredRecords.length} RECORDS
                  {assignedBay ? ` · ${assignedBay.label || assignedBayId}` : ''}
                  {isAdmin ? ` · ${bayFilter ? BAY_FILTER_OPTIONS.find((b) => b.value === bayFilter)?.label || bayFilter : 'ALL BAYS'}` : ''}
                </div>
              </div>
            </div>

            {!isBayOps && (
              <button
                type="button"
                onClick={() => navigate(terminalPath)}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
              >
                <Icon name="play_arrow" size={16} />
                Start New Bay Operation
              </button>
              )}
          </div>

          {/* Summary KPI Strip */}
          <SummaryKpiStrip
            columnsClass="grid-cols-2 lg:grid-cols-5"
            cards={[
              { label: 'TOTAL OPERATIONS', val: stats.total, icon: 'warehouse', bg: 'bg-[#1D4ED8]' },
              {
                label: 'COMPLETED',
                val: stats.completedCount,
                icon: 'check_circle',
                bg: 'bg-[#16A34A]',
              },
              {
                label: 'BAY IN (PENDING)',
                val: stats.bayInCount,
                icon: 'hourglass_top',
                bg: 'bg-[#0F766E]',
              },
              {
                label: 'REJECTED',
                val: stats.rejectedCount,
                icon: 'block',
                bg: 'bg-[#DC2626]',
              },
              {
                label: 'ANOMALIES',
                val: stats.anomalyCount,
                icon: 'warning',
                bg: 'bg-[#EA580C]',
                onClick: () => {
                  setAnomalyFilter((p) => (p === 'yes' ? '' : 'yes'));
                  setCurrentPage(1);
                },
                selected: anomalyFilter === 'yes',
                ring: 'ring-[#EA580C]',
              },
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
              placeholder="Search Visit ID, vehicle, bay..."
            />
            {isAdmin && (
              <SearchableSelect
                value={bayFilter}
                onChange={(v) => {
                  setBayFilter(v);
                  setCurrentPage(1);
                }}
                options={BAY_FILTER_OPTIONS}
                allValue=""
                allLabel="All Bays"
                placeholder="Bay"
              />
            )}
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
              value={operationFilter}
              onChange={(v) => {
                setOperationFilter(v);
                setCurrentPage(1);
              }}
              options={OPERATION_OPTIONS}
              allValue=""
              allLabel="All Operations"
              placeholder="Operation"
              searchable={false}
            />
            <SearchableSelect
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setCurrentPage(1);
              }}
              options={STATUS_OPTIONS}
              allValue=""
              allLabel="All Statuses"
              placeholder="Status"
              searchable={false}
            />
            <SearchableSelect
              value={anomalyFilter}
              onChange={(v) => {
                setAnomalyFilter(v);
                setCurrentPage(1);
              }}
              options={ANOMALY_OPTIONS}
              allValue=""
              allLabel="All Screening"
              placeholder="Anomaly"
              searchable={false}
            />
          </FilterBar>

          {/* Table (Tablet & Laptop) — Fixed column widths */}
          <div className="hidden md:block uws-card rounded-none overflow-hidden">
            <div className="overflow-x-auto">
              <table className="uws-table w-full min-w-[1440px] table-fixed text-left border-collapse">
                <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                  <tr>
                    <th className="w-[12%] px-4 py-3">Weighment ID</th>
                    <th className="w-[13%] px-4 py-3">Visit ID / Time</th>
                    <th className="w-[9%] px-4 py-3">Bay</th>
                    <th className="w-[11%] px-4 py-3">Vehicle</th>
                    <th className="w-[12%] px-4 py-3">Operation / Type</th>
                    <th className="w-[12%] px-4 py-3">Invoice / PO Number</th>
                    <th className="w-[10%] px-4 py-3">Weights / Net</th>
                    <th className="w-[8%] px-4 py-3">Anomaly</th>
                    <th className="w-[8%] px-4 py-3">Bay Status</th>
                    <th className="w-[5%] px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {paginatedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-ink-secondary">
                        <TableEmptyState message="No bay operation records found." />
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-surface-low transition-colors">
                        <td className="px-4 py-2.5 truncate">
                          <span className="font-mono font-bold text-ink-primary truncate block max-w-full" title={rec.id}>
                            {rec.id}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <span className="font-mono font-bold text-primary dark:text-primary-tint truncate block max-w-full"
                            title={rec.txnNumber}
                          >
                            {rec.txnNumber}
                          </span>
                          <div className="font-mono text-mono-sm text-ink-secondary truncate">
                            {formatDateTime(rec.date, rec.startedAt)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="font-mono font-bold text-ink-primary truncate">
                            {getBayDisplayAny(rec.allottedBay)?.code || rec.allottedBay || '—'}
                          </div>
                          <div className="text-mono-sm text-ink-secondary truncate">
                            {getBayDisplayAny(rec.allottedBay)?.name || ''}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="font-mono font-bold text-ink-primary truncate">
                            {rec.vehicleNumber}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {rec.vehicleTypeLabel}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="capitalize font-semibold text-ink-primary truncate">
                            {rec.operationType}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {rec.operationType === 'loading'
                              ? 'Loading — no weighment'
                              : rec.specialMicroWeighment
                                ? 'Special Micro-Weighment'
                                : 'Normal Bay'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div
                            className="font-mono font-semibold text-ink-primary truncate"
                            title={getInvoiceNumbersLabel(rec.invoices)}
                          >
                            {getInvoiceNumbersLabel(rec.invoices)}
                          </div>
                          <div
                            className="font-mono text-[11px] text-ink-secondary truncate"
                            title={getPoNumbersLabel(rec.invoices)}
                          >
                            {getPoNumbersLabel(rec.invoices)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="font-mono font-bold text-ink-primary truncate">
                            {rec.totalNetKg > 0 ? `${rec.totalNetKg.toFixed(2)} KG` : '—'}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {rec.weights.length > 0
                              ? `${rec.weights.length} weight(s)`
                              : 'Not Started'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          {(() => {
                            const n = getAnomalyCount(rec);
                            if (rec.operationType === 'loading') {
                              return <span className="text-ink-secondary">—</span>;
                            }
                            return n > 0 || rec.hasAnomaly ? (
                              <StatusBadge variant="error">Anomaly</StatusBadge>
                            ) : (
                              <StatusBadge variant="success">Clear</StatusBadge>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            variant={getBayStatusVariant(rec.status)}
                            className="w-[96px]"
                          >
                            {rec.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`${basePath}/${rec.id}`)}
                            className="h-8 w-8 hover:text-primary-container transition-colors inline-flex items-center justify-center text-primary dark:text-primary-tint"
                            title="View Bay Operation Details"
                            aria-label="View Bay Operation Details"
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
            {paginatedRecords.length === 0 ? (
              <div className="uws-card rounded-none p-6 text-center text-body-sm text-ink-secondary">
                No bay operation records found.
              </div>
            ) : (
              paginatedRecords.map((rec) => (
                <div key={rec.id} className="uws-card rounded-none p-3.5 space-y-2 text-body-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-primary dark:text-primary-tint truncate block max-w-full"
                      >
                        {rec.txnNumber}
                      </span>
                      <div className="font-mono font-bold text-ink-primary">
                        {rec.vehicleNumber}
                      </div>
                    </div>
                    <StatusBadge variant={getBayStatusVariant(rec.status)}>
                      {rec.status}
                    </StatusBadge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-secondary">
                    <span className="capitalize">
                      {rec.operationType} ·{' '}
                      {rec.specialMicroWeighment ? 'Special Micro' : 'Normal Bay'}
                      {getAnomalyCount(rec) > 0 && (
                        <span className="ml-1.5 font-semibold text-[#DC2626]">· Anomaly</span>
                      )}
                    </span>
                    <span className="font-mono font-semibold text-ink-primary">
                      {rec.totalNetKg > 0 ? `${rec.totalNetKg.toFixed(2)} KG` : 'Not Started'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-ink-secondary pt-1 border-t border-border-subtle">
                    <span className="font-mono">
                      {formatDateTime(rec.date, rec.startedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`${basePath}/${rec.id}`)}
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

          {/* Pagination */}
          {filteredRecords.length > 0 && (
            <Pagination
              totalItems={filteredRecords.length}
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
    </BayOperationShell>
  );
}
