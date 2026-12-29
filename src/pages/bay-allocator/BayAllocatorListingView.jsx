import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, formatDateTime, formatTime } from '../../utils/dateFormat';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { ExportModal, exportRecords } from '../../components/common/ExportModal';
import { RejectAllocationModal } from '../../components/bay-allocator/RejectAllocationModal';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { useToast } from '../../components/common/Toast';
import { BayAllotmentDrawer } from '../../drawers/bay-allocator/BayAllotmentDrawer';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { BAY_MASTER, ENTRY_REASONS, VEHICLE_TYPES } from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { BAY_ALLOCATOR_NAV } from './bayAllocatorNav';
import {
  BAY_ALLOCATOR_STATUS_CARDS,
  BAY_ALLOCATOR_STATUS_OPTIONS,
  BAY_ALLOCATOR_STATUS_PILLS,
  expandBayAllocatorEntries,
} from './bayAllocatorHelpers';
import { sortRows } from '../../utils/sortRows';
import { formatQuantityKg } from '../../utils/quantity';
import { ADMIN_NAV } from '../admin/adminNav';

const SORT_OPTIONS = [
  { value: 'default', label: 'Default Order' },
  { value: 'newest', label: 'Newest First', get: (r) => `${r.registeredDate || ''} ${r.entryTime || ''}`.trim(), dir: 'desc' },
  { value: 'oldest', label: 'Oldest First', get: (r) => `${r.registeredDate || ''} ${r.entryTime || ''}`.trim(), dir: 'asc' },
  { value: 'slot', label: 'Slot Time (Earliest)', get: (r) => (r.allotment ? `${r.allotment.date} ${r.allotment.time}` : ''), dir: 'asc' },
  { value: 'vehicle_asc', label: 'Vehicle No. (A–Z)', get: (r) => r.vehicleNumber, dir: 'asc' },
  { value: 'vehicle_desc', label: 'Vehicle No. (Z–A)', get: (r) => r.vehicleNumber, dir: 'desc' },
];

const AWAITING_SLA_CARDS = [
  { key: 'on_track', label: 'ON TRACK', icon: 'check_circle', bg: 'bg-[#16A34A]', ring: 'ring-[#16A34A]' },
  { key: 'warning', label: 'WARNING', icon: 'warning', bg: 'bg-[#EAB308]', ring: 'ring-[#EAB308]' },
  { key: 'breached', label: 'DELAYED', icon: 'report', bg: 'bg-[#DC2626]', ring: 'ring-[#DC2626]' },
];

