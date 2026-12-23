import React, { useMemo, useState } from 'react';
import { formatDate, formatTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { bayOpsHistoryService } from '../../services/bayOpsHistoryService';
import { BAY_OPS_NAV } from './bayOpsNav';

const STATUS_OPTIONS = [
  { value: 'BAY IN', label: 'BAY IN' },
  { value: 'COMPLETED', label: 'COMPLETED' },
  { value: 'REJECTED', label: 'REJECTED' },
];

const OPERATION_OPTIONS = [
  { value: 'unloading', label: 'Unloading' },
  { value: 'loading', label: 'Loading' },
];

function getStatusVariant(status) {
  if (status === 'COMPLETED') return 'success';
  if (status === 'BAY IN') return 'teal';
  if (status === 'REJECTED') return 'error';
  return 'neutral';
}

export function BayOpsRecordsPage({ session }) {
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const assignedBayId = session?.assignedBayId || 'BAY-01';

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [operationFilter, setOperationFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const allRecords = useMemo(
    () => bayOpsHistoryService.getAll(assignedBayId),
    [assignedBayId]
  );

  const stats = useMemo(() => {
    const total = allRecords.length;
    const bayIn = allRecords.filter((r) => r.bayStatus === 'BAY IN').length;
    const completed = allRecords.filter((r) => r.bayStatus === 'COMPLETED').length;
    const rejected = allRecords.filter((r) => r.bayStatus === 'REJECTED').length;
    return { total, bayIn, completed, rejected };
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRecords.filter((r) => {
      const dt = r.enteredAt ? r.enteredAt.slice(0, 10) : '';
      if (fromDate && dt < fromDate) return false;
      if (endDate && dt > endDate) return false;
      if (statusFilter !== 'all' && r.bayStatus !== statusFilter) return false;
      if (operationFilter !== 'all' && r.operationType !== operationFilter) return false;
      if (!q) return true;
      return (
        `${r.id} ${r.txnNumber} ${r.vehicleNumber} ${r.poNumber} ${r.materialName} ${r.driverName}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [allRecords, search, fromDate, endDate, statusFilter, operationFilter]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  const columns = [
    {
      key: 'id',
      header: 'Entry ID',
      width: '13%',
      variant: 'id',
      secondary: (r) => r.txnNumber,
    },
    {
      key: 'vehicleNumber',
      header: 'Vehicle',
      width: '15%',
      variant: 'mono',
      secondary: (r) => r.vehicleTypeLabel,
    },
    {
      key: 'bayId',
      header: 'Bay ID',
      width: '11%',
      variant: 'mono',
      secondary: (r) => (r.specialMicroWeighment ? 'Special Micro' : 'Standard'),
    },
    {
      key: 'operationType',
      header: 'Operation',
      width: '11%',
      value: (r) => (r.operationType === 'loading' ? 'Loading' : 'Unloading'),
      secondary: (r) => (r.entryMethod === 'QR' ? 'QR Scan' : 'Vehicle No'),
    },
    {
      key: 'poNumber',
      header: 'PO / Material',
      width: '18%',
      variant: 'mono',
      secondary: (r) => r.materialName || '—',
    },
    {
      key: 'bayStatus',
      header: 'Status',
      width: '13%',
      align: 'center',
      render: (r) => <StatusBadge label={r.bayStatus} variant={getStatusVariant(r.bayStatus)} />,
    },
    {
      key: 'enteredAt',
      header: 'Time',
      width: '11%',
      variant: 'code',
      value: (r) => formatDate(r.enteredAt),
      secondary: (r) => (r.enteredAt ? formatTime(r.enteredAt.slice(11, 16)) : ''),
    },
    {
      key: 'action',
      header: 'Action',
      width: '8%',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/bay-operator/records/${r.id}`);
          }}
          className="inline-flex items-center justify-center p-1.5 text-primary hover:bg-secondary-container"
          aria-label="View Details"
          title="View Details"
        >
          <Icon name="open_in_new" size={18} />
        </button>
      ),
    },
  ];

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={BAY_OPS_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-headline-lg text-ink-primary">
                    Bay Entry Records
                  </h1>
                  <span className="font-mono text-mono-sm font-bold px-2.5 py-0.5 bg-primary text-primary-foreground">
                    {assignedBayId}
                  </span>
                </div>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                  BAY: {assignedBayId} · {filteredRecords.length} RECORDS
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/bay-operator/terminal')}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
              >
                <Icon name="garage" size={17} />
                Bay In Terminal
              </button>
            </div>

            <SummaryKpiStrip
              columnsClass="grid-cols-2 lg:grid-cols-4"
              cards={[
                {
                  key: 'all',
                  label: 'TOTAL',
                  val: stats.total,
                  icon: 'receipt_long',
                  bg: 'bg-[#1D4ED8]',
                  ring: 'ring-[#1D4ED8]',
                  selected: statusFilter === 'all',
                  onClick: () => setStatusFilter('all'),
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
                  key: 'COMPLETED',
                  label: 'COMPLETED',
                  val: stats.completed,
                  icon: 'check_circle',
                  bg: 'bg-[#16A34A]',
                  ring: 'ring-[#16A34A]',
                  selected: statusFilter === 'COMPLETED',
                  onClick: () => setStatusFilter((p) => (p === 'COMPLETED' ? 'all' : 'COMPLETED')),
                },
                {
                  key: 'REJECTED',
                  label: 'REJECTED',
                  val: stats.rejected,
                  icon: 'cancel',
                  bg: 'bg-[#DC2626]',
                  ring: 'ring-[#DC2626]',
                  selected: statusFilter === 'REJECTED',
                  onClick: () => setStatusFilter((p) => (p === 'REJECTED' ? 'all' : 'REJECTED')),
                },
              ]}
            />

            <FilterBar columnsClass="sm:grid-cols-2 lg:grid-cols-5">
              <FilterSearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search vehicle, Visit ID, PO..."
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
                value={operationFilter}
                onChange={setOperationFilter}
                options={OPERATION_OPTIONS}
                allLabel="All Operations"
                placeholder="Operation"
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
              minWidth={920}
              columns={columns}
              rows={paginatedRecords}
              rowKey={(r) => r.id}
              onRowClick={(r) => navigate(`/bay-operator/records/${r.id}`)}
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
    </div>
  );
}
