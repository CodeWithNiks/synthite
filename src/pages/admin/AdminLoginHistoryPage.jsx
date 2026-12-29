import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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
import { auditLogsService } from '../../services/auditLogsService';
import { formatDate, formatDateTime, formatTime } from '../../utils/dateFormat';
import { sortRows } from '../../utils/sortRows';
import { ADMIN_NAV } from './adminNav';

const SORT_OPTIONS = [
  { value: 'default', label: 'Latest First' },
  { value: 'oldest', label: 'Oldest First', get: (r) => r.timestamp, dir: 'asc' },
  { value: 'role_asc', label: 'User Type (A–Z)', get: (r) => r.role, dir: 'asc' },
  { value: 'name_asc', label: 'Operator Name (A–Z)', get: (r) => r.operatorName, dir: 'asc' },
];

const STATUS_OPTIONS = [
  { value: 'SUCCESS', label: 'SUCCESS' },
  { value: 'FAILED', label: 'FAILED' },
  { value: 'LOGGED_OUT', label: 'LOGGED OUT' },
];

const DEVICE_OPTIONS = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'tablet', label: 'Tablet' },
];

function getLoginStatusVariant(status) {
  if (status === 'SUCCESS') return 'success';
  if (status === 'FAILED') return 'error';
  return 'neutral';
}

