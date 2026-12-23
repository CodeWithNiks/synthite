import React, { useMemo, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { getPoNumbersLabel } from '../../models/vehicleRegistrationModel';

const OPERATION_OPTIONS = [
  { value: 'loading', label: 'Loading' },
  { value: 'unloading', label: 'Unloading' },
];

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

export function BayOperatorHistoryPage({ session }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [operationFilter, setOperationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [anomalyFilter, setAnomalyFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const allRecords = useMemo(() => bayOperatorHistoryService.getAll(), []);

  const stats = useMemo(() => {
    const total = allRecords.length;
    const completedCount = allRecords.filter((r) => r.status === 'COMPLETED').length;
    const bayInCount = allRecords.filter((r) => r.status === 'BAY IN').length;
    const rejectedCount = allRecords.filter((r) => r.status === 'REJECTED').length;
    return { total, completedCount, bayInCount, rejectedCount };
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((rec) => {
      const recDate = rec.date || '';
      if (fromDate && recDate < fromDate) return false;
      if (endDate && recDate > endDate) return false;
      if (operationFilter && rec.operationType !== operationFilter) return false;
      if (statusFilter && rec.status !== statusFilter) return false;
      if (anomalyFilter === 'yes' && !rec.hasAnomaly) return false;
      if (anomalyFilter === 'no' && rec.hasAnomaly) return false;
      if (!q) return true;
      return (
        (rec.txnNumber || '').toLowerCase().includes(q) ||
        (rec.vehicleNumber || '').toLowerCase().includes(q) ||
        (rec.driverName || '').toLowerCase().includes(q) ||
        (rec.allottedBay || '').toLowerCase().includes(q)
      );
    });
  }, [allRecords, searchQuery, fromDate, endDate, operationFilter, statusFilter, anomalyFilter]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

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
                onClick={() => navigate('/microweighment-operator/terminal')}
                className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={16} />
                Back
              </button>
              <div>
                <h1 className="font-display text-headline-md text-ink-primary">
                  Bay Operation Listing
                </h1>
                <div className="font-mono text-mono-sm text-primary dark:text-primary-tint font-bold">
                  {filteredRecords.length} RECORDS
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/microweighment-operator/terminal')}
              className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="play_arrow" size={16} />
              Start New Bay Operation
            </button>
          </div>

          {/* Summary KPI Strip */}
          <SummaryKpiStrip
            columnsClass="grid-cols-2 lg:grid-cols-4"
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
            ]}
          />

          {/* Filters Bar */}
          <FilterBar columnsClass="sm:grid-cols-2 lg:grid-cols-6">
            <FilterSearchInput
              value={searchQuery}
              onChange={(v) => {
                setSearchQuery(v);
                setCurrentPage(1);
              }}
              placeholder="Search Visit ID, vehicle, bay..."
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
              value={operationFilter}
              onChange={(v) => {
                setOperationFilter(v);
                setCurrentPage(1);
              }}
              options={OPERATION_OPTIONS}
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
              allLabel="All Screening"
              placeholder="Anomaly"
              searchable={false}
            />
          </FilterBar>

          {/* Table (Tablet & Laptop) — Fixed column widths */}
          <div className="hidden md:block uws-card rounded-none overflow-hidden">
            <div className="overflow-x-auto">
              <table className="uws-table w-full min-w-[960px] table-fixed text-left border-collapse">
                <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                  <tr>
                    <th className="w-[15%] px-4 py-3">Visit ID / Time</th>
                    <th className="w-[18%] px-4 py-3">Vehicle</th>
                    <th className="w-[18%] px-4 py-3">Operation / Type</th>
                    <th className="w-[13%] px-4 py-3">Invoice Number</th>
                    <th className="w-[14%] px-4 py-3">Weights / Net</th>
                    <th className="w-[14%] px-4 py-3">Bay Status</th>
                    <th className="w-[8%] px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {paginatedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-ink-secondary">
                        No bay operation records found.
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-surface-low transition-colors">
                        <td className="px-4 py-2.5 truncate">
                          <button
                            type="button"
                            onClick={() => navigate(`/microweighment-operator/history/${rec.id}`)}
                            className="font-mono font-bold text-primary dark:text-primary-tint truncate hover:underline text-left block max-w-full cursor-pointer"
                            title={rec.txnNumber}
                          >
                            {rec.txnNumber}
                          </button>
                          <div className="font-mono text-mono-sm text-ink-secondary truncate">
                            {formatDateTime(rec.date, rec.startedAt)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="font-mono font-bold text-ink-primary truncate">
                            {rec.vehicleNumber}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {rec.vehicleTypeLabel} · {rec.allottedBay}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div className="capitalize font-semibold text-ink-primary truncate">
                            {rec.operationType}
                            {rec.invoices?.[0]?.invoiceNumber
                              ? ` · ${rec.invoices[0].invoiceNumber}`
                              : ''}
                          </div>
                          <div className="text-[11px] text-ink-secondary truncate">
                            {rec.specialMicroWeighment ? 'Special Micro-Weighment' : 'Standard'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 truncate">
                          <div
                            className="font-mono font-semibold text-ink-primary truncate"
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
                          <StatusBadge
                            variant={getBayStatusVariant(rec.status)}
                            className="w-[104px] h-7 justify-center"
                          >
                            {rec.status}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`/microweighment-operator/history/${rec.id}`)}
                            className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint"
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
                      <button
                        type="button"
                        onClick={() => navigate(`/microweighment-operator/history/${rec.id}`)}
                        className="font-mono font-bold text-primary dark:text-primary-tint truncate hover:underline text-left block max-w-full"
                      >
                        {rec.txnNumber}
                      </button>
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
                      {rec.specialMicroWeighment ? 'Special Micro' : 'Standard'}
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
                      onClick={() => navigate(`/microweighment-operator/history/${rec.id}`)}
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
    </div>
  );
}