export function BayAllocatorListingView({
  session,
  title,
  awaitingOnly = false,
  overdueOnly = false,
  admin = false,
}) {
  const detailBase = admin ? '/admin/bay-allocator/vehicle-listing' : '/bay-allocator/vehicle-listing';
  const hideStatusColumn = awaitingOnly || overdueOnly;
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const [search, setSearch] = useState(
    () => searchParams.get('search') || location.state?.initialSearch || ''
  );
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entryReasonFilter, setEntryReasonFilter] = useState('all');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [materialFilter, setMaterialFilter] = useState('all');
  const [bayFilter, setBayFilter] = useState('all');
  const [slaFilter, setSlaFilter] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [allotRecord, setAllotRecord] = useState(null);
  const [rejectRecord, setRejectRecord] = useState(null);
  const tableContainerRef = useRef(null);
  const mainScrollRef = useRef(null);

  const normalPlantRecords = useMemo(() => {
    const all = vehicleRegistrationService.getAll(session?.plantId).filter(
      (rec) => rec.transactionType === 'normal'
    );
    const expanded = expandBayAllocatorEntries(all);
    return expanded.filter((entry) => {
      if (awaitingOnly && entry.allocatorStatus !== 'AWAITING ALLOTMENT') return false;
      if (overdueOnly && entry.allocatorStatus !== 'SLOT OVERDUE') return false;
      return true;
    });
  }, [session?.plantId, awaitingOnly, overdueOnly, refreshTick]);

  const materialOptions = useMemo(() => {
    const set = new Set();
    normalPlantRecords.forEach((rec) => {
      const mat = rec.invoice?.materialName;
      if (mat) set.add(mat);
    });
    return Array.from(set)
      .sort()
      .map((m) => ({ value: m, label: m }));
  }, [normalPlantRecords]);

  const baseFilteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return normalPlantRecords.filter((rec) => {
      if (fromDate && rec.registeredDate < fromDate) return false;
      if (endDate && rec.registeredDate > endDate) return false;
      if (entryReasonFilter !== 'all' && rec.entryReason !== entryReasonFilter) return false;
      if (vehicleTypeFilter !== 'all' && rec.vehicleType !== vehicleTypeFilter) return false;
      if (bayFilter !== 'all' && rec.allotment?.bayId !== bayFilter) return false;
      if (materialFilter !== 'all') {
        if (rec.invoice?.materialName !== materialFilter) return false;
      }

      if (q) {
        const materialText = rec.invoice ? `${rec.invoice.materialName || ''} ${rec.poNumber} ${rec.invoiceNumber}` : '';
        const haystack =
          `${rec.txnNumber} ${rec.allottedId} ${rec.vehicleNumber} ${rec.driverName} ${rec.driverPhone} ${rec.allotment?.bayName || ''} ${materialText}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    normalPlantRecords,
    search,
    fromDate,
    endDate,
    entryReasonFilter,
    vehicleTypeFilter,
    bayFilter,
    materialFilter,
  ]);

  const statusCounts = useMemo(() => {
    const counts = {};
    baseFilteredRecords.forEach((rec) => {
      counts[rec.allocatorStatus] = (counts[rec.allocatorStatus] || 0) + 1;
    });
    return counts;
  }, [baseFilteredRecords]);

  const slaCounts = useMemo(() => {
    const counts = { on_track: 0, warning: 0, breached: 0 };
    baseFilteredRecords.forEach((rec) => {
      if (rec.slaStatus === 'warning') counts.warning += 1;
      else if (rec.slaStatus === 'breached') counts.breached += 1;
      else counts.on_track += 1;
    });
    return counts;
  }, [baseFilteredRecords]);

  const filteredRecords = useMemo(() => {
    if (awaitingOnly) {
      if (slaFilter === 'all') return baseFilteredRecords;
      return baseFilteredRecords.filter((rec) => {
        if (slaFilter === 'warning') return rec.slaStatus === 'warning';
        if (slaFilter === 'breached') return rec.slaStatus === 'breached';
        return !rec.slaStatus;
      });
    }
    if (hideStatusColumn || statusFilter === 'all') return baseFilteredRecords;
    return baseFilteredRecords.filter((rec) => rec.allocatorStatus === statusFilter);
  }, [baseFilteredRecords, awaitingOnly, hideStatusColumn, statusFilter, slaFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    fromDate,
    endDate,
    entryReasonFilter,
    vehicleTypeFilter,
    bayFilter,
    materialFilter,
    statusFilter,
    slaFilter,
    pageSize,
  ]);

  useEffect(() => {
    setIsLoading(true);
    tableContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [
    search,
    fromDate,
    endDate,
    entryReasonFilter,
    vehicleTypeFilter,
    bayFilter,
    materialFilter,
    statusFilter,
    currentPage,
    pageSize,
    awaitingOnly,
    overdueOnly,
  ]);

  const sortedRows = useMemo(() => sortRows(filteredRecords, sortBy, SORT_OPTIONS), [filteredRecords, sortBy]);
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const getActiveInvoice = (rec) => {
    const invs = rec.invoices || [];
    return invs[invs.length - 1] || {};
  };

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
      'Allotted ID',
      'Visit ID',
      'Date',
      'Entry Time',
      'Vehicle Number',
      'Vehicle Type',
      'Reason',
      'PO Number',
      'Invoice Number',
      'Material',
      'Quantity',
      'Bay',
      'Slot Time',
      'Driver Name',
      'Status',
    ];

    const rows = filteredRecords.map((r) => {
      const inv = r.invoice || {};
      return [
        r.allottedId,
        r.txnNumber,
        r.registeredDate,
        r.entryTime,
        r.vehicleNumber,
        r.vehicleTypeLabel || r.vehicleType,
        r.entryReason,
        r.poNumber || '—',
        r.invoiceNumber || '—',
        inv.materialName || '—',
        formatQuantityKg(inv.quantity, inv.unit),
        r.allotment?.bayName || 'Pending',
        r.allotment ? formatDateTime(r.allotment.date, r.allotment.time) : '—',
        r.driverName,
        r.allocatorStatus,
      ];
    });

    exportRecords({
      format,
      headers,
      rows,
      filenameBase: `bay-allocator-${awaitingOnly ? 'awaiting' : 'normal'}`,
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
    setEntryReasonFilter('all');
    setVehicleTypeFilter('all');
    setBayFilter('all');
    setMaterialFilter('all');
    setStatusFilter('all');
    setSlaFilter('all');
  };

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={admin ? ADMIN_NAV : BAY_ALLOCATOR_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main ref={mainScrollRef} className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            {/* Header */}
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">{title}</h1>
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

            {/* Awaiting Allotment SLA Cards (On Track / Warning / Delayed) */}
            {awaitingOnly && (
              <SummaryKpiStrip
                columnsClass="grid-cols-1 sm:grid-cols-3"
                cards={AWAITING_SLA_CARDS.map((card) => ({
                  key: card.key,
                  label: card.label,
                  val: slaCounts[card.key] || 0,
                  icon: card.icon,
                  bg: card.bg,
                  ring: card.ring,
                  selected: slaFilter === card.key,
                  onClick: () => setSlaFilter((prev) => (prev === card.key ? 'all' : card.key)),
                }))}
              />
            )}

            {/* 6 Status Cards (2 rows of 3 on desktop) */}
            {!hideStatusColumn && (
              <SummaryKpiStrip
                columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-3"
                cards={BAY_ALLOCATOR_STATUS_CARDS.map((card) => ({
                  key: card.status,
                  label: card.status,
                  val: statusCounts[card.status] || 0,
                  icon: card.icon,
                  bg: card.bg,
                  ring: card.ring,
                  selected: statusFilter === card.status,
                  onClick: () =>
                    setStatusFilter((prev) => (prev === card.status ? 'all' : card.status)),
                }))}
              />
            )}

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
                value={search}
                onChange={setSearch}
                placeholder="Search vehicle, Visit ID, Allotted ID, material..."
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
                value={entryReasonFilter}
                onChange={setEntryReasonFilter}
                options={ENTRY_REASONS}
                allLabel="All Entry Reasons"
                placeholder="Reason"
                searchable={false}
              />

              <SearchableSelect
                value={vehicleTypeFilter}
                onChange={setVehicleTypeFilter}
                options={VEHICLE_TYPES}
                allLabel="All Vehicle Types"
                placeholder="Vehicle Type"
              />

              <SearchableSelect
                value={materialFilter}
                onChange={setMaterialFilter}
                options={materialOptions}
                allLabel="All Materials"
                placeholder="Material"
              />

              {!awaitingOnly && (
                <SearchableSelect
                  value={bayFilter}
                  onChange={setBayFilter}
                  options={BAY_MASTER}
                  allLabel="All Bays"
                  placeholder="Bay"
                />
              )}

              {!hideStatusColumn && (
                <SearchableSelect
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={BAY_ALLOCATOR_STATUS_OPTIONS}
                  allLabel="All Statuses"
                  placeholder="Status"
                />
              )}
            </FilterBar>

            {/* Table — horizontal scroll when content overflows */}
            <div ref={tableContainerRef} className="uws-card rounded-none overflow-x-auto w-full">
              <table className="uws-table w-full min-w-[1140px] table-fixed text-left border-collapse">
                <thead>
                  <tr className="bg-primary text-primary-foreground border-b border-primary text-label-sm uppercase">
                    <th className="w-[14%] px-3 py-3 truncate">Visit ID / Entry</th>
                    <th className="w-[12%] px-3 py-3 truncate">Allotted ID</th>
                    <th className={hideStatusColumn ? 'w-[17%] px-3 py-3 truncate' : 'w-[19%] px-3 py-3 truncate'}>
                      Bay & Time
                    </th>
                    <th className="w-[14%] px-3 py-3 truncate">Vehicle</th>
                    <th className={hideStatusColumn ? 'w-[12%] px-3 py-3 truncate' : 'w-[13%] px-3 py-3 truncate'}>
                      Invoice / PO Number
                    </th>
                    {hideStatusColumn && (
                      <th className="w-[16%] px-3 py-3 truncate">Material</th>
                    )}
                    {!hideStatusColumn && (
                      <th className="w-[13%] px-3 py-3 truncate text-center">Status</th>
                    )}
                    <th className="w-[15%] px-3 py-3 text-right truncate">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {isLoading ? (
                    Array.from({ length: Math.min(pageSize, 6) }, (_, idx) => (
                      <tr key={`skeleton-${idx}`} className="animate-pulse">
                        <td className="px-3 py-3">
                          <div className="h-4 w-28 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-20 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-3 py-3">
                          <div className="h-4 w-24 bg-surface-medium rounded-none" />
                        </td>
                        <td className="px-3 py-3">
                          <div className="h-4 w-28 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-24 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-3 py-3">
                          <div className="h-4 w-24 bg-surface-medium rounded-none mb-1.5" />
                          <div className="h-3 w-20 bg-surface-low rounded-none" />
                        </td>
                        <td className="px-3 py-3">
                          <div className="h-4 w-24 bg-surface-medium rounded-none" />
                        </td>
                        {hideStatusColumn && (
                          <td className="px-3 py-3">
                            <div className="h-4 w-28 bg-surface-medium rounded-none mb-1.5" />
                            <div className="h-3 w-16 bg-surface-low rounded-none" />
                          </td>
                        )}
                        {!hideStatusColumn && (
                          <td className="px-3 py-3">
                            <div className="h-6 w-full bg-surface-medium rounded-none" />
                          </td>
                        )}
                        <td className="px-3 py-3 text-right">
                          <div className="h-6 w-6 bg-surface-medium rounded-none ml-auto" />
                        </td>
                      </tr>
                    ))
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-ink-secondary"
                      >
                        <TableEmptyState message="No vehicles match the selected filters." />
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((rec) => {
                      // Admin views the listing read-only (no allot / calendar / reject actions).
                      const canAllotOrUpdate = !admin && (
                        rec.allocatorStatus === 'AWAITING ALLOTMENT' ||
                        rec.allocatorStatus === 'SLOT OVERDUE' ||
                        rec.allocatorStatus === 'ALLOTTED' ||
                        rec.allocatorStatus === 'REALLOTTED');
                      const actionLabel =
                        rec.allocatorStatus === 'SLOT OVERDUE'
                          ? 'Re-allot Time & Bay'
                          : rec.allocatorStatus === 'ALLOTTED' || rec.allocatorStatus === 'REALLOTTED'
                            ? 'Update Allocation'
                            : 'Allot Bay & Time';
                      const actionIcon =
                        rec.allocatorStatus === 'ALLOTTED' || rec.allocatorStatus === 'REALLOTTED'
                          ? 'edit_calendar'
                          : 'event_available';
                      return (
                        <tr
                          key={rec.rowKey}
                          className="hover:bg-surface/70 transition-colors duration-state ease-state"
                        >
                          <td className="px-3 py-3 overflow-hidden">
                            <div
                              className="font-mono text-mono-md text-primary font-medium truncate"
                              title={rec.txnNumber}
                            >
                              {rec.txnNumber}
                            </div>
                            <div className="font-mono text-mono-sm text-ink-secondary truncate">
                              {formatDate(rec.registeredDate)} · {formatTime(rec.entryTime)}
                            </div>
                          </td>
                          <td className="px-3 py-3 overflow-hidden">
                            <div
                              className="font-mono text-mono-md text-primary dark:text-primary-tint font-semibold truncate"
                              title={rec.allottedId}
                            >
                              {rec.allottedId}
                            </div>
                          </td>
                          <td className="px-3 py-3 overflow-hidden">
                            <div
                              className="text-ink-primary font-medium truncate"
                              title={rec.allotment?.bayName || 'Pending Allotment'}
                            >
                              {rec.allotment?.bayName || 'Pending Allotment'}
                            </div>
                            <div className="font-mono text-mono-sm text-ink-secondary truncate">
                              {rec.allotment ? formatDateTime(rec.allotment.date, rec.allotment.time) : '—'}
                            </div>
                          </td>
                          <td className="px-3 py-3 overflow-hidden">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="font-mono text-mono-md text-ink-primary font-semibold truncate"
                                title={rec.vehicleNumber}
                              >
                                {rec.vehicleNumber}
                              </span>
                              {rec.allocatorStatus === 'AWAITING ALLOTMENT' &&
                                rec.slaStatus === 'warning' && (
                                  <Icon
                                    name="warning"
                                    size={17}
                                    filled
                                    className="text-[#EAB308] shrink-0"
                                  />
                                )}
                              {rec.allocatorStatus === 'AWAITING ALLOTMENT' &&
                                rec.slaStatus === 'breached' && (
                                  <Icon
                                    name="report"
                                    size={17}
                                    filled
                                    className="text-[#DC2626] shrink-0"
                                  />
                                )}
                            </div>
                            <div
                              className="text-body-sm text-ink-secondary truncate"
                              title={rec.vehicleTypeLabel || rec.vehicleType}
                            >
                              {rec.vehicleTypeLabel || rec.vehicleType}
                            </div>
                          </td>
                          <td className="px-3 py-3 overflow-hidden">
                            <div
                              className="font-mono text-mono-sm font-semibold text-ink-primary truncate"
                              title={rec.invoiceNumber}
                            >
                              {rec.invoiceNumber}
                            </div>
                            <div className="font-mono text-ink-secondary truncate" title={rec.poNumber}>
                              {rec.poNumber}
                            </div>
                          </td>
                          {hideStatusColumn && (
                            <td className="px-3 py-3 overflow-hidden">
                              <div
                                className="text-ink-primary font-medium truncate"
                                title={rec.invoice?.materialName || '—'}
                              >
                                {rec.invoice?.materialName || '—'}
                              </div>
                              <div className="font-mono text-mono-sm text-ink-secondary truncate">
                                {rec.invoice?.quantity
                                  ? formatQuantityKg(rec.invoice.quantity, rec.invoice.unit)
                                  : '—'}
                              </div>
                            </td>
                          )}
                          {!hideStatusColumn && (
                            <td className="px-3 py-3 overflow-hidden text-center">
                              <span
                                className={`inline-flex w-full items-center justify-center px-2 py-1 rounded-none border font-mono text-mono-sm font-semibold uppercase truncate text-center ${
                                  BAY_ALLOCATOR_STATUS_PILLS[rec.allocatorStatus] ||
                                  'bg-[#475569] text-white border-[#475569]'
                                }`}
                                title={rec.allocatorStatus}
                              >
                                <span className="truncate">{rec.allocatorStatus}</span>
                              </span>
                            </td>
                          )}
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              {canAllotOrUpdate && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setAllotRecord(rec)}
                                    title={actionLabel}
                                    aria-label={actionLabel}
                                    className="inline-flex items-center justify-center p-1.5 text-primary hover:text-primary-container transition-colors duration-state ease-state"
                                  >
                                    <Icon name={actionIcon} size={18} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(`/bay-allocator/calendar?vehicleId=${rec.id}`)
                                    }
                                    title={
                                      rec.allocatorStatus === 'SLOT OVERDUE'
                                        ? 'Re-allot via Calendar'
                                        : rec.allocatorStatus === 'ALLOTTED' ||
                                            rec.allocatorStatus === 'REALLOTTED'
                                          ? 'Update via Calendar'
                                          : 'Allot via Calendar'
                                    }
                                    aria-label={
                                      rec.allocatorStatus === 'SLOT OVERDUE'
                                        ? 'Re-allot via Calendar'
                                        : rec.allocatorStatus === 'ALLOTTED' ||
                                            rec.allocatorStatus === 'REALLOTTED'
                                          ? 'Update via Calendar'
                                          : 'Allot via Calendar'
                                    }
                                    className="inline-flex items-center justify-center p-1.5 text-tertiary hover:bg-tertiary-container transition-colors duration-state ease-state"
                                  >
                                    <Icon name="calendar_month" size={18} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRejectRecord(rec)}
                                    title="Reject Vehicle"
                                    aria-label="Reject Vehicle"
                                    className="inline-flex items-center justify-center p-1.5 text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors duration-state ease-state"
                                  >
                                    <Icon name="cancel" size={18} />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `${detailBase}/${rec.id}?entry=${rec.invoiceIndex}`,
                                    {
                                      state: {
                                        invoiceIndex: rec.invoiceIndex,
                                        allottedId: rec.allottedId,
                                        allocatorStatus: rec.allocatorStatus,
                                      },
                                    }
                                  )
                                }
                                title="View Details"
                                aria-label="View Details"
                                className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors duration-state ease-state"
                              >
                                <Icon name="open_in_new" size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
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
      </div>

      <BayAllotmentDrawer
        isOpen={Boolean(allotRecord)}
        record={allotRecord}
        session={session}
        onClose={() => setAllotRecord(null)}
        onAllotted={() => setRefreshTick((t) => t + 1)}
      />

      <ExportModal
        isOpen={exportModalOpen}
        recordCount={filteredRecords.length}
        onClose={() => setExportModalOpen(false)}
        onSelectFormat={handleExportFormat}
      />

      <RejectAllocationModal
        open={Boolean(rejectRecord)}
        vehicleNumber={rejectRecord?.vehicleNumber}
        allottedId={rejectRecord?.allottedId}
        onClose={() => setRejectRecord(null)}
        onConfirm={(reason) => {
          if (!rejectRecord) return;
          vehicleRegistrationService.rejectVehicle(rejectRecord.id, reason, session);
          showToast({
            variant: 'error',
            title: 'Vehicle Rejected',
            message: `${rejectRecord.vehicleNumber} (${rejectRecord.allottedId}) marked as REJECTED.`,
          });
          setRejectRecord(null);
          setRefreshTick((t) => t + 1);
        }}
      />
    </div>
  );
}
