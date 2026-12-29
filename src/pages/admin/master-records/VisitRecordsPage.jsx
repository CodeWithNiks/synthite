import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DataTable } from '../../../components/common/DataTable';
import { FilterBar, FilterSearchInput } from '../../../components/common/FilterBar';
import { Icon } from '../../../components/common/Icon';
import { Navbar } from '../../../components/common/Navbar';
import { Pagination } from '../../../components/common/Pagination';
import { SearchableSelect } from '../../../components/common/SearchableSelect';
import { SummaryKpiStrip } from '../../../components/common/SummaryKpiStrip';
import { BAY_MASTER } from '../../../models/vehicleRegistrationModel';
import { masterRecordsService } from '../../../services/masterRecordsService';
import { OPERATOR_ROLES, REJECTION_STEPS, TRANSACTION_TYPES } from '../../../services/visitJourney';
import { formatDate, formatDateTime } from '../../../utils/dateFormat';
import { sortRows } from '../../../utils/sortRows';
import {
  VISITS_PATH,
  VISIT_STATUS_OPTIONS,
  VisitStatusBadge,
  formatDuration,
} from './visitRecordsShared';

const OPERATION_OPTIONS = [
  { value: 'Unloading', label: 'Unloading' },
  { value: 'Loading', label: 'Loading' },
];
const TYPE_OPTIONS = Object.entries(TRANSACTION_TYPES).map(([value, label]) => ({ value, label }));
const ANOMALY_OPTIONS = [
  { value: 'any', label: 'Any anomaly' },
  { value: 'none', label: 'No anomalies (clear)' },
  ...OPERATOR_ROLES.map((r) => ({ value: r.role, label: `By ${r.role}` })),
];
const TRIP_OPTIONS = [
  { value: 'single', label: 'Single trip' },
  { value: 'reentry', label: 'With re-entries' },
  { value: 'many', label: '5 or more trips' },
  { value: 'multibay', label: 'Multiple bays' },
];
const BAY_OPTIONS = BAY_MASTER.map((b) => ({ value: b.code, label: b.label }));
const SORT_OPTIONS = [
  { value: 'recent', label: 'Started: Newest', get: (r) => r.at, dir: 'desc' },
  { value: 'oldest', label: 'Started: Oldest', get: (r) => r.at },
  { value: 'tat', label: 'Longest Turnaround', get: (r) => r.journey.tatMin, dir: 'desc' },
  { value: 'anomalies', label: 'Most Anomalies', get: (r) => r.journey.anomalies.length, dir: 'desc' },
  { value: 'trips', label: 'Most Trips', get: (r) => r.journey.tripCount, dir: 'desc' },
  { value: 'visit', label: 'Visit ID', get: (r) => r.txnNumber },
];

const IN_PLANT = (v) => v.journey.outcome === 'IN PLANT';

