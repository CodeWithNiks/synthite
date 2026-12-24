import React, { useMemo, useState } from 'react';
import { adminMasterDataService } from '../../services/adminMasterDataService';
import { ConfirmModal } from '../common/ConfirmModal';
import { Pagination } from '../common/Pagination';
import { SearchableSelect } from '../common/SearchableSelect';
import { SummaryKpiStrip } from '../common/SummaryKpiStrip';
import { useToast } from '../common/Toast';
import { FilterBar, FilterSearchInput } from '../common/FilterBar';
import { DataTable, ActiveStatusCell } from '../common/DataTable';
import { sortRows } from '../../utils/sortRows';

const SORT_OPTIONS = [
  { value: 'default', label: 'ID (Ascending)' },
  { value: 'id_desc', label: 'ID (Descending)', get: (r) => r.id, dir: 'desc' },
  { value: 'name_asc', label: 'Name (A–Z)', get: (r) => r.name, dir: 'asc' },
  { value: 'name_desc', label: 'Name (Z–A)', get: (r) => r.name, dir: 'desc' },
  { value: 'code_asc', label: 'Code (A–Z)', get: (r) => r.code, dir: 'asc' },
  { value: 'capacityKg_desc', label: 'Capacity (High–Low)', get: (r) => Number(r.capacityKg) || 0, dir: 'desc' },
  { value: 'capacityKg_asc', label: 'Capacity (Low–High)', get: (r) => Number(r.capacityKg) || 0, dir: 'asc' },
  { value: 'active', label: 'Active First', get: (r) => Boolean(r.active), dir: 'asc' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

function PillSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-[44px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-state ease-state ${
        checked ? 'bg-primary border-primary' : 'bg-[#DC2626] border-[#DC2626]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform duration-state ease-state ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

export function MicroWeighbridgesMasterTab() {
  const { showToast } = useToast();
  const [items, setItems] = useState(() => adminMasterDataService.getMicroWeighbridges());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pendingToggle, setPendingToggle] = useState(null);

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
        item.id.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.bayId.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter]);

  const sortedRows = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const handleConfirmToggle = () => {
    if (!pendingToggle) return;
    const { item, nextVal } = pendingToggle;
    setPendingToggle(null);
    const updated = adminMasterDataService.toggleMicroWeighbridgeActive(item.id, nextVal);
    setItems(updated);
    showToast({
      variant: 'success',
      title: `${item.code} ${nextVal ? 'Activated' : 'Deactivated'}`,
      message: `${item.name} is now ${nextVal ? 'Active' : 'Inactive'}.`,
    });
  };

  return (
    <div className="space-y-4">
      <SummaryKpiStrip
        cards={[
          {
            label: 'TOTAL MICRO-WEIGHBRIDGES',
            val: stats.total,
            icon: 'monitor_weight',
            bg: 'bg-[#1D4ED8]',
          },
          { label: 'ACTIVE', val: stats.activeCount, icon: 'check_circle', bg: 'bg-[#16A34A]' },
          { label: 'INACTIVE', val: stats.inactiveCount, icon: 'block', bg: 'bg-[#DC2626]' },
        ]}
      />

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
          onChange={(v) => {
            setSearch(v);
            setCurrentPage(1);
          }}
          placeholder="Search micro-weighbridge ID, code, name, bay..."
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
        className="hidden md:block"
        minWidth={780}
        rows={paginated}
        rowKey={(item) => item.id}
        emptyMessage="No micro-weighbridges match the selected filters."
        columns={[
          { key: 'id', header: 'ID', width: '12%', variant: 'id' },
          { key: 'code', header: 'Code', width: '13%', variant: 'code' },
          { key: 'name', header: 'Micro-Weighbridge Name', width: '29%' },
          { key: 'bayId', header: 'Assigned Bay', width: '16%', render: (item) => (
            <span className="px-2 py-0.5 bg-surface-low border border-border-subtle font-mono text-[11px] font-semibold text-primary dark:text-primary-tint">
              {item.bayId}
            </span>
          ) },
          { key: 'capacity', header: 'Capacity', width: '15%', variant: 'mono', value: (r) => `${Number(r.capacityKg).toLocaleString()} KG` },
          { key: 'status', header: 'Status', width: '15%', render: (item) => (
            <ActiveStatusCell
              active={item.active}
              onRequestToggle={(nextVal) => setPendingToggle({ item, nextVal })}
              label={`Toggle status for ${item.name}`}
            />
          ) },
        ]}
      />

      {/* Mobile Card List */}
      <div className="md:hidden space-y-2.5">
        {paginated.map((item) => (
          <div key={item.id} className="uws-card rounded-none p-3.5 space-y-2 text-body-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-primary dark:text-primary-tint">
                {item.id}
              </span>
              <span
                className={`font-mono text-[11px] font-bold uppercase ${
                  item.active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                }`}
              >
                {item.active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
            <div className="font-medium text-ink-primary">{item.name}</div>
            <div className="text-[12px] text-ink-secondary font-mono">
              {item.code} · {item.bayId} · {Number(item.capacityKg).toLocaleString()} KG
            </div>
            <div className="flex items-center justify-end pt-2 border-t border-border-subtle">
              <PillSwitch
                checked={item.active}
                onChange={(val) => setPendingToggle({ item, nextVal: val })}
                label={`Toggle status for ${item.name}`}
              />
            </div>
          </div>
        ))}
      </div>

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

      <ConfirmModal
        open={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggle}
        icon="monitor_weight"
        variant="primary"
        title={
          pendingToggle
            ? `${pendingToggle.nextVal ? 'Activate' : 'Deactivate'} ${pendingToggle.item.code}?`
            : ''
        }
        description={
          pendingToggle
            ? `${pendingToggle.item.name} (${pendingToggle.item.bayId}) will be marked as ${pendingToggle.nextVal ? 'Active' : 'Inactive'}.`
            : ''
        }
      />
    </div>
  );
}
