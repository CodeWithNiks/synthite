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
  { value: 'module_asc', label: 'Module (A–Z)', get: (r) => r.module, dir: 'asc' },
];

function getActionVariant(actionType) {
  if (actionType === 'LOGIN_SUCCESS') return 'success';
  if (actionType === 'LOGIN_FAILED') return 'error';
  if (actionType === 'LOGOUT') return 'neutral';
  if (actionType === 'MANUAL_OVERRIDE') return 'orange';
  if (actionType === 'ANOMALY_DISCARD') return 'error';
  if (actionType === 'REALLOTMENT') return 'purple';
  if (actionType === 'CONFIG_UPDATE' || actionType === 'USER_MANAGEMENT') return 'teal';
  return 'primary';
}

export function AdminHistoryPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const allHistory = useMemo(() => auditLogsService.getActivityHistory(), []);

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedItem, setSelectedItem] = useState(null);

  const moduleOptions = useMemo(
    () => [...new Set(allHistory.map((h) => h.module))].map((m) => ({ value: m, label: m })),
    [allHistory]
  );
  const actionOptions = useMemo(
    () =>
      [...new Set(allHistory.map((h) => h.actionType))].map((a) => ({
        value: a,
        label: a.replace(/_/g, ' '),
      })),
    [allHistory]
  );

  const stats = useMemo(
    () => ({
      total: allHistory.length,
      logins: allHistory.filter(
        (h) =>
          h.actionType === 'LOGIN_SUCCESS' ||
          h.actionType === 'LOGIN_FAILED' ||
          h.actionType === 'LOGOUT'
      ).length,
      overrides: allHistory.filter((h) => h.actionType === 'MANUAL_OVERRIDE').length,
      config: allHistory.filter(
        (h) => h.actionType === 'CONFIG_UPDATE' || h.actionType === 'USER_MANAGEMENT'
      ).length,
      anomalies: allHistory.filter((h) => h.actionType === 'ANOMALY_DISCARD').length,
    }),
    [allHistory]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allHistory.filter((h) => {
      const d = h.timestamp.slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (endDate && d > endDate) return false;
      if (moduleFilter && h.module !== moduleFilter) return false;
      if (actionFilter && h.actionType !== actionFilter) return false;
      if (!q) return true;
      return (
        h.id.toLowerCase().includes(q) ||
        h.action.toLowerCase().includes(q) ||
        h.target.toLowerCase().includes(q) ||
        h.summary.toLowerCase().includes(q) ||
        h.actorId.toLowerCase().includes(q) ||
        h.actorName.toLowerCase().includes(q)
      );
    });
  }, [allHistory, search, fromDate, endDate, moduleFilter, actionFilter]);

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
      header: 'History ID / Time',
      width: '15%',
      variant: 'mono',
      value: (h) => h.id,
      secondary: (h) => `${formatDate(h.timestamp)} ${formatTime(h.timestamp)}`,
    },
    { key: 'module', header: 'Module', width: '13%' },
    {
      key: 'actor',
      header: 'Actor / Role',
      width: '19%',
      value: (h) => `${h.actorId} · ${h.actorName}`,
      secondary: (h) => h.role,
    },
    {
      key: 'action',
      header: 'Activity',
      width: '31%',
      value: (h) => h.action,
      secondary: (h) => h.summary,
    },
    {
      key: 'type',
      header: 'Category',
      width: '16%',
      render: (h) => (
        <StatusBadge variant={getActionVariant(h.actionType)}>
          {h.actionType.replace(/_/g, ' ')}
        </StatusBadge>
      ),
    },
    {
      key: 'view',
      header: 'Action',
      width: '6%',
      align: 'right',
      render: (h) => (
        <button
          type="button"
          onClick={() => setSelectedItem(h)}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          title="View Activity Details"
          aria-label={`View ${h.id} details`}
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
                <h1 className="font-display text-headline-lg text-ink-primary">Activity History</h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                  AUDIT & HISTORY · {filtered.length} EVENTS
                </div>
              </div>
            </div>

            <SummaryKpiStrip
              columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
              cards={[
                {
                  key: 'all',
                  label: 'TOTAL EVENTS',
                  val: stats.total,
                  icon: 'history',
                  bg: 'bg-[#1D4ED8]',
                  ring: 'ring-[#1D4ED8]',
                  selected: !actionFilter,
                  onClick: () => resetPage(setActionFilter)(''),
                },
                {
                  key: 'LOGIN_SUCCESS',
                  label: 'LOGIN HISTORY',
                  val: stats.logins,
                  icon: 'login',
                  bg: 'bg-[#16A34A]',
                  ring: 'ring-[#16A34A]',
                  selected: actionFilter === 'LOGIN_SUCCESS',
                  onClick: () =>
                    resetPage(setActionFilter)(
                      actionFilter === 'LOGIN_SUCCESS' ? '' : 'LOGIN_SUCCESS'
                    ),
                },
                {
                  key: 'MANUAL_OVERRIDE',
                  label: 'MANUAL OVERRIDES',
                  val: stats.overrides,
                  icon: 'admin_panel_settings',
                  bg: 'bg-[#EA580C]',
                  ring: 'ring-[#EA580C]',
                  selected: actionFilter === 'MANUAL_OVERRIDE',
                  onClick: () =>
                    resetPage(setActionFilter)(
                      actionFilter === 'MANUAL_OVERRIDE' ? '' : 'MANUAL_OVERRIDE'
                    ),
                },
                {
                  key: 'CONFIG_UPDATE',
                  label: 'CONFIG & USERS',
                  val: stats.config,
                  icon: 'settings',
                  bg: 'bg-[#0D9488]',
                  ring: 'ring-[#0D9488]',
                  selected: actionFilter === 'CONFIG_UPDATE',
                  onClick: () =>
                    resetPage(setActionFilter)(
                      actionFilter === 'CONFIG_UPDATE' ? '' : 'CONFIG_UPDATE'
                    ),
                },
                {
                  key: 'ANOMALY_DISCARD',
                  label: 'ANOMALY EVENTS',
                  val: stats.anomalies,
                  icon: 'warning',
                  bg: 'bg-[#DC2626]',
                  ring: 'ring-[#DC2626]',
                  selected: actionFilter === 'ANOMALY_DISCARD',
                  onClick: () =>
                    resetPage(setActionFilter)(
                      actionFilter === 'ANOMALY_DISCARD' ? '' : 'ANOMALY_DISCARD'
                    ),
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
                placeholder="Search history ID, actor, target, summary..."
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
                value={actionFilter}
                onChange={resetPage(setActionFilter)}
                options={actionOptions}
                allLabel="All Categories"
                placeholder="Category"
              />
            </FilterBar>

            <DataTable
              columns={columns}
              rows={paged}
              rowKey={(h) => h.id}
              minWidth={940}
              emptyMessage="No activity history matches the selected filters."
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
            aria-label={`Activity ${selectedItem.id}`}
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="w-full max-w-2xl max-h-[90vh] bg-surface-bright border border-border-subtle shadow-2xl flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon name="history" size={20} />
                  <h2 className="font-display text-title-md font-bold truncate">
                    Activity Details — {selectedItem.id}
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
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Timestamp
                    </div>
                    <div className="font-mono font-semibold text-ink-primary mt-0.5">
                      {formatDateTime(selectedItem.timestamp)}
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Module & Target
                    </div>
                    <div className="font-semibold text-ink-primary mt-0.5">
                      {selectedItem.module} · <span className="font-mono">{selectedItem.target}</span>
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Actor
                    </div>
                    <div className="font-semibold text-ink-primary mt-0.5">
                      {selectedItem.actorId} · {selectedItem.actorName} ({selectedItem.role})
                    </div>
                  </div>
                  <div className="p-3 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Category
                    </div>
                    <div className="mt-1">
                      <StatusBadge variant={getActionVariant(selectedItem.actionType)}>
                        {selectedItem.actionType.replace(/_/g, ' ')}
                      </StatusBadge>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-surface-low border border-border-subtle">
                  <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                    Summary
                  </div>
                  <div className="text-ink-primary mt-1">{selectedItem.summary}</div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-label-sm uppercase font-bold text-primary dark:text-primary-tint">
                    Event Metadata
                  </div>
                  <pre className="p-3 bg-[#0F172A] text-[#E2E8F0] font-mono text-[12px] overflow-x-auto border border-border-subtle">
                    {JSON.stringify(selectedItem.details || {}, null, 2)}
                  </pre>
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
