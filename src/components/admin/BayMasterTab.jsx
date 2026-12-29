import React, { useMemo, useState } from 'react';
import { bayMasterService } from '../../services/bayMasterService';
import { plantConfigService } from '../../services/plantConfigService';
import { ConfirmModal } from '../common/ConfirmModal';
import { Icon } from '../common/Icon';
import { Pagination } from '../common/Pagination';
import { SearchableSelect } from '../common/SearchableSelect';
import { SummaryKpiStrip } from '../common/SummaryKpiStrip';
import { useToast } from '../common/Toast';
import { FilterBar, FilterSearchInput } from '../common/FilterBar';
import { DataTable, ActiveStatusCell } from '../common/DataTable';
import { sortRows } from '../../utils/sortRows';
import { EditBayRelaxationDrawer } from '../../drawers/admin/EditBayRelaxationDrawer';

const SORT_OPTIONS = [
  { value: 'default', label: 'Bay ID (Ascending)' },
  { value: 'bay_desc', label: 'Bay ID (Descending)', get: (r) => r.bayId, dir: 'desc' },
  { value: 'name_asc', label: 'Bay Name (A–Z)', get: (r) => r.bayName, dir: 'asc' },
  { value: 'name_desc', label: 'Bay Name (Z–A)', get: (r) => r.bayName, dir: 'desc' },
  { value: 'active', label: 'Active First', get: (r) => Boolean(r.active), dir: 'asc' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const MICRO_OPTIONS = [
  { value: 'enabled', label: 'Micro-Weighment Enabled' },
  { value: 'disabled', label: 'Micro-Weighment Disabled' },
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

export function BayMasterTab({ session }) {
  const { showToast } = useToast();
  const plantConfig = useMemo(
    () => plantConfigService.getConfig(session?.plantId),
    [session?.plantId]
  );

  const [bays, setBays] = useState(() => bayMasterService.getAll());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [microFilter, setMicroFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pendingToggle, setPendingToggle] = useState(null);
  const [editingBay, setEditingBay] = useState(null);

  const stats = useMemo(() => {
    const total = bays.length;
    const activeCount = bays.filter((b) => b.active).length;
    const inactiveCount = total - activeCount;
    const specialMicroCount = bays.filter((b) => b.specialMicroWeighment).length;
    return { total, activeCount, inactiveCount, specialMicroCount };
  }, [bays]);

  const filteredBays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bays.filter((b) => {
      if (statusFilter === 'active' && !b.active) return false;
      if (statusFilter === 'inactive' && b.active) return false;
      if (microFilter === 'enabled' && !b.specialMicroWeighment) return false;
      if (microFilter === 'disabled' && b.specialMicroWeighment) return false;
      if (!q) return true;
      return (
        b.bayId.toLowerCase().includes(q) ||
        b.bayName.toLowerCase().includes(q) ||
        (b.materials || []).some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [bays, searchQuery, statusFilter, microFilter]);

  const sortedRows = useMemo(() => sortRows(filteredBays, sortBy, SORT_OPTIONS), [filteredBays, sortBy]);
  const paginatedBays = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const handleRequestToggleActive = (bay, nextVal) => {
    setPendingToggle({
      bay,
      field: 'active',
      nextVal,
      title: `${nextVal ? 'Activate' : 'Deactivate'} ${bay.bayId}?`,
      description: `${bay.bayName} will be marked as ${nextVal ? 'Active' : 'Inactive'}.`,
    });
  };

  const handleRequestToggleMicro = (bay, nextVal) => {
    setPendingToggle({
      bay,
      field: 'specialMicroWeighment',
      nextVal,
      title: `${nextVal ? 'Enable' : 'Disable'} Special Micro-Weighment?`,
      description: `Special Micro-Weighment for ${bay.bayId} (${bay.bayName}) will be turned ${nextVal ? 'ON' : 'OFF'}.`,
    });
  };

  const handleConfirmToggle = () => {
    if (!pendingToggle) return;
    const { bay, field, nextVal } = pendingToggle;
    setPendingToggle(null);

    const updated = bayMasterService.updateBay(bay.bayId, { [field]: nextVal });
    setBays(updated);

    if (field === 'active') {
      showToast({
        variant: 'success',
        title: `${bay.bayId} ${nextVal ? 'Activated' : 'Deactivated'}`,
        message: `${bay.bayName} is now ${nextVal ? 'Active' : 'Inactive'}.`,
      });
    } else {
      showToast({
        variant: 'success',
        title: `${bay.bayId} Micro-Weighment Updated`,
        message: `Special Micro-Weighment ${nextVal ? 'enabled' : 'disabled'} for ${bay.bayName}.`,
      });
    }
  };

  const handleSaveRelaxation = ({ bayId, relaxationBeforeMin, relaxationAfterMin }) => {
    const updated = bayMasterService.updateBay(bayId, {
      relaxationBeforeMin,
      relaxationAfterMin,
    });
    setBays(updated);
    setEditingBay(null);
    showToast({
      variant: 'success',
      title: `${bayId} Relaxation Time Updated`,
      message: `Before: ${relaxationBeforeMin} min · After: ${relaxationAfterMin} min.`,
    });
  };

  return (
    <div className="space-y-4">
      {!plantConfig.bayAvailable && (
        <div className="px-3 py-2 border text-body-sm font-medium inline-flex items-center gap-2 bg-[#DC2626] text-white border-[#DC2626]">
          <Icon name="info" size={16} />
          Bays are currently disabled in Plant Configuration.
        </div>
      )}

      <SummaryKpiStrip
        cards={[
          { label: 'TOTAL BAYS', val: stats.total, icon: 'warehouse', bg: 'bg-[#1D4ED8]' },
          {
            label: 'ACTIVE BAYS',
            val: stats.activeCount,
            icon: 'check_circle',
            bg: 'bg-[#16A34A]',
          },
          { label: 'INACTIVE BAYS', val: stats.inactiveCount, icon: 'block', bg: 'bg-[#DC2626]' },
          {
            label: 'SPECIAL MICRO-WEIGHMENT',
            val: stats.specialMicroCount,
            icon: 'scale',
            bg: 'bg-[#7C3AED]',
          },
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
          value={searchQuery}
          onChange={(v) => {
            setSearchQuery(v);
            setCurrentPage(1);
          }}
          placeholder="Search bay ID, bay name, materials..."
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
        <SearchableSelect
          value={microFilter}
          onChange={(v) => {
            setMicroFilter(v);
            setCurrentPage(1);
          }}
          options={MICRO_OPTIONS}
          allLabel="All micro-weighment"
          placeholder="Special micro-weighment"
          searchable={false}
        />
      </FilterBar>

      {/* Table (Tablet & Laptop) */}
      <DataTable
        className="hidden md:block"
        minWidth={1020}
        rows={paginatedBays}
        rowKey={(bay) => bay.bayId}
        emptyMessage="No bays match the selected filters."
        columns={[
          { key: 'bayId', header: 'Bay ID', width: '11%', variant: 'id' },
          { key: 'bayName', header: 'Bay Name', width: '22%' },
          {
            key: 'materials',
            header: 'Materials',
            width: '23%',
            render: (bay) => (
              <div className="flex gap-1 overflow-hidden" title={(bay.materials || []).join(', ')}>
                {(bay.materials || []).map((mat) => (
                  <span
                    key={mat}
                    className="px-2 py-0.5 bg-surface-low border border-border-subtle text-[11px] font-medium text-ink-primary truncate max-w-[160px] shrink-0"
                  >
                    {mat}
                  </span>
                ))}
              </div>
            ),
          },
          {
            key: 'relaxation',
            header: 'Relaxation Time',
            width: '15%',
            render: (bay) => (
              <div className="font-mono text-[12.5px] leading-snug text-ink-primary">
                <div className="truncate">Before: {bay.relaxationBeforeMin ?? 30} min</div>
                <div className="truncate text-ink-secondary">After: {bay.relaxationAfterMin ?? 30} min</div>
              </div>
            ),
          },
          {
            key: 'micro',
            header: 'Special Micro-Weighment',
            width: '13%',
            render: (bay) => (
              <ActiveStatusCell
                active={bay.specialMicroWeighment}
                onRequestToggle={(val) => handleRequestToggleMicro(bay, val)}
                label={`Toggle special micro-weighment for ${bay.bayId}`}
                onText="ON"
                offText="OFF"
                neutral
              />
            ),
          },
          {
            key: 'status',
            header: 'Status',
            width: '10%',
            render: (bay) => (
              <ActiveStatusCell
                active={bay.active}
                onRequestToggle={(val) => handleRequestToggleActive(bay, val)}
                label={`Toggle active status for ${bay.bayId}`}
              />
            ),
          },
          {
            key: 'action',
            header: 'Action',
            width: '6%',
            align: 'right',
            render: (bay) => (
              <button
                type="button"
                onClick={() => setEditingBay(bay)}
                className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint"
                title="Edit Relaxation Time"
                aria-label={`Edit relaxation time for ${bay.bayId}`}
              >
                <Icon name="edit" size={17} />
              </button>
            ),
          },
        ]}
      />

      {/* Mobile Card List (< md) */}
      <div className="md:hidden space-y-2.5">
        {paginatedBays.length === 0 ? (
          <div className="uws-card rounded-none p-6 text-center text-body-sm text-ink-secondary">
            No bays match the selected filters.
          </div>
        ) : (
          paginatedBays.map((bay) => (
            <div key={bay.bayId} className="uws-card rounded-none p-3.5 space-y-2.5 text-body-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-primary dark:text-primary-tint">
                  {bay.bayId}
                </span>
                <span
                  className={`font-mono text-[11px] font-bold uppercase ${
                    bay.active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {bay.active ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </div>
              <div className="font-medium text-ink-primary">{bay.bayName}</div>
              <div className="flex flex-wrap gap-1">
                {(bay.materials || []).map((mat) => (
                  <span
                    key={mat}
                    className="px-2 py-0.5 bg-surface-low border border-border-subtle text-[11px] text-ink-primary"
                  >
                    {mat}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between text-[12px] font-mono text-ink-secondary">
                <span>
                  Before: {bay.relaxationBeforeMin ?? 30} min · After: {bay.relaxationAfterMin ?? 30} min
                </span>
                <button
                  type="button"
                  onClick={() => setEditingBay(bay)}
                  className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint"
                  title="Edit Relaxation Time"
                  aria-label={`Edit relaxation time for ${bay.bayId}`}
                >
                  <Icon name="edit" size={16} />
                </button>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-ink-secondary">Micro-Weighment</span>
                  <PillSwitch
                    checked={bay.specialMicroWeighment}
                    onChange={(val) => handleRequestToggleMicro(bay, val)}
                    label={`Toggle special micro-weighment for ${bay.bayId}`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-ink-secondary">Active</span>
                  <PillSwitch
                    checked={bay.active}
                    onChange={(val) => handleRequestToggleActive(bay, val)}
                    label={`Toggle active status for ${bay.bayId}`}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {filteredBays.length > 0 && (
        <Pagination
          totalItems={filteredBays.length}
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
        icon="warehouse"
        variant="primary"
        title={pendingToggle?.title || ''}
        description={pendingToggle?.description || ''}
      />

      <EditBayRelaxationDrawer
        isOpen={Boolean(editingBay)}
        onClose={() => setEditingBay(null)}
        bay={editingBay}
        onSave={handleSaveRelaxation}
      />
    </div>
  );
}
