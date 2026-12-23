import React, { useEffect, useMemo, useState } from 'react';
import { formatDate } from '../../utils/dateFormat';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { ExportModal, exportRecords } from '../../components/common/ExportModal';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../components/common/Toast';
import {
  ENTRY_REASONS,
  INSIDE_COMPANIES,
  TRANSACTION_TYPES,
  VEHICLE_TYPES,
  getInvoicePoNumber,
  getPoNumbersLabel,
} from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';

const ENTRY_TYPE_OPTIONS = [
  { value: 'Entry', label: 'Entry' },
  { value: 'Re-entry', label: 'Re-entry' },
];

const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Date: Newest first' },
  { value: 'date_asc', label: 'Date: Oldest first' },
  { value: 'txn_asc', label: 'Visit ID: Ascending' },
  { value: 'txn_desc', label: 'Visit ID: Descending' },
  { value: 'vehicle_asc', label: 'Vehicle: A to Z' },
];

function expandRecordsToEntries(records) {
  const rows = [];
  records.forEach((rec) => {
    const rawInvoices = Array.isArray(rec.invoices) && rec.invoices.length > 0 ? rec.invoices : [null];
    // No Weighment and Courier vehicles carry multiple invoices in a single entry
    const invoices =
      rec.transactionType === 'courier' || rec.transactionType === 'no_weighment'
        ? [rawInvoices[0]]
        : rawInvoices;
    const txnSuffix = String(rec.txnNumber || rec.id).replace(/^(?:TXN|SYN)-\d+-/, '');
    invoices.forEach((inv, idx) => {
      const entryType =
        idx > 0
          ? 'Re-entry'
          : rec.entryCategory === 'Re-entry' || rec.isReentry || rec.status === 'RE-ENTRY'
            ? 'Re-entry'
            : 'Entry';
      const poNumber = inv ? getInvoicePoNumber(inv) || '—' : '—';
      const entryId = `ENT-${txnSuffix}-${String(idx + 1).padStart(2, '0')}`;
      rows.push({
        ...rec,
        rowKey: `${rec.id}-inv-${idx}`,
        entryId,
        invoiceIndex: idx,
        invoice: inv,
        entryType,
        poNumber,
      });
    });
  });
  return rows;
}

