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
  { value: 'latency_desc', label: 'Slowest API First', get: (r) => r.latencyMs, dir: 'desc' },
  { value: 'status_desc', label: 'Status Code (High–Low)', get: (r) => r.status, dir: 'desc' },
];

const METHOD_OPTIONS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => ({
  value: m,
  label: m,
}));

function getStatusVariant(status) {
  if (status >= 500) return 'error';
  if (status >= 400) return 'orange';
  return 'success';
}

function getMethodVariant(method) {
  if (method === 'POST') return 'primary';
  if (method === 'PUT' || method === 'PATCH') return 'purple';
  if (method === 'DELETE') return 'error';
  return 'teal';
}

export function AdminAuditLogsPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const allLogs = useMemo(() => auditLogsService.getAuditLogs(), []);

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [statusGroup, setStatusGroup] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedLog, setSelectedLog] = useState(null);

  const moduleOptions = useMemo(
    () => [...new Set(allLogs.map((l) => l.module))].map((m) => ({ value: m, label: m })),
    [allLogs]
  );
  const roleOptions = useMemo(
    () => [...new Set(allLogs.map((l) => l.role))].map((r) => ({ value: r, label: r })),
    [allLogs]
  );

  const stats = useMemo(() => {
    const total = allLogs.length;
    const success = allLogs.filter((l) => l.status < 400).length;
    const clientErr = allLogs.filter((l) => l.status >= 400 && l.status < 500).length;
    const serverErr = allLogs.filter((l) => l.status >= 500).length;
    return { total, success, clientErr, serverErr };
  }, [allLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLogs.filter((l) => {
      const d = l.timestamp.slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (endDate && d > endDate) return false;
      if (moduleFilter && l.module !== moduleFilter) return false;
      if (roleFilter && l.role !== roleFilter) return false;
      if (methodFilter && l.method !== methodFilter) return false;
      if (statusGroup === '2xx' && l.status >= 400) return false;
      if (statusGroup === '4xx' && (l.status < 400 || l.status >= 500)) return false;
      if (statusGroup === '5xx' && l.status < 500) return false;
      if (!q) return true;
      return (
        l.id.toLowerCase().includes(q) ||
        l.endpoint.toLowerCase().includes(q) ||
        l.module.toLowerCase().includes(q) ||
        l.role.toLowerCase().includes(q) ||
        l.operatorId.toLowerCase().includes(q) ||
        l.operatorName.toLowerCase().includes(q)
      );
    });
  }, [allLogs, search, fromDate, endDate, moduleFilter, roleFilter, methodFilter, statusGroup]);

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
      header: 'Log ID / Time',
      width: '15%',
      variant: 'mono',
      value: (l) => l.id,
      secondary: (l) => `${formatDate(l.timestamp)} ${formatTime(l.timestamp)}`,
    },
    { key: 'module', header: 'Module', width: '13%' },
    {
      key: 'user',
      header: 'User / Role',
      width: '19%',
      value: (l) => `${l.operatorId} · ${l.operatorName}`,
      secondary: (l) => l.role,
    },
    {
      key: 'api',
      header: 'API Endpoint',
      width: '28%',
      render: (l) => (
        <div className="flex items-center gap-2 min-w-0">
          <StatusBadge variant={getMethodVariant(l.method)} className="shrink-0">
            {l.method}
          </StatusBadge>
          <span className="font-mono text-[12px] text-ink-primary truncate" title={l.endpoint}>
            {l.endpoint}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '10%',
      render: (l) => <StatusBadge variant={getStatusVariant(l.status)}>{l.status}</StatusBadge>,
    },
    {
      key: 'latency',
      header: 'Latency',
      width: '9%',
      variant: 'mono',
      value: (l) => `${l.latencyMs} ms`,
    },
    {
      key: 'action',
      header: 'Action',
      width: '6%',
      align: 'right',
      render: (l) => (
        <button
          type="button"
          onClick={() => setSelectedLog(l)}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          title="View Request & Response"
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
                <h1 className="font-display text-headline-lg text-ink-primary">Audit Logs</h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                  AUDIT & HISTORY · {filtered.length} API LOGS
                </div>
              </div>
            </div>

            <SummaryKpiStrip
              columnsClass="grid-cols-2 lg:grid-cols-4"
              cards={[
                {
                  key: 'all',
                  label: 'TOTAL LOGS',
                  val: stats.total,
                  icon: 'policy',
                  bg: 'bg-[#1D4ED8]',
                  ring: 'ring-[#1D4ED8]',
                  selected: statusGroup === 'all',
                  onClick: () => resetPage(setStatusGroup)('all'),
                },
                {
                  key: '2xx',
                  label: 'SUCCESS (2XX)',
                  val: stats.success,
                  icon: 'check_circle',
                  bg: 'bg-[#16A34A]',
                  ring: 'ring-[#16A34A]',
                  selected: statusGroup === '2xx',
                  onClick: () => resetPage(setStatusGroup)(statusGroup === '2xx' ? 'all' : '2xx'),
                },
                {
                  key: '4xx',
                  label: 'CLIENT ERROR (4XX)',
                  val: stats.clientErr,
                  icon: 'warning',
                  bg: 'bg-[#EA580C]',
                  ring: 'ring-[#EA580C]',
                  selected: statusGroup === '4xx',
                  onClick: () => resetPage(setStatusGroup)(statusGroup === '4xx' ? 'all' : '4xx'),
                },
                {
                  key: '5xx',
                  label: 'SERVER ERROR (5XX)',
                  val: stats.serverErr,
                  icon: 'error',
                  bg: 'bg-[#DC2626]',
                  ring: 'ring-[#DC2626]',
                  selected: statusGroup === '5xx',
                  onClick: () => resetPage(setStatusGroup)(statusGroup === '5xx' ? 'all' : '5xx'),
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
                placeholder="Search log ID, API endpoint, operator..."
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
                value={moduleFilter}
                onChange={resetPage(setModuleFilter)}
                options={moduleOptions}
                allLabel="All Modules"
                placeholder="Module"
              />
              <SearchableSelect
                value={roleFilter}
                onChange={resetPage(setRoleFilter)}
                options={roleOptions}
                allLabel="All User Types"
                placeholder="User Type"
              />
              <SearchableSelect
                value={methodFilter}
                onChange={resetPage(setMethodFilter)}
                options={METHOD_OPTIONS}
                allLabel="All Methods"
                placeholder="Method"
                searchable={false}
              />
            </FilterBar>

            <DataTable
              columns={columns}
              rows={paged}
              rowKey={(l) => l.id}
              minWidth={980}
              emptyMessage="No audit logs match the selected filters."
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

      {selectedLog &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Audit Log ${selectedLog.id}`}
            onClick={() => setSelectedLog(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90vh] bg-surface-bright border border-border-subtle shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon name="policy" size={20} />
                  <h2 className="font-display text-title-md font-bold truncate">
                    Audit Log Details — {selectedLog.id}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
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
                      Method
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle">
                      <StatusBadge variant={getMethodVariant(selectedLog.method)}>
                        {selectedLog.method}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Status
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle">
                      <StatusBadge variant={getStatusVariant(selectedLog.status)}>
                        {selectedLog.status < 400 ? 'SUCCESS' : 'FAILED'}
                      </StatusBadge>
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Log ID
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono font-semibold text-ink-primary">
                      {selectedLog.id}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      User ID
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono font-semibold text-ink-primary">
                      {selectedLog.operatorId}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      User Type
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-semibold text-ink-primary">
                      {selectedLog.role}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Module
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-semibold text-ink-primary">
                      {selectedLog.module}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Route Name
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary truncate" title={`${selectedLog.method} ${selectedLog.endpoint}`}>
                      {selectedLog.method} {selectedLog.endpoint}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      API URL
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary truncate" title={selectedLog.endpoint}>
                      {selectedLog.endpoint}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Status Code
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono font-bold text-ink-primary">
                      {selectedLog.status}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Message
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedLog.message || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Error Message
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedLog.errorMessage || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      IP Address
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-ink-primary">
                      {selectedLog.ipAddress}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Device
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedLog.device || 'desktop'}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Browser
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedLog.browser || 'Chrome'}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      OS
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle text-ink-primary">
                      {selectedLog.os || 'Windows'}
                    </div>
                  </div>

                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Created At
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-ink-primary">
                      {formatDateTime(selectedLog.timestamp)}
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Latency
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono font-semibold text-ink-primary">
                      {selectedLog.latencyMs} ms
                    </div>
                  </div>
                  <div>
                    <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                      Deleted At
                    </div>
                    <div className="p-2.5 bg-surface-low border border-border-subtle font-mono text-ink-primary">
                      —
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    Description
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle text-ink-primary">
                    {selectedLog.description || '—'}
                  </div>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    Request Body
                  </div>
                  <pre className="p-3 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary overflow-x-auto">
                    {selectedLog.requestPayload
                      ? JSON.stringify(selectedLog.requestPayload, null, 2)
                      : '{}'}
                  </pre>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    Response Body
                  </div>
                  <pre className="p-3 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary overflow-x-auto">
                    {JSON.stringify(selectedLog.responseBody || {}, null, 2)}
                  </pre>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    Request Query
                  </div>
                  <pre className="p-3 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary overflow-x-auto">
                    {JSON.stringify(selectedLog.queryParams || {}, null, 2)}
                  </pre>
                </div>

                <div>
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint mb-1">
                    User Agent
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle font-mono text-[12px] text-ink-primary break-all">
                    {selectedLog.userAgent}
                  </div>
                </div>
              </div>

              <footer className="px-5 py-3 border-t border-border-subtle flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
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
