import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { adminMasterDataService } from '../../services/adminMasterDataService';
import { Icon } from '../common/Icon';
import { Pagination } from '../common/Pagination';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import { SummaryKpiStrip } from '../common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../common/FilterBar';
import { DataTable, ActiveStatusCell } from '../common/DataTable';
import { sortRows } from '../../utils/sortRows';

const SORT_OPTIONS = [
  { value: 'default', label: 'ID (Ascending)' },
  { value: 'id_desc', label: 'ID (Descending)', get: (r) => r.id, dir: 'desc' },
  { value: 'name_asc', label: 'Name (A–Z)', get: (r) => r.name, dir: 'asc' },
  { value: 'name_desc', label: 'Name (Z–A)', get: (r) => r.name, dir: 'desc' },
  { value: 'code_asc', label: 'Code (A–Z)', get: (r) => r.code, dir: 'asc' },
  { value: 'category', label: 'Category', get: (r) => r.category, dir: 'asc' },
  { value: 'active', label: 'Active First', get: (r) => Boolean(r.active), dir: 'asc' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export function CompaniesMasterTab() {
  const { showToast } = useToast();
  const [items, setItems] = useState(() => adminMasterDataService.getCompanies());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pendingToggle, setPendingToggle] = useState(null);

  useEffect(() => {
    if (!pendingToggle) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPendingToggle(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingToggle]);

  const stats = useMemo(() => {
    const total = items.length;
    const activeCount = items.filter((i) => i.active).length;
    const inactiveCount = total - activeCount;
    return { total, activeCount, inactiveCount };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'active' && !item.active) return false;
      if (statusFilter === 'inactive' && item.active) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter]);

  const sortedRows = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const handleConfirmToggle = () => {
    if (!pendingToggle) return;
    const { item, nextVal } = pendingToggle;
    setPendingToggle(null);
    const updated = adminMasterDataService.toggleCompanyActive(item.id, nextVal);
    setItems(updated);
    showToast({
      variant: 'success',
      title: `${item.name} ${nextVal ? 'Activated' : 'Deactivated'}`,
      message: 'Company status updated.',
    });
  };

  return (
    <div className="space-y-3">
      {/* Summary KPI Cards */}
      <SummaryKpiStrip
        columnsClass="grid-cols-1 sm:grid-cols-3"
        cards={[
          {
            label: 'TOTAL COMPANIES',
            val: stats.total,
            icon: 'business',
            bg: 'bg-[#1D4ED8]',
          },
          {
            label: 'ACTIVE',
            val: stats.activeCount,
            icon: 'check_circle',
            bg: 'bg-[#16A34A]',
          },
          {
            label: 'INACTIVE',
            val: stats.inactiveCount,
            icon: 'block',
            bg: 'bg-[#DC2626]',
          },
        ]}
      />

      {/* Filters */}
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
          onChange={(v) => {
            setSearch(v);
            setCurrentPage(1);
          }}
          placeholder="Search company name, code, location..."
        />
        <SearchableSelect
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setCurrentPage(1);
          }}
          options={STATUS_OPTIONS}
          allLabel="All statuses"
          placeholder="Filter by status"
          searchable={false}
        />
      </FilterBar>

      {/* Table */}
      <DataTable
        className=""
        minWidth={780}
        rows={paged}
        rowKey={(item) => item.id}
        emptyMessage="No companies found."
        columns={[
          { key: 'id', header: 'ID', width: '12%', variant: 'id' },
          { key: 'code', header: 'Code', width: '17%', variant: 'code' },
          { key: 'name', header: 'Company Name', width: '25%' },
          { key: 'category', header: 'Category', width: '16%', variant: 'muted' },
          { key: 'location', header: 'Location', width: '16%', variant: 'muted' },
          { key: 'status', header: 'Status', width: '14%', render: (item) => (
            <ActiveStatusCell
              active={item.active}
              onRequestToggle={(nextVal) => setPendingToggle({ item, nextVal })}
              label={`Toggle status for ${item.name}`}
            />
          ) },
        ]}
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

      {/* Confirmation Modal */}
      {pendingToggle &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Status Change"
          >
            <div
              className="fixed inset-0"
              onClick={() => setPendingToggle(null)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
              <div className="mx-auto w-12 h-12 border flex items-center justify-center bg-[#2563EB] text-white border-[#2563EB]">
                <Icon name="business" size={24} />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-headline-md text-ink-primary">
                  {pendingToggle.nextVal ? 'Activate' : 'Deactivate'} {pendingToggle.item.name}?
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  This will mark {pendingToggle.item.code} as{' '}
                  {pendingToggle.nextVal ? 'Active' : 'Inactive'}.
                </p>
              </div>
              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingToggle(null)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmToggle}
                  className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
