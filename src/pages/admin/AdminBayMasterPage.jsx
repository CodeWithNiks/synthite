import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { bayMasterService } from '../../services/bayMasterService';
import { plantConfigService } from '../../services/plantConfigService';
import { ADMIN_NAV } from './adminNav';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { sortRows } from '../../utils/sortRows';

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

export function AdminBayMasterPage({ session }) {
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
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

  useEffect(() => {
    if (!pendingToggle) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPendingToggle(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingToggle]);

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

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content w-full mx-auto space-y-4">
            {/* Header Card (matching Bay Allocator) */}
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">Bay Master</h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5 flex flex-wrap items-center gap-2">
                  <span>PLANT: {plantConfig.plantName || 'TastePark Plant'}</span>
                  <span>·</span>
                  <span className="text-primary dark:text-primary-tint font-bold">
                    {filteredBays.length} BAYS
                  </span>
                </div>
              </div>

              {!plantConfig.bayAvailable && (
                <div className="px-3 py-1.5 border text-body-sm font-medium inline-flex items-center gap-2 bg-[#DC2626] text-white border-[#DC2626]">
                  <Icon name="info" size={16} />
                  Bays are currently disabled in Plant Configuration.
                </div>
              )}
            </div>

            {/* Summary KPI Strip */}
            <SummaryKpiStrip
              columnsClass="grid-cols-2 lg:grid-cols-4"
              cards={[
                { label: 'TOTAL BAYS', val: stats.total, icon: 'warehouse', bg: 'bg-[#1D4ED8]' },
                {
                  label: 'ACTIVE BAYS',
                  val: stats.activeCount,
                  icon: 'check_circle',
                  bg: 'bg-[#16A34A]',
                },
                {
                  label: 'INACTIVE BAYS',
                  val: stats.inactiveCount,
                  icon: 'block',
                  bg: 'bg-[#DC2626]',
                },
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
                placeholder="Search Bay ID, Bay Name, Materials..."
              />
              <SearchableSelect
                value={statusFilter}
                onChange={(v) => {
                  setStatusFilter(v);
                  setCurrentPage(1);
                }}
                options={STATUS_OPTIONS}
                allLabel="All Statuses"
                placeholder="Active / Inactive"
                searchable={false}
              />
              <SearchableSelect
                value={microFilter}
                onChange={(v) => {
                  setMicroFilter(v);
                  setCurrentPage(1);
                }}
                options={MICRO_OPTIONS}
                allLabel="All Micro-Weighment"
                placeholder="Special Micro-Weighment"
                searchable={false}
              />
            </FilterBar>

            {/* Table (Tablet & Laptop) — Fixed column widths */}
            <div className="hidden md:block uws-card rounded-none overflow-hidden">
              <div className="overflow-x-auto">
                <table className="uws-table w-full min-w-[900px] table-fixed text-left border-collapse">
                  <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                    <tr>
                      <th className="w-[14%] px-4 py-3">Bay ID</th>
                      <th className="w-[26%] px-4 py-3">Bay Name</th>
                      <th className="w-[28%] px-4 py-3">Materials</th>
                      <th className="w-[17%] px-4 py-3">Special Micro-Weighment</th>
                      <th className="w-[15%] px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle text-body-sm">
                    {paginatedBays.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-ink-secondary">
                          <TableEmptyState message="No bays match the selected filters." />
                        </td>
                      </tr>
                    ) : (
                      paginatedBays.map((bay) => (
                        <tr key={bay.bayId} className="hover:bg-surface-low transition-colors">
                          <td className="px-4 py-2.5 font-mono font-bold text-primary dark:text-primary-tint truncate">
                            {bay.bayId}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-ink-primary truncate" title={bay.bayName}>
                            {bay.bayName}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {(bay.materials || []).map((mat) => (
                                <span
                                  key={mat}
                                  className="px-2 py-0.5 bg-surface-low border border-border-subtle text-[11px] font-medium text-ink-primary truncate max-w-[180px]"
                                  title={mat}
                                >
                                  {mat}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <PillSwitch
                                checked={bay.specialMicroWeighment}
                                onChange={(val) => handleRequestToggleMicro(bay, val)}
                                label={`Toggle special micro-weighment for ${bay.bayId}`}
                              />
                              <span className="font-mono text-[11px] font-semibold text-ink-secondary">
                                {bay.specialMicroWeighment ? 'ON' : 'OFF'}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <PillSwitch
                                checked={bay.active}
                                onChange={(val) => handleRequestToggleActive(bay, val)}
                                label={`Toggle active status for ${bay.bayId}`}
                              />
                              <span
                                className={`font-mono text-[11px] font-bold uppercase ${
                                  bay.active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                                }`}
                              >
                                {bay.active ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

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
          </div>
        </main>
      </div>
      {/* Confirmation Modal on Toggle Change */}
      {pendingToggle &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Bay Setting Change"
          >
            <div
              className="fixed inset-0"
              onClick={() => setPendingToggle(null)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
              <div className="mx-auto w-12 h-12 border flex items-center justify-center bg-[#2563EB] text-white border-[#2563EB]">
                <Icon name="warehouse" size={24} />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display text-headline-md text-ink-primary">
                  {pendingToggle.title}
                </h3>
                <p className="text-body-sm text-ink-secondary">{pendingToggle.description}</p>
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