export function VehicleListingPage({ session }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const [search, setSearch] = useState(
    () => searchParams.get('search') || location.state?.initialSearch || ''
  );
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entryTypeFilter, setEntryTypeFilter] = useState('all');
  const [transactionFilter, setTransactionFilter] = useState('all');
  const [entryReasonFilter, setEntryReasonFilter] = useState('all');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);

  const plantRecords = useMemo(
    () => expandRecordsToEntries(vehicleRegistrationService.getAll(session?.plantId)),
    [session?.plantId]
  );

  const baseFilteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plantRecords.filter((rec) => {
      if (fromDate && rec.registeredDate < fromDate) return false;
      if (endDate && rec.registeredDate > endDate) return false;
      if (transactionFilter !== 'all' && rec.transactionType !== transactionFilter) return false;
      if (entryReasonFilter !== 'all' && rec.entryReason !== entryReasonFilter) return false;
      if (vehicleTypeFilter !== 'all' && rec.vehicleType !== vehicleTypeFilter) return false;

      if (q) {
        const materialText = rec.invoice
          ? `${rec.invoice.materialName || ''} ${rec.poNumber}`
          : '';
        const haystack =
          `${rec.txnNumber} ${rec.entryId} ${rec.vehicleNumber} ${rec.driverName} ${rec.driverPhone} ${materialText}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    plantRecords,
    search,
    fromDate,
    endDate,
    transactionFilter,
    entryReasonFilter,
    vehicleTypeFilter,
  ]);

  const entryTypeCounts = useMemo(() => {
    const counts = { Entry: 0, 'Re-entry': 0 };
    baseFilteredRecords.forEach((rec) => {
      counts[rec.entryType] = (counts[rec.entryType] || 0) + 1;
    });
    return counts;
  }, [baseFilteredRecords]);

  const filteredRecords = useMemo(() => {
    const list =
      entryTypeFilter === 'all'
        ? [...baseFilteredRecords]
        : baseFilteredRecords.filter((rec) => rec.entryType === entryTypeFilter);

    list.sort((a, b) => {
      if (sortBy === 'date_asc') {
        return String(a.registeredDate || '').localeCompare(String(b.registeredDate || ''));
      }
      if (sortBy === 'txn_asc') {
        return String(a.txnNumber || '').localeCompare(String(b.txnNumber || ''));
      }
      if (sortBy === 'txn_desc') {
        return String(b.txnNumber || '').localeCompare(String(a.txnNumber || ''));
      }
      if (sortBy === 'vehicle_asc') {
        return String(a.vehicleNumber || '').localeCompare(String(b.vehicleNumber || ''));
      }
      // default: date_desc
      return String(b.registeredDate || '').localeCompare(String(a.registeredDate || ''));
    });

    return list;
  }, [baseFilteredRecords, entryTypeFilter, sortBy]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    fromDate,
    endDate,
    entryTypeFilter,
    transactionFilter,
    entryReasonFilter,
    vehicleTypeFilter,
    sortBy,
    pageSize,
  ]);

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [
    search,
    fromDate,
    endDate,
    entryTypeFilter,
    transactionFilter,
    entryReasonFilter,
    vehicleTypeFilter,
    sortBy,
    currentPage,
    pageSize,
  ]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  const [exportModalOpen, setExportModalOpen] = useState(false);

  const handleOpenExport = () => {
    if (filteredRecords.length === 0) {
      showToast({
        variant: 'warning',
        title: 'Nothing to Export',
        message: 'No records match the current filters.',
      });
      return;
    }
    setExportModalOpen(true);
  };

  const handleExportFormat = (format) => {
    const headers = [
      'Entry ID',
      'Visit ID',
      'Date',
      'Plant',
      'Vehicle Number',
      'Vehicle Type',
      'Entry Type',
      'Transaction Type',
      'Entry Reason',
      'Invoice Number',
      'Driver Name',
      'Driver Phone',
      'Details',
    ];

    const rows = filteredRecords.map((r) => [
      r.entryId,
      r.txnNumber,
      r.registeredDate,
      r.plantName,
      r.vehicleNumber,
      r.vehicleTypeLabel || r.vehicleType,
      r.entryType,
      r.transactionType,
      r.entryReason,
      r.poNumber,
      r.driverName,
      r.driverPhone,
      r.invoice
        ? r.invoice.materialName
          ? `${r.invoice.materialName} (${r.invoice.quantity} ${r.invoice.unit})`
          : INSIDE_COMPANIES.find((c) => c.value === r.invoice.insideCompany)?.label ||
            r.invoice.insideCompany ||
            '—'
        : '—',
    ]);

    exportRecords({
      format,
      headers,
      rows,
      filenameBase: `vehicle-listing-${session?.plantId || 'plant'}`,
    });
    setExportModalOpen(false);

    showToast({
      variant: 'success',
      title: 'Export Complete',
      message: `Exported ${filteredRecords.length} record(s) as ${format === 'excel' ? 'Excel' : 'CSV'}.`,
    });
  };

  const handleClearFilters = () => {
    setSearch('');
    setFromDate('');
    setEndDate('');
    setEntryTypeFilter('all');
    setTransactionFilter('all');
    setEntryReasonFilter('all');
    setVehicleTypeFilter('all');
    setSortBy('date_desc');
  };

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-4">
          {/* Header & Export */}
          <div className="uws-card rounded-none p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">Vehicle Listing</h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5 flex items-center gap-2">
                  <span>PLANT: {session?.plantName || 'TastePark Plant'}</span>
                  <span>·</span>
                  <span className="text-primary-container font-bold">
                    {filteredRecords.length} RECORDS
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/vehicle-entry-operator/vehicle-registration')}
                  className="uws-btn-primary rounded-none h-9 px-3 text-body-sm"
                >
                  <Icon name="add" size={17} />
                  Add Vehicle
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/vehicle-entry-operator/re-entry')}
                  className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                >
                  <Icon name="replay" size={17} />
                  Add Re-entry
                </button>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={handleOpenExport}
                  className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
                >
                  <Icon name="download" size={17} />
                  Export
                </button>
              </div>
            </div>

            {/* Summary KPI Cards: Total, Entry & Re-entry */}
            <SummaryKpiStrip
              columnsClass="grid-cols-1 sm:grid-cols-3"
              cards={[
                {
                  key: 'TOTAL',
                  label: 'TOTAL',
                  val: baseFilteredRecords.length,
                  icon: 'local_shipping',
                  bg: 'bg-[#1D4ED8]',
                  onClick: () => setEntryTypeFilter('all'),
                },
                {
                  key: 'Entry',
                  label: 'ENTRY',
                  val: entryTypeCounts.Entry || 0,
                  icon: 'login',
                  bg: 'bg-[#16A34A]',
                  onClick: () =>
                    setEntryTypeFilter((prev) => (prev === 'Entry' ? 'all' : 'Entry')),
                },
                {
                  key: 'Re-entry',
                  label: 'RE-ENTRY',
                  val: entryTypeCounts['Re-entry'] || 0,
                  icon: 'replay',
                  bg: 'bg-[#7C3AED]',
                  onClick: () =>
                    setEntryTypeFilter((prev) => (prev === 'Re-entry' ? 'all' : 'Re-entry')),
                },
              ]}
            />

            {/* Filters Bar (2 rows of 4 on desktop) */}
            <FilterBar columnsClass="sm:grid-cols-2 lg:grid-cols-4">
              <FilterSearchInput
                value={search}
                onChange={(v) => setSearch(v)}
                placeholder="Search vehicle, visit ID, driver..."
              />

              <CustomDatePicker
                value={fromDate}
                onChange={setFromDate}
                maxDate={endDate || undefined}
                placeholder="From date"
              />

              <CustomDatePicker
                value={endDate}
                onChange={setEndDate}
                minDate={fromDate || undefined}
                placeholder="End date"
              />

              <SearchableSelect
                value={entryTypeFilter}
                onChange={setEntryTypeFilter}
                options={ENTRY_TYPE_OPTIONS}
                allLabel="All entry types"
                placeholder="Entry type"
                searchable={false}
              />

              <SearchableSelect
                value={transactionFilter}
                onChange={setTransactionFilter}
                options={TRANSACTION_TYPES}
                allLabel="All transaction types"
                placeholder="Transaction type"
              />

              <SearchableSelect
                value={entryReasonFilter}
                onChange={setEntryReasonFilter}
                options={ENTRY_REASONS}
                allLabel="All entry reasons"
                placeholder="Entry reason"
                searchable={false}
              />

              <SearchableSelect
                value={vehicleTypeFilter}
                onChange={setVehicleTypeFilter}
                options={VEHICLE_TYPES}
                allLabel="All vehicle types"
                placeholder="Vehicle type"
              />

              <SearchableSelect
                value={sortBy}
                onChange={setSortBy}
                options={SORT_OPTIONS}
                placeholder="Sort by"
                searchable={false}
                hideClear
              />
            </FilterBar>

            {/* Table — fixed column widths with ellipsis truncation + responsive horizontal scroll */}
            <div className="uws-card rounded-none overflow-x-auto">
              <table className="uws-table w-full min-w-[960px] table-fixed text-left border-collapse">
                <thead>
                  <tr className="bg-primary text-primary-foreground border-b border-primary text-label-sm uppercase">
                    <th className="w-[14%] px-4 py-3 truncate">Visit ID / Date</th>
                    <th className="w-[12%] px-4 py-3 truncate">Entry ID</th>
                    <th className="w-[17%] px-4 py-3 truncate">Vehicle</th>
                    <th className="w-[11%] px-4 py-3 truncate">Entry Type</th>
                    <th className="w-[14%] px-4 py-3 truncate">Type / Reason</th>
                    <th className="w-[13%] px-4 py-3 truncate">Invoice Number</th>
                    <th className="w-[13%] px-4 py-3 truncate">Driver</th>
                    <th className="w-[6%] px-4 py-3 text-right truncate">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {isLoading ? (
                    Array.from({ length: Math.min(pageSize, 6) }, (_, idx) => (
                      <tr key={`skeleton-${idx}`} className="animate-pulse">
                        <td className="px-4 py-3">
                          <div className="h-4 w-28 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-20 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-24 bg-surface-medium rounded-none" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-32 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-24 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-16 bg-surface-medium rounded-none" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-24 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-16 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-24 bg-surface-medium rounded-none" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-28 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-20 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="h-6 w-6 bg-surface-medium rounded-none ml-auto" />
                        </td>
                      </tr>
                    ))
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-ink-secondary">
                        No vehicles match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((rec) => (
                      <tr
                        key={rec.rowKey}
                        className="hover:bg-surface/70 transition-colors duration-state ease-state"
                      >
                        <td className="px-4 py-3 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/vehicle-entry-operator/vehicle-listing/${rec.id}?entry=${rec.invoiceIndex}`,
                                {
                                  state: {
                                    invoiceIndex: rec.invoiceIndex,
                                    entryId: rec.entryId,
                                    entryType: rec.entryType,
                                  },
                                }
                              )
                            }
                            className="font-mono text-mono-md text-primary dark:text-primary-tint font-medium truncate hover:underline text-left block max-w-full cursor-pointer"
                            title={rec.txnNumber}
                          >
                            {rec.txnNumber}
                          </button>
                          <div className="font-mono text-mono-sm text-ink-secondary truncate">
                            {formatDate(rec.registeredDate)}
                          </div>
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/vehicle-entry-operator/vehicle-listing/${rec.id}?entry=${rec.invoiceIndex}`,
                                {
                                  state: {
                                    invoiceIndex: rec.invoiceIndex,
                                    entryId: rec.entryId,
                                    entryType: rec.entryType,
                                  },
                                }
                              )
                            }
                            className="font-mono text-mono-sm font-bold text-ink-primary hover:text-primary dark:hover:text-primary-tint truncate hover:underline text-left block max-w-full cursor-pointer"
                            title={rec.entryId}
                          >
                            {rec.entryId}
                          </button>
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <div
                            className="font-mono text-mono-md text-ink-primary font-semibold truncate"
                            title={rec.vehicleNumber}
                          >
                            {rec.vehicleNumber}
                          </div>
                          <div className="text-body-sm text-ink-secondary truncate" title={rec.vehicleTypeLabel || rec.vehicleType}>
                            {rec.vehicleTypeLabel || rec.vehicleType}
                          </div>
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <span
                            className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                              rec.entryType === 'Re-entry'
                                ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                : 'bg-[#16A34A] text-white border-[#16A34A]'
                            }`}
                          >
                            {rec.entryType}
                          </span>
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <div className="capitalize font-medium text-ink-primary truncate">
                            {rec.transactionType.replace('_', ' ')}
                          </div>
                          <div className="capitalize text-ink-secondary truncate">{rec.entryReason}</div>
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <div
                            className="font-mono text-mono-sm font-semibold text-ink-primary truncate"
                            title={rec.poNumber}
                          >
                            {rec.poNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <div className="text-ink-primary font-medium truncate" title={rec.driverName}>
                            {rec.driverName}
                          </div>
                          <div className="font-mono text-mono-sm text-ink-secondary truncate">
                            {rec.driverPhone}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/vehicle-entry-operator/vehicle-listing/${rec.id}?entry=${rec.invoiceIndex}`,
                                {
                                  state: {
                                    invoiceIndex: rec.invoiceIndex,
                                    entryId: rec.entryId,
                                    entryType: rec.entryType,
                                  },
                                }
                              )
                            }
                            title="View Details"
                            aria-label="View Details"
                            className="inline-flex items-center justify-center p-1.5 text-primary hover:text-primary-container hover:bg-secondary-container transition-colors duration-state ease-state"
                          >
                            <Icon name="open_in_new" size={18} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              totalItems={filteredRecords.length}
              currentPage={currentPage}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
        </div>
      </main>

      <ExportModal
        isOpen={exportModalOpen}
        recordCount={filteredRecords.length}
        onClose={() => setExportModalOpen(false)}
        onSelectFormat={handleExportFormat}
      />
    </div>
  );
}