export function VisitRecordsPage({ session }) {
  const navigate = useNavigate();
  const visits = useMemo(() => masterRecordsService.getVisits(), []);
  const [search, setSearch] = useState('');
  const [kpi, setKpi] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [rejectFilter, setRejectFilter] = useState('all');
  const [anomalyFilter, setAnomalyFilter] = useState('all');
  const [operationFilter, setOperationFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [bayFilter, setBayFilter] = useState('all');
  const [tripFilter, setTripFilter] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stats = useMemo(
    () => ({
      total: visits.length,
      exited: visits.filter((v) => v.journey.status === 'EXITED').length,
      inPlant: visits.filter(IN_PLANT).length,
      rejected: visits.filter((v) => v.journey.status === 'REJECTED').length,
      reentry: visits.filter((v) => v.journey.reentryCount > 0).length,
      anomalies: visits.filter((v) => v.journey.anomalies.length > 0).length,
    }),
    [visits]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visits.filter((v) => {
      const j = v.journey;
      if (kpi === 'exited' && j.status !== 'EXITED') return false;
      if (kpi === 'inPlant' && !IN_PLANT(v)) return false;
      if (kpi === 'rejected' && j.status !== 'REJECTED') return false;
      if (kpi === 'reentry' && j.reentryCount < 1) return false;
      if (kpi === 'anomalies' && !j.anomalies.length) return false;
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (rejectFilter !== 'all' && j.rejection?.stepKey !== rejectFilter) return false;
      if (anomalyFilter === 'any' && !j.anomalies.length) return false;
      if (anomalyFilter === 'none' && j.anomalies.length) return false;
      if (!['all', 'any', 'none'].includes(anomalyFilter) && !j.anomalyRoles.includes(anomalyFilter)) return false;
      if (operationFilter !== 'all' && j.operation !== operationFilter) return false;
      if (typeFilter !== 'all' && j.transactionType !== typeFilter) return false;
      if (bayFilter !== 'all' && !j.bays.includes(bayFilter)) return false;
      if (tripFilter === 'single' && j.tripCount !== 1) return false;
      if (tripFilter === 'reentry' && j.tripCount < 2) return false;
      if (tripFilter === 'many' && j.tripCount < 5) return false;
      if (tripFilter === 'multibay' && j.bays.length < 2) return false;
      if (!q) return true;
      const refs = j.invoices.map((i) => `${i.invoiceNumber} ${i.poNumber} ${i.materialName}`).join(' ');
      return `${v.txnNumber} ${v.vehicleNumber} ${v.driverName} ${v.driverPhone} ${v.transporter} ${refs} ${j.party}`
        .toLowerCase()
        .includes(q);
    });
  }, [visits, search, kpi, statusFilter, rejectFilter, anomalyFilter, operationFilter, typeFilter, bayFilter, tripFilter]);

  const sorted = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const rows = useMemo(() => sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize), [sorted, currentPage, pageSize]);
  const resetPage = (fn) => (v) => {
    fn(v);
    setCurrentPage(1);
  };
  const toggleKpi = (key) => resetPage(setKpi)(kpi === key ? 'all' : key);

  const columns = [
    {
      key: 'txnNumber',
      header: 'Visit ID / Started',
      width: '13%',
      render: (v) => (
        <div className="min-w-0">
          <Link
            to={`${VISITS_PATH}/${v.txnNumber}`}
            className="block font-mono font-bold text-primary dark:text-primary-tint truncate"
            title="View Details"
          >
            {v.txnNumber}
          </Link>
          <div className="text-[11.5px] text-ink-secondary truncate">{formatDateTime(v.at)}</div>
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehicle',
      width: '11%',
      variant: 'mono',
      value: (v) => v.vehicleNumber,
      secondary: (v) => v.vehicleTypeLabel,
    },
    {
      key: 'driver',
      header: 'Driver',
      width: '10%',
      value: (v) => v.driverName,
      secondary: (v) => v.driverPhone,
    },
    {
      key: 'operation',
      header: 'Operation / Type',
      width: '12%',
      value: (v) => v.journey.operation,
      secondary: (v) => v.journey.transactionTypeLabel,
    },
    {
      key: 'trips',
      header: 'Trips',
      width: '11%',
      value: (v) => (v.journey.tripCount > 1 ? `${v.journey.tripCount} trips` : 'Single trip'),
      secondary: (v) =>
        v.journey.reentryCount ? `${v.journey.reentryCount} re-entr${v.journey.reentryCount > 1 ? 'ies' : 'y'}` : 'No re-entry',
    },
    {
      key: 'invoice',
      header: 'Invoice / PO Number',
      width: '17%',
      variant: 'mono',
      value: (v) => {
        const inv = v.journey.invoices;
        return inv.length ? `${inv[0].invoiceNumber}${inv.length > 1 ? ` +${inv.length - 1}` : ''}` : '—';
      },
      secondary: (v) => {
        const inv = v.journey.invoices;
        return inv.length ? `${inv[0].poNumber}${inv.length > 1 ? ` · ${inv.length} invoices` : ''}` : '';
      },
    },
    {
      key: 'tat',
      header: 'Turnaround',
      width: '11%',
      variant: 'mono',
      value: (v) => formatDuration(v.journey.tatMin),
      secondary: (v) => (v.journey.endedAt ? `Ended ${formatDate(v.journey.endedAt)}` : 'Still in plant'),
    },
    {
      key: 'status',
      header: 'Status',
      width: '9%',
      render: (v) => <VisitStatusBadge status={v.journey.status} />,
    },
    {
      key: 'action',
      header: 'Action',
      width: '6%',
      align: 'right',
      render: (v) => (
        <button
          type="button"
          onClick={() => navigate(`${VISITS_PATH}/${v.txnNumber}`)}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          aria-label={`View ${v.txnNumber}`}
          title="View Details"
        >
          <Icon name="open_in_new" size={17} />
        </button>
      ),
    },
  ];

  const card = (key, label, val, icon, bg, ring) => ({
    key,
    label,
    val,
    icon,
    bg,
    ring,
    selected: kpi === key,
    onClick: () => (key === 'all' ? resetPage(setKpi)('all') : toggleKpi(key)),
  });

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />
      <main className="flex-1 min-w-0 p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-4">
          <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-headline-lg text-ink-primary">Visit Records</h1>
              <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                ENTRY RECORDS · {filtered.length} VISITS · EVERY STEP OF EVERY VISIT
              </div>
            </div>
          </div>

          <SummaryKpiStrip
            cards={[
              card('all', 'TOTAL VISITS', stats.total, 'receipt_long', 'bg-[#1D4ED8]', 'ring-[#1D4ED8]'),
              card('exited', 'EXITED', stats.exited, 'logout', 'bg-[#16A34A]', 'ring-[#16A34A]'),
              card('inPlant', 'IN PLANT NOW', stats.inPlant, 'pending_actions', 'bg-[#0D9488]', 'ring-[#0D9488]'),
              card('rejected', 'REJECTED', stats.rejected, 'block', 'bg-[#DC2626]', 'ring-[#DC2626]'),
              card('reentry', 'WITH RE-ENTRY', stats.reentry, 'replay', 'bg-[#7C3AED]', 'ring-[#7C3AED]'),
              card('anomalies', 'WITH ANOMALIES', stats.anomalies, 'report', 'bg-[#EA580C]', 'ring-[#EA580C]'),
            ]}
          />

          <FilterBar sortOptions={SORT_OPTIONS} sortValue={sortBy} onSortChange={resetPage(setSortBy)}>
            <FilterSearchInput
              value={search}
              onChange={resetPage(setSearch)}
              placeholder="Search Visit ID, vehicle, driver, invoice, PO..."
            />
            <SearchableSelect
              value={statusFilter}
              onChange={resetPage(setStatusFilter)}
              options={VISIT_STATUS_OPTIONS}
              allLabel="All Statuses"
              placeholder="Status"
            />
            <SearchableSelect
              value={rejectFilter}
              onChange={resetPage(setRejectFilter)}
              options={REJECTION_STEPS}
              allLabel="Rejected At: Any Step"
              placeholder="Rejected At"
              searchable={false}
            />
            <SearchableSelect
              value={anomalyFilter}
              onChange={resetPage(setAnomalyFilter)}
              options={ANOMALY_OPTIONS}
              allLabel="All Visits (anomalies)"
              placeholder="Anomalies"
            />
            <SearchableSelect
              value={operationFilter}
              onChange={resetPage(setOperationFilter)}
              options={OPERATION_OPTIONS}
              allLabel="All Operations"
              placeholder="Operation"
              searchable={false}
            />
            <SearchableSelect
              value={typeFilter}
              onChange={resetPage(setTypeFilter)}
              options={TYPE_OPTIONS}
              allLabel="All Transaction Types"
              placeholder="Transaction Type"
              searchable={false}
            />
            <SearchableSelect
              value={bayFilter}
              onChange={resetPage(setBayFilter)}
              options={BAY_OPTIONS}
              allLabel="All Bays"
              placeholder="Bay"
            />
            <SearchableSelect
              value={tripFilter}
              onChange={resetPage(setTripFilter)}
              options={TRIP_OPTIONS}
              allLabel="Any Trips / Bays"
              placeholder="Trips"
              searchable={false}
            />
          </FilterBar>

          <DataTable
            minWidth={1200}
            columns={columns}
            rows={rows}
            rowKey={(v) => v.txnNumber}
            emptyMessage="No visits match the selected filters."
          />

          <Pagination
            totalItems={filtered.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </main>
    </div>
  );
}
