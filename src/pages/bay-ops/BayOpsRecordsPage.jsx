import React, { useMemo, useState } from 'react';
import { formatDate, formatTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { bayOpsHistoryService, getBayTypeLabel } from '../../services/bayOpsHistoryService';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { createMockBill, vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { BAY_OPS_NAV } from './bayOpsNav';
import { sortRows } from '../../utils/sortRows';
import { getBayDisplay, getSessionBayId } from '../../utils/bayDisplay';
import { ADMIN_NAV } from '../admin/adminNav';
import { isSameBay } from '../../utils/bayDisplay';
import { BAY_FILTER_OPTIONS } from '../../utils/bayOptions';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First', get: (r) => r.enteredAt, dir: 'desc' },
  { value: 'oldest', label: 'Oldest First', get: (r) => r.enteredAt, dir: 'asc' },
  { value: 'vehicle_asc', label: 'Vehicle No. (A–Z)', get: (r) => r.vehicleNumber, dir: 'asc' },
  { value: 'vehicle_desc', label: 'Vehicle No. (Z–A)', get: (r) => r.vehicleNumber, dir: 'desc' },
  { value: 'status', label: 'Bay Status', get: (r) => r.bayStatus, dir: 'asc' },
];

const STATUS_OPTIONS = [
  { value: 'BAY IN', label: 'BAY IN' },
  { value: 'BAY OUT', label: 'BAY OUT' },
];

const OPERATION_OPTIONS = [
  { value: 'unloading', label: 'Unloading' },
  { value: 'loading', label: 'Loading' },
];

const BAY_TYPE_OPTIONS = [
  { value: 'normal', label: 'Normal Bay' },
  { value: 'special', label: 'Special Micro-weighment' },
];

// Bay entries have only two statuses: BAY IN / BAY OUT.
function getStatusVariant(status) {
  return status === 'BAY IN' ? 'teal' : 'info';
}

const matchesBayType = (r, type) =>
  type === 'all' || (type === 'special' ? Boolean(r.specialMicroWeighment) : !r.specialMicroWeighment);

export function BayOpsRecordsPage({ session, admin = false }) {
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  // Bay operator: own bay only. Admin: every bay, with a Bay filter.
  const detailBase = admin ? '/admin/bay-operator/records' : '/bay-operator/records';
  const [bayFilter, setBayFilter] = useState('all');
  const assignedBayId = admin ? '' : getSessionBayId(session) || 'BAY-01';
  const assignedBay = getBayDisplay(assignedBayId);

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [operationFilter, setOperationFilter] = useState('all');
  const [previewImage, setPreviewImage] = useState(null);

  // Opens the bill / invoice image of a bay entry (from its vehicle registration).
  const openInvoice = (r) => {
    const reg = vehicleRegistrationService.getByTxnNumber(r.txnNumber);
    const invs = reg?.invoices || [];
    const inv =
      invs.find((i) => i.invoiceNumber === r.invoiceNumber || i.poNumber === r.poNumber) || invs[0] || null;
    setPreviewImage({
      src:
        inv?.billImageDataUrl ||
        createMockBill(r.materialName || 'Invoice', `${r.invoiceNumber || '—'} · ${r.poNumber || '—'}`),
      title: `Invoice ${r.invoiceNumber || '—'} · PO ${r.poNumber || '—'}`,
    });
  };
  const [statusFilter, setStatusFilter] = useState('all');
  const [bayTypeFilter, setBayTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [anomalyOnly, setAnomalyOnly] = useState(false);

  // Each bay entry is linked to its weighment by Visit ID; anomaly weighments come from there.
  const allRecords = useMemo(() => {
    const byTxn = new Map();
    bayOperatorHistoryService.getAll().forEach((w) => {
      if (w.txnNumber && w.operationType !== 'loading') byTxn.set(w.txnNumber, w);
    });
    return bayOpsHistoryService.getAll(assignedBayId || undefined).map((r) => {
      const w = byTxn.get(r.txnNumber);
      const anomalyCount = w?.anomalyWeighments?.length || 0;
      const weighed = (w?.weights?.length || 0) > 0 || anomalyCount > 0;
      return { ...r, hasWeighment: weighed, anomalyCount };
    });
  }, [assignedBayId]);

  const stats = useMemo(() => {
    const total = allRecords.length;
    const bayIn = allRecords.filter((r) => r.bayStatus === 'BAY IN').length;
    const bayOut = allRecords.filter((r) => r.bayStatus === 'BAY OUT').length;
    const special = allRecords.filter((r) => r.specialMicroWeighment).length;
    const anomalies = allRecords.filter((r) => r.anomalyCount > 0).length;
    return { total, bayIn, bayOut, special, anomalies };
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRecords.filter((r) => {
      const dt = r.enteredAt ? r.enteredAt.slice(0, 10) : '';
      if (fromDate && dt < fromDate) return false;
      if (endDate && dt > endDate) return false;
      if (operationFilter !== 'all' && r.operationType !== operationFilter) return false;
      if (statusFilter !== 'all' && r.bayStatus !== statusFilter) return false;
      if (!matchesBayType(r, bayTypeFilter)) return false;
      if (anomalyOnly && !r.anomalyCount) return false;
      if (bayFilter !== 'all' && !isSameBay(r.bayId, bayFilter)) return false;
      if (!q) return true;
      return (
        `${r.id} ${r.txnNumber} ${r.vehicleNumber} ${r.poNumber} ${r.invoiceNumber} ${r.materialName} ${r.driverName} ${getBayTypeLabel(r)}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [allRecords, search, fromDate, endDate, operationFilter, statusFilter, bayTypeFilter, anomalyOnly, bayFilter]);

  const sortedRows = useMemo(() => sortRows(filteredRecords, sortBy, SORT_OPTIONS), [filteredRecords, sortBy]);
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const columns = [
    ...(admin
      ? [
          {
            key: 'bayId',
            header: 'Bay',
            width: '9%',
            variant: 'mono',
            value: (r) => getBayDisplay(r.bayId)?.code || r.bayId,
            secondary: (r) => getBayDisplay(r.bayId)?.name || '',
          },
        ]
      : []),
    {
      key: 'id',
      header: 'Bay Entry ID',
      width: '11%',
      variant: 'id',
      secondary: (r) => r.txnNumber,
    },
    {
      key: 'vehicleNumber',
      header: 'Vehicle',
      width: '11%',
      variant: 'mono',
      secondary: (r) => r.vehicleTypeLabel,
    },
    {
      key: 'bayType',
      header: 'Bay Type',
      width: '10%',
      render: (r) => (
        <StatusBadge variant={r.specialMicroWeighment ? 'purple' : 'neutral'}>
          {r.specialMicroWeighment ? 'Special Micro' : 'Normal Bay'}
        </StatusBadge>
      ),
    },
    {
      key: 'operationType',
      header: 'Operation',
      width: '9%',
      value: (r) => (r.operationType === 'loading' ? 'Loading' : 'Unloading'),
      secondary: (r) => (r.entryMethod === 'QR' ? 'QR Scan' : 'Vehicle No'),
    },
    {
      key: 'invoiceNumber',
      header: 'Invoice / PO Number',
      width: '13%',
      variant: 'mono',
      secondary: (r) => r.poNumber || '—',
    },
    {
      key: 'materialStatus',
      header: 'Material Status',
      width: '10%',
      align: 'center',
      render: (r) => (
        <StatusBadge variant={r.productRejected ? 'error' : 'success'}>
          {r.productRejected ? 'Rejected' : 'Fine'}
        </StatusBadge>
      ),
    },
    {
      key: 'anomaly',
      header: 'Anomaly',
      width: '10%',
      align: 'center',
      render: (r) => {
        if (r.operationType === 'loading' || !r.hasWeighment) {
          return <span className="text-ink-tertiary">—</span>;
        }
        return r.anomalyCount > 0 ? (
          <span title={`${r.anomalyCount} anomaly weighment${r.anomalyCount > 1 ? 's' : ''}`}>
            <StatusBadge variant="error">
              {r.anomalyCount > 1 ? `Anomaly ×${r.anomalyCount}` : 'Anomaly'}
            </StatusBadge>
          </span>
        ) : (
          <StatusBadge variant="success">Clear</StatusBadge>
        );
      },
    },
    {
      key: 'bayStatus',
      header: 'Status',
      width: '9%',
      align: 'center',
      render: (r) => <StatusBadge variant={getStatusVariant(r.bayStatus)}>{r.bayStatus}</StatusBadge>,
    },
    {
      key: 'enteredAt',
      header: 'Time',
      width: '10%',
      variant: 'code',
      value: (r) => formatDate(r.enteredAt),
      secondary: (r) => (r.enteredAt ? formatTime(r.enteredAt.slice(11, 16)) : ''),
    },
    {
      key: 'action',
      header: 'Action',
      width: '7%',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-0.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openInvoice(r);
          }}
          className="inline-flex items-center justify-center p-1.5 text-primary hover:text-primary-container transition-colors"
          aria-label="View PO / Invoice"
          title="View PO / Invoice"
        >
          <Icon name="receipt_long" size={18} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`${detailBase}/${r.id}`);
          }}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          aria-label="View Details"
          title="View Details"
        >
          <Icon name="open_in_new" size={17} />
        </button>
        </div>
      ),
    },
  ];

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={admin ? ADMIN_NAV : BAY_OPS_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-headline-lg text-ink-primary">
                    Bay Entry Records
                  </h1>
                  <span className="font-mono text-mono-sm font-bold px-2.5 py-0.5 bg-primary text-primary-foreground">
                    {admin ? (bayFilter === 'all' ? 'ALL BAYS' : bayFilter) : assignedBayId}
                  </span>
                </div>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                  {admin
                    ? (bayFilter === 'all' ? 'ALL BAYS' : (getBayDisplay(bayFilter)?.name || bayFilter).toUpperCase())
                    : (assignedBay?.name || assignedBayId).toUpperCase()}{' '}
                  · {filteredRecords.length} RECORDS
                </div>
              </div>

              {!admin && (
              <button
                type="button"
                onClick={() => navigate('/bay-operator/terminal')}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
              >
                <Icon name="garage" size={17} />
                Bay In Terminal
              </button>
              )}
            </div>

            <SummaryKpiStrip
              columnsClass="grid-cols-2 lg:grid-cols-5"
              cards={[
                {
                  key: 'all',
                  label: 'TOTAL',
                  val: stats.total,
                  icon: 'receipt_long',
                  bg: 'bg-[#1D4ED8]',
                  ring: 'ring-[#1D4ED8]',
                  selected: statusFilter === 'all' && bayTypeFilter === 'all' && !anomalyOnly,
                  onClick: () => {
                    setStatusFilter('all');
                    setBayTypeFilter('all');
                    setAnomalyOnly(false);
                  },
                },
                {
                  key: 'BAY IN',
                  label: 'BAY IN',
                  val: stats.bayIn,
                  icon: 'login',
                  bg: 'bg-[#0D9488]',
                  ring: 'ring-[#0D9488]',
                  selected: statusFilter === 'BAY IN',
                  onClick: () => setStatusFilter((p) => (p === 'BAY IN' ? 'all' : 'BAY IN')),
                },
                {
                  key: 'BAY OUT',
                  label: 'BAY OUT',
                  val: stats.bayOut,
                  icon: 'logout',
                  bg: 'bg-[#0369A1]',
                  ring: 'ring-[#0369A1]',
                  selected: statusFilter === 'BAY OUT',
                  onClick: () => setStatusFilter((p) => (p === 'BAY OUT' ? 'all' : 'BAY OUT')),
                },
                {
                  key: 'SPECIAL',
                  label: 'SPECIAL MICRO',
                  val: stats.special,
                  icon: 'scale',
                  bg: 'bg-[#7C3AED]',
                  ring: 'ring-[#7C3AED]',
                  selected: bayTypeFilter === 'special',
                  onClick: () => setBayTypeFilter((p) => (p === 'special' ? 'all' : 'special')),
                },
                {
                  key: 'ANOMALY',
                  label: 'ANOMALIES',
                  val: stats.anomalies,
                  icon: 'warning',
                  bg: 'bg-[#EA580C]',
                  ring: 'ring-[#EA580C]',
                  selected: anomalyOnly,
                  onClick: () => {
                    setAnomalyOnly((p) => !p);
                    setCurrentPage(1);
                  },
                },
              ]}
            />

            <FilterBar
    columnsClass="sm:grid-cols-2 lg:grid-cols-4"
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
                placeholder="Search vehicle, Visit ID, PO..."
              />
              {admin && (
                <SearchableSelect
                  value={bayFilter}
                  onChange={(v) => {
                    setBayFilter(v);
                    setCurrentPage(1);
                  }}
                  options={BAY_FILTER_OPTIONS}
                  allLabel="All Bays"
                  placeholder="Bay"
                />
              )}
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
                value={bayTypeFilter}
                onChange={(v) => {
                  setBayTypeFilter(v);
                  setCurrentPage(1);
                }}
                options={BAY_TYPE_OPTIONS}
                allLabel="All Bay Types"
                placeholder="Bay Type"
                searchable={false}
              />
              <SearchableSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_OPTIONS}
                allLabel="All Statuses"
                placeholder="Status"
                searchable={false}
              />
            </FilterBar>

            <DataTable
              minWidth={admin ? 1420 : 1280}
              columns={columns}
              rows={paginatedRecords}
              rowKey={(r) => r.id}

              emptyMessage="No bay entry records match the selected filters."
            />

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

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}
