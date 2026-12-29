import React, { useMemo, useState } from 'react';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { SummaryKpiStrip } from '../../components/common/SummaryKpiStrip';
import { useToast } from '../../components/common/Toast';
import { CreateUserDrawer } from '../../drawers/admin/CreateUserDrawer';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { UserDetailsDrawer } from '../../drawers/admin/UserDetailsDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { adminMasterDataService } from '../../services/adminMasterDataService';
import { adminUsersService, USER_ROLES } from '../../services/adminUsersService';
import { bayMasterService } from '../../services/bayMasterService';
import { plantConfigService } from '../../services/plantConfigService';
import { ADMIN_NAV } from './adminNav';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { formatDate, formatTime } from '../../utils/dateFormat';
import { sortRows } from '../../utils/sortRows';

const SORT_OPTIONS = [
  { value: 'default', label: 'Default Order' },
  { value: 'name_asc', label: 'Name (A–Z)', get: (r) => r.name, dir: 'asc' },
  { value: 'name_desc', label: 'Name (Z–A)', get: (r) => r.name, dir: 'desc' },
  { value: 'operator', label: 'Operator ID', get: (r) => r.operatorId, dir: 'asc' },
  { value: 'role', label: 'Role', get: (r) => r.role, dir: 'asc' },
  { value: 'active', label: 'Active First', get: (r) => Boolean(r.active), dir: 'asc' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const ROLE_OPTIONS = USER_ROLES.map((r) => ({ value: r.value, label: r.label }));
const CREATE_ROLE_OPTIONS = USER_ROLES.filter((r) => r.value !== 'Admin').map((r) => ({
  value: r.value,
  label: r.label,
}));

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

export function AdminRolesUsersPage({ session }) {
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const plantConfig = useMemo(
    () => plantConfigService.getConfig(session?.plantId),
    [session?.plantId]
  );

  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState(() => adminUsersService.getAll());
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawers
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewUser, setViewUser] = useState(null);

  // Confirmation modals
  const [pendingToggle, setPendingToggle] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingResetPassword, setPendingResetPassword] = useState(null);
  const [pendingLockToggle, setPendingLockToggle] = useState(null);
  const [roleSettings, setRoleSettings] = useState(() => adminUsersService.getRoleSettings());
  const [pendingRoleToggle, setPendingRoleToggle] = useState(null);

  const weighbridgeOptions = useMemo(
    () =>
      adminMasterDataService.getWeighbridges().map((wb) => ({
        value: wb.code,
        label: `${wb.code} — ${wb.name}`,
      })),
    []
  );

  const bayOptions = useMemo(
    () =>
      bayMasterService.getAll().map((b) => ({
        value: b.bayId,
        label: `${b.bayId} — ${b.bayName}`,
      })),
    []
  );

  const allMicroWeighbridges = useMemo(
    () => adminMasterDataService.getMicroWeighbridges(),
    []
  );

  const stats = useMemo(() => {
    const total = users.length;
    const activeCount = users.filter((u) => u.active).length;
    const inactiveCount = total - activeCount;
    return { total, activeCount, inactiveCount };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.active) return false;
      if (statusFilter === 'inactive' && u.active) return false;
      if (!q) return true;
      return (
        u.operatorId.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.assignedWeighbridgeId || '').toLowerCase().includes(q) ||
        (u.assignedBayId || '').toLowerCase().includes(q) ||
        (u.assignedMicroWeighbridgeId || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const sortedRows = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, currentPage, pageSize]);

  const handleCreateUser = ({
    role,
    operatorId,
    name,
    assignedWeighbridgeId,
    assignedBayId,
    assignedMicroWeighbridgeId,
    assignmentType,
  }) => {
    if (!operatorId.trim()) {
      showToast({
        variant: 'error',
        title: 'Operator ID Required',
        message: 'Please enter an Operator ID (username).',
      });
      return;
    }
    if (!name.trim()) {
      showToast({
        variant: 'error',
        title: 'Operator Name Required',
        message: 'Please enter the operator full name.',
      });
      return;
    }
    if (assignmentType === 'weighbridge' && !assignedWeighbridgeId) {
      showToast({
        variant: 'error',
        title: 'Weighbridge Required',
        message: 'Please select a Weighbridge for this Weighment Terminal user.',
      });
      return;
    }
    if (assignmentType === 'bay' && !assignedBayId) {
      showToast({
        variant: 'error',
        title: 'Bay Required',
        message: `Please select a Bay for this ${role}.`,
      });
      return;
    }

    try {
      const updated = adminUsersService.createUser({
        operatorId,
        name,
        role,
        assignedWeighbridgeId,
        assignedBayId,
        assignedMicroWeighbridgeId,
      });
      setUsers(updated);
      setCurrentPage(1);
      setIsAddOpen(false);
      showToast({
        variant: 'success',
        title: 'User Created',
        message: `${operatorId.trim().toUpperCase()} (${role}) added.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to Create User',
        message: err.message,
      });
    }
  };

  const handleConfirmToggle = () => {
    if (!pendingToggle) return;
    const { user, nextVal } = pendingToggle;
    setPendingToggle(null);
    const updated = adminUsersService.toggleUserActive(user.id, nextVal);
    setUsers(updated);
    showToast({
      variant: 'success',
      title: `${user.operatorId} ${nextVal ? 'Activated' : 'Deactivated'}`,
      message: `${user.name} is now ${nextVal ? 'Active' : 'Inactive'}.`,
    });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const user = pendingDelete;
    setPendingDelete(null);
    const updated = adminUsersService.deleteUser(user.id);
    setUsers(updated);
    showToast({
      variant: 'success',
      title: 'User Deleted',
      message: `${user.operatorId} (${user.name}) has been removed.`,
    });
  };

  const handleConfirmRoleToggle = () => {
    if (!pendingRoleToggle) return;
    const { role, field, nextVal, label } = pendingRoleToggle;
    setPendingRoleToggle(null);
    const updated = adminUsersService.toggleRoleSetting(role.code, field, nextVal);
    setRoleSettings(updated);
    showToast({
      variant: 'success',
      title: `${role.label} Updated`,
      message: `${label} ${nextVal ? 'enabled' : 'disabled'}.`,
    });
  };

  const handleConfirmResetPassword = () => {
    if (!pendingResetPassword) return;
    const user = pendingResetPassword;
    setPendingResetPassword(null);
    showToast({
      variant: 'success',
      title: 'Password Reset',
      message: `Password reset link / temporary credentials issued for ${user.operatorId}.`,
    });
  };

  const handleConfirmLockToggle = () => {
    if (!pendingLockToggle) return;
    const { user, nextLocked } = pendingLockToggle;
    setPendingLockToggle(null);
    const updated = adminUsersService.toggleUserLocked(user.id, nextLocked);
    setUsers(updated);
    if (viewUser && viewUser.id === user.id) {
      setViewUser({ ...viewUser, locked: nextLocked });
    }
    showToast({
      variant: 'success',
      title: `${user.operatorId} ${nextLocked ? 'Locked' : 'Unlocked'}`,
      message: `${user.name} account is now ${nextLocked ? 'Locked' : 'Unlocked'}.`,
    });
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
            {/* Header Card — button-shaped tabs */}
            <div className="uws-card rounded-none p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'users'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
                >
                  <Icon name="group" size={16} />
                  Users
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('roles')}
                  className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 activeTab === 'roles'
 ? 'bg-primary text-primary-foreground border border-primary'
 : 'uws-btn-secondary'
 }`}
                >
                  <Icon name="badge" size={16} />
                  Roles
                </button>
              </div>

              {activeTab === 'users' && (
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  className="h-9 bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-semibold rounded-none px-3 text-body-sm inline-flex items-center gap-1.5 transition-all"
                >
                  <Icon name="add" size={16} />
                  Create User
                </button>
              )}
            </div>

            {activeTab === 'users' ? (
              <>
                <SummaryKpiStrip
                  cards={[
                    { label: 'TOTAL USERS', val: stats.total, icon: 'group', bg: 'bg-[#1D4ED8]' },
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

                {/* Filters Bar — uniform h-9 text-[13px], non-capitalized labels */}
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
                    placeholder="Search operator ID, name, unit..."
                  />
                  <SearchableSelect
                    value={roleFilter}
                    onChange={(v) => {
                      setRoleFilter(v);
                      setCurrentPage(1);
                    }}
                    options={ROLE_OPTIONS}
                    allLabel="All roles"
                    placeholder="Filter by role"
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

                {/* Table (Tablet & Laptop) */}
                <div className="hidden md:block uws-card rounded-none overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="uws-table w-full min-w-[960px] table-fixed text-left border-collapse">
                      <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                        <tr>
                          <th className="w-[13%] px-4 py-3">Operator ID</th>
                          <th className="w-[18%] px-4 py-3">Operator Name</th>
                          <th className="w-[18%] px-4 py-3">Role</th>
                          <th className="w-[14%] px-4 py-3">Last Login</th>
                          <th className="w-[13%] px-4 py-3">Status</th>
                          <th className="w-[13%] px-4 py-3">Lock</th>
                          <th className="w-[11%] px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle text-body-sm">
                        {paginated.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center text-ink-secondary">
                              <TableEmptyState message="No users match the selected filters." />
                            </td>
                          </tr>
                        ) : (
                          paginated.map((u) => (
                            <tr key={u.id} className="hover:bg-surface-low transition-colors">
                              <td className="px-4 py-2.5 font-mono font-bold text-primary dark:text-primary-tint truncate">
                                {u.operatorId}
                              </td>
                              <td className="px-4 py-2.5 font-medium text-ink-primary truncate">
                                {u.name}
                              </td>
                              <td className="px-4 py-2.5 text-ink-primary truncate">{u.role}</td>
                              <td className="px-4 py-2.5">
                                {u.lastLoginAt ? (
                                  <div className="font-mono text-[12px] leading-snug">
                                    <div className="text-ink-primary truncate">
                                      {formatDate(u.lastLoginAt)}
                                    </div>
                                    <div className="text-ink-secondary text-[11px] truncate">
                                      {formatTime(u.lastLoginAt)}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="font-mono text-[12px] text-ink-secondary">
                                    Never
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-2.5">
                                  <PillSwitch
                                    checked={u.active}
                                    onChange={(val) => setPendingToggle({ user: u, nextVal: val })}
                                    label={`Toggle status for ${u.operatorId}`}
                                  />
                                  <span
                                    className={`font-mono text-[11px] font-bold uppercase ${
                                      u.active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                                    }`}
                                  >
                                    {u.active ? 'ACTIVE' : 'INACTIVE'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-2.5">
                                  <PillSwitch
                                    checked={Boolean(u.locked)}
                                    onChange={(val) =>
                                      setPendingLockToggle({ user: u, nextLocked: val })
                                    }
                                    label={`Toggle lock for ${u.operatorId}`}
                                  />
                                  <span
                                    className={`font-mono text-[11px] font-bold uppercase ${
                                      u.locked ? 'text-[#DC2626]' : 'text-[#16A34A]'
                                    }`}
                                  >
                                    {u.locked ? 'LOCKED' : 'UNLOCKED'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setViewUser(u)}
                                    className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container text-primary dark:text-primary-tint transition-colors inline-flex items-center justify-center"
                                    title={`View ${u.operatorId} Details`}
                                    aria-label={`View ${u.operatorId} Details`}
                                  >
                                    <Icon name="open_in_new" size={17} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingResetPassword(u)}
                                    className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container text-primary dark:text-primary-tint transition-colors inline-flex items-center justify-center"
                                    title={`Reset Password for ${u.operatorId}`}
                                    aria-label={`Reset Password for ${u.operatorId}`}
                                  >
                                    <Icon name="key" size={17} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDelete(u)}
                                    className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container text-[#DC2626] hover:text-[#B91C1C] transition-colors inline-flex items-center justify-center"
                                    title={`Delete ${u.operatorId}`}
                                    aria-label={`Delete ${u.operatorId}`}
                                  >
                                    <Icon name="delete" size={17} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Card List */}
                <div className="md:hidden space-y-2.5">
                  {paginated.map((u) => (
                    <div key={u.id} className="uws-card rounded-none p-3.5 space-y-2 text-body-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-primary dark:text-primary-tint">
                          {u.operatorId}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-bold uppercase ${
                            u.active ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {u.active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                      <div className="font-medium text-ink-primary">{u.name}</div>
                      <div className="text-[12px] text-ink-secondary">{u.role}</div>
                      <div className="font-mono text-[11.5px] text-ink-secondary">
                        Last Login:{' '}
                        {u.lastLoginAt
                          ? `${formatDate(u.lastLoginAt)} ${formatTime(u.lastLoginAt)}`
                          : 'Never'}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-border-subtle gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-ink-secondary">Active</span>
                            <PillSwitch
                              checked={u.active}
                              onChange={(val) => setPendingToggle({ user: u, nextVal: val })}
                              label={`Toggle status for ${u.operatorId}`}
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-ink-secondary">Lock</span>
                            <PillSwitch
                              checked={Boolean(u.locked)}
                              onChange={(val) =>
                                setPendingLockToggle({ user: u, nextLocked: val })
                              }
                              label={`Toggle lock for ${u.operatorId}`}
                            />
                          </div>
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewUser(u)}
                            className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container text-primary dark:text-primary-tint transition-colors inline-flex items-center justify-center"
                            title={`View ${u.operatorId} Details`}
                            aria-label={`View ${u.operatorId} Details`}
                          >
                            <Icon name="open_in_new" size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingResetPassword(u)}
                            className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container text-primary dark:text-primary-tint transition-colors inline-flex items-center justify-center"
                            title={`Reset Password for ${u.operatorId}`}
                            aria-label={`Reset Password for ${u.operatorId}`}
                          >
                            <Icon name="key" size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(u)}
                            className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container text-[#DC2626] hover:text-[#B91C1C] transition-colors inline-flex items-center justify-center"
                            title={`Delete ${u.operatorId}`}
                            aria-label={`Delete ${u.operatorId}`}
                          >
                            <Icon name="delete" size={17} />
                          </button>
                        </div>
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
              </>
            ) : (
              /* Roles Tab — View-Only with Fingerprint Toggles */
              <div className="space-y-4">
                <div className="hidden md:block uws-card rounded-none overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="uws-table w-full min-w-[760px] table-fixed text-left border-collapse">
                      <thead className="bg-primary text-primary-foreground font-mono text-label-sm uppercase">
                        <tr>
                          <th className="w-[14%] px-4 py-3">Role ID</th>
                          <th className="w-[30%] px-4 py-3">Role Name</th>
                          <th className="w-[12%] px-4 py-3">Users</th>
                          <th className="w-[22%] px-4 py-3">Fingerprint Login</th>
                          <th className="w-[22%] px-4 py-3">Fingerprint Override</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle text-body-sm">
                        {USER_ROLES.map((r) => {
                          const roleUserCount = users.filter((u) => u.role === r.value).length;
                          const settings = roleSettings[r.code] || {};
                          return (
                            <tr key={r.code} className="hover:bg-surface-low transition-colors">
                              <td className="px-4 py-3 font-mono font-bold text-primary dark:text-primary-tint">
                                {r.code}
                              </td>
                              <td className="px-4 py-3 font-semibold text-ink-primary">
                                {r.label}
                              </td>
                              <td className="px-4 py-3 font-mono font-bold text-ink-primary">
                                {roleUserCount}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <PillSwitch
                                    checked={Boolean(settings.fingerprintLogin)}
                                    onChange={(val) =>
                                      setPendingRoleToggle({
                                        role: r,
                                        field: 'fingerprintLogin',
                                        label: 'Fingerprint Login',
                                        nextVal: val,
                                      })
                                    }
                                    label={`Toggle Fingerprint Login for ${r.label}`}
                                  />
                                  <span className="font-mono text-[11px] font-semibold text-ink-secondary">
                                    {settings.fingerprintLogin ? 'ON' : 'OFF'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <PillSwitch
                                    checked={Boolean(settings.fingerprintOverride)}
                                    onChange={(val) =>
                                      setPendingRoleToggle({
                                        role: r,
                                        field: 'fingerprintOverride',
                                        label: 'Fingerprint Override',
                                        nextVal: val,
                                      })
                                    }
                                    label={`Toggle Fingerprint Override for ${r.label}`}
                                  />
                                  <span className="font-mono text-[11px] font-semibold text-ink-secondary">
                                    {settings.fingerprintOverride ? 'ON' : 'OFF'}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Card List for Roles */}
                <div className="md:hidden space-y-2.5">
                  {USER_ROLES.map((r) => {
                    const roleUserCount = users.filter((u) => u.role === r.value).length;
                    const settings = roleSettings[r.code] || {};
                    return (
                      <div
                        key={r.code}
                        className="uws-card rounded-none p-3.5 space-y-2.5 text-body-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-primary dark:text-primary-tint">
                            {r.code}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-ink-secondary">
                            {roleUserCount} USERS
                          </span>
                        </div>
                        <div className="font-semibold text-ink-primary">{r.label}</div>
                        <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-ink-secondary">
                              Fingerprint Login
                            </span>
                            <PillSwitch
                              checked={Boolean(settings.fingerprintLogin)}
                              onChange={(val) =>
                                setPendingRoleToggle({
                                  role: r,
                                  field: 'fingerprintLogin',
                                  label: 'Fingerprint Login',
                                  nextVal: val,
                                })
                              }
                              label={`Toggle Fingerprint Login for ${r.label}`}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-ink-secondary">Override</span>
                            <PillSwitch
                              checked={Boolean(settings.fingerprintOverride)}
                              onChange={(val) =>
                                setPendingRoleToggle({
                                  role: r,
                                  field: 'fingerprintOverride',
                                  label: 'Fingerprint Override',
                                  nextVal: val,
                                })
                              }
                              label={`Toggle Fingerprint Override for ${r.label}`}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <CreateUserDrawer
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        roleOptions={CREATE_ROLE_OPTIONS}
        weighbridgeOptions={weighbridgeOptions}
        bayOptions={bayOptions}
        allMicroWeighbridges={allMicroWeighbridges}
        onCreate={handleCreateUser}
      />

      <UserDetailsDrawer
        user={viewUser}
        onClose={() => setViewUser(null)}
        weighbridgeOptions={weighbridgeOptions}
        bayOptions={bayOptions}
        allMicroWeighbridges={allMicroWeighbridges}
        plantConfig={plantConfig}
      />

      <ConfirmModal
        open={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggle}
        icon="manage_accounts"
        variant="primary"
        title={
          pendingToggle
            ? `${pendingToggle.nextVal ? 'Activate' : 'Deactivate'} ${pendingToggle.user.operatorId}?`
            : ''
        }
        description={
          pendingToggle
            ? `${pendingToggle.user.name} (${pendingToggle.user.role}) will be marked as ${pendingToggle.nextVal ? 'Active' : 'Inactive'}.`
            : ''
        }
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        icon="delete"
        variant="danger"
        confirmLabel="Delete User"
        title={pendingDelete ? `Delete ${pendingDelete.operatorId}?` : ''}
        description={
          pendingDelete
            ? `This will permanently remove ${pendingDelete.name} (${pendingDelete.role}).`
            : ''
        }
      />

      <ConfirmModal
        open={Boolean(pendingResetPassword)}
        onClose={() => setPendingResetPassword(null)}
        onConfirm={handleConfirmResetPassword}
        icon="key"
        variant="warning"
        confirmLabel="Confirm Reset"
        title={
          pendingResetPassword
            ? `Reset Password for ${pendingResetPassword.operatorId}?`
            : ''
        }
        description={
          pendingResetPassword
            ? `This will reset the login credentials for ${pendingResetPassword.name} (${pendingResetPassword.role}).`
            : ''
        }
      />

      <ConfirmModal
        open={Boolean(pendingLockToggle)}
        onClose={() => setPendingLockToggle(null)}
        onConfirm={handleConfirmLockToggle}
        icon={pendingLockToggle?.nextLocked ? 'lock' : 'lock_open'}
        variant="warning"
        title={
          pendingLockToggle
            ? `${pendingLockToggle.nextLocked ? 'Lock' : 'Unlock'} ${pendingLockToggle.user.operatorId}?`
            : ''
        }
        description={
          pendingLockToggle
            ? `${pendingLockToggle.user.name} will be ${
                pendingLockToggle.nextLocked
                  ? 'locked out from signing in until unlocked.'
                  : 'unlocked and allowed to sign in.'
              }`
            : ''
        }
      />

      <ConfirmModal
        open={Boolean(pendingRoleToggle)}
        onClose={() => setPendingRoleToggle(null)}
        onConfirm={handleConfirmRoleToggle}
        icon="fingerprint"
        variant="primary"
        title={
          pendingRoleToggle
            ? `${pendingRoleToggle.nextVal ? 'Enable' : 'Disable'} ${pendingRoleToggle.label}?`
            : ''
        }
        description={
          pendingRoleToggle
            ? `${pendingRoleToggle.label} for ${pendingRoleToggle.role.label} will be turned ${
                pendingRoleToggle.nextVal ? 'ON' : 'OFF'
              }.`
            : ''
        }
      />
    </div>
  );
}