export function AdminLoginHistoryPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const allLogins = useMemo(() => auditLogsService.getLoginHistory(), []);

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedItem, setSelectedItem] = useState(null);

  const roleOptions = useMemo(
    () => [...new Set(allLogins.map((l) => l.role))].map((r) => ({ value: r, label: r })),
    [allLogins]
  );

  const stats = useMemo(
    () => ({
      total: allLogins.length,
      success: allLogins.filter((l) => l.status === 'SUCCESS').length,
      failed: allLogins.filter((l) => l.status === 'FAILED').length,
      loggedOut: allLogins.filter((l) => l.status === 'LOGGED_OUT').length,
    }),
    [allLogins]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLogins.filter((l) => {
      const d = l.timestamp.slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (endDate && d > endDate) return false;
      if (roleFilter && l.role !== roleFilter) return false;
      if (statusFilter && l.status !== statusFilter) return false;
      if (deviceFilter && l.device !== deviceFilter) return false;
      if (!q) return true;
      return (
        l.id.toLowerCase().includes(q) ||
        l.operatorId.toLowerCase().includes(q) ||
        l.operatorName.toLowerCase().includes(q) ||
        l.role.toLowerCase().includes(q) ||
        l.terminalId.toLowerCase().includes(q) ||
        l.ipAddress.toLowerCase().includes(q)
      );
    });
  }, [allLogins, search, fromDate, endDate, roleFilter, statusFilter, deviceFilter]);

  const sorted = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  const resetPage = (setter) => (val) => {
    setter(val);
    setCurrentPage(1);
  };

  const columns = [
    {
      key: 'id',
      header: 'Login ID / Time',
      width: '16%',
      variant: 'mono',
      value: (l) => l.id,
      secondary: (l) => `${formatDate(l.timestamp)} ${formatTime(l.timestamp)}`,
    },
    {
      key: 'user',
      header: 'Operator',
      width: '18%',
      value: (l) => l.operatorName,
      secondary: (l) => l.operatorId,
    },
    { key: 'role', header: 'User Type', width: '19%' },
    {
      key: 'terminal',
      header: 'Terminal / Method',
      width: '17%',
      variant: 'mono',
      value: (l) => l.terminalId,
      secondary: (l) => l.loginMethod,
    },
    {
      key: 'device',
      header: 'Device / IP',
      width: '15%',
      variant: 'mono',
      value: (l) => `${l.device} · ${l.os}`,
      secondary: (l) => l.ipAddress,
    },
    {
      key: 'status',
      header: 'Status',
      width: '9%',
      render: (l) => (
        <StatusBadge variant={getLoginStatusVariant(l.status)}>
          {l.status === 'LOGGED_OUT' ? 'LOGGED OUT' : l.status}
        </StatusBadge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      width: '6%',
      align: 'right',
      render: (l) => (
        <button
          type="button"
          onClick={() => setSelectedItem(l)}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          title="View Login Details"
          aria-label={`View ${l.id} details`}
        >
          <Icon name="open_in_new" size={17} />
        </button>
      ),
    },
  ];

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={ADMIN_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 overflow-y-auto min-w-0 p-4 lg:p-6">
          <div className="max-w-content w-full mx-auto space-y-4">
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">Login History</h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                  AUDIT & HISTORY · {filtered.length} LOGIN RECORDS
                </div>
              </div>
            </div>

            <SummaryKpiStrip
              columnsClass="grid-cols-2 lg:grid-cols-4"
              cards={[
                {
                  key: 'all',
                  label: 'TOTAL LOGINS',
                  val: stats.total,
                  icon: 'login',
                  bg: 'bg-[#1D4ED8]',
                  ring: 'ring-[#1D4ED8]',
                  selected: !statusFilter,
                  onClick: () => resetPage(setStatusFilter)(''),
                },
                {
                  key: 'SUCCESS',
                  label: 'SUCCESS',
                  val: stats.success,
                  icon: 'check_circle',
                  bg: 'bg-[#16A34A]',
                  ring: 'ring-[#16A34A]',
                  selected: statusFilter === 'SUCCESS',
                  onClick: () =>
                    resetPage(setStatusFilter)(statusFilter === 'SUCCESS' ? '' : 'SUCCESS'),
                },
                {
                  key: 'FAILED',
                  label: 'FAILED',
                  val: stats.failed,
                  icon: 'error',
                  bg: 'bg-[#DC2626]',
                  ring: 'ring-[#DC2626]',
                  selected: statusFilter === 'FAILED',
                  onClick: () =>
                    resetPage(setStatusFilter)(statusFilter === 'FAILED' ? '' : 'FAILED'),
                },
                {
                  key: 'LOGGED_OUT',
                  label: 'LOGGED OUT',
                  val: stats.loggedOut,
                  icon: 'logout',
                  bg: 'bg-[#475569]',
                  ring: 'ring-[#475569]',
                  selected: statusFilter === 'LOGGED_OUT',
                  onClick: () =>
                    resetPage(setStatusFilter)(statusFilter === 'LOGGED_OUT' ? '' : 'LOGGED_OUT'),
                },
              ]}
            />

            <FilterBar
              sortOptions={SORT_OPTIONS}
              sortValue={sortBy}
              onSortChange={resetPage(setSortBy)}
            >
              <FilterSearchInput
                value={search}
                onChange={resetPage(setSearch)}
                placeholder="Search login ID, operator, terminal, IP..."
              />
              <CustomDatePicker
                value={fromDate}
                onChange={resetPage(setFromDate)}
                maxDate={endDate || undefined}
                placeholder="From date"
              />
              <CustomDatePicker
                value={endDate}
                onChange={resetPage(setEndDate)}
                minDate={fromDate || undefined}
                placeholder="End date"
              />
              <SearchableSelect
                value={roleFilter}
                onChange={resetPage(setRoleFilter)}
                options={roleOptions}
                allLabel="All User Types"
                placeholder="User Type"
              />
              <SearchableSelect
                value={statusFilter}
                onChange={resetPage(setStatusFilter)}
                options={STATUS_OPTIONS}
                allLabel="All Statuses"
                placeholder="Status"
                searchable={false}
              />
              <SearchableSelect
                value={deviceFilter}
                onChange={resetPage(setDeviceFilter)}
                options={DEVICE_OPTIONS}
                allLabel="All Devices"
                placeholder="Device"
                searchable={false}
              />
            </FilterBar>

            <DataTable
              columns={columns}
              rows={paged}
              rowKey={(l) => l.id}
              minWidth={960}
              emptyMessage="No login history records match the selected filters."
            />

            {filtered.length > 0 && (
              <Pagination
                totalItems={filtered.length}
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

      {selectedItem &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Login ${selectedItem.id}`}
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90vh] bg-surface-bright border border-border-subtle shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon name="login" size={20} />
                  <h2 className="font-display text-title-md font-bold truncate">
                    Login Details — {selectedItem.id}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="uws-close-btn"
                  aria-label="Close modal"
                >
                  <Icon name="close" size={18} />
                </button>
              </header>

              <div className="p-5 overflow-y-auto space-y-4 text-body-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Login ID
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono font-semibold text-ink-primary">
                      {selectedItem.id}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Status
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle">
                      <StatusBadge variant={getLoginStatusVariant(selectedItem.status)}>
                        {selectedItem.status === 'LOGGED_OUT' ? 'LOGGED OUT' : selectedItem.status}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Login Method
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-semibold text-ink-primary">
                      {selectedItem.loginMethod}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Operator ID
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono font-semibold text-ink-primary">
                      {selectedItem.operatorId}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Operator Name
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-semibold text-ink-primary">
                      {selectedItem.operatorName}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      User Type
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-semibold text-ink-primary">
                      {selectedItem.role}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Terminal ID
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-ink-primary">
                      {selectedItem.terminalId}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      IP Address
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-ink-primary">
                      {selectedItem.ipAddress}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Login Time
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-ink-primary">
                      {formatDateTime(selectedItem.timestamp)}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Device
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedItem.device}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Browser
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedItem.browser}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      OS
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedItem.os}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    Failure Reason
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle text-ink-primary">
                    {selectedItem.failureReason || '—'}
                  </div>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    User Agent
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary break-all">
                    {selectedItem.userAgent}
                  </div>
                </div>
              </div>

              <footer className="px-5 py-3 border-t border-border-subtle flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Close
                </button>
              </footer>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
