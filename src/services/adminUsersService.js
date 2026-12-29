const ADMIN_USERS_STORAGE_KEY = 'synthite_uws_admin_users_v6';
const ADMIN_ROLE_SETTINGS_KEY = 'synthite_uws_admin_role_settings_v6';

export const USER_ROLES = [
  {
    code: 'ROL-01',
    value: 'Vehicle Entry Operator',
    label: 'Vehicle Entry Operator',
    assignmentType: 'none',
    scope: 'Gate Vehicle Registration & ANPR Entry',
  },
  {
    code: 'ROL-02',
    value: 'Bay Allocator',
    label: 'Bay Allocator',
    assignmentType: 'none',
    scope: 'Bay Assignment & Queue Management',
  },
  {
    code: 'ROL-03',
    value: 'Parking Bay',
    label: 'Parking Bay',
    assignmentType: 'none',
    scope: 'Parking Bay TV Display',
  },
  {
    code: 'ROL-04',
    value: 'Weighment Terminal',
    label: 'Weighment Terminal',
    assignmentType: 'weighbridge',
    scope: 'Gross / Tare / Final Weighment',
  },
  {
    code: 'ROL-05',
    value: 'Gate Entry Operator',
    label: 'Gate Entry Operator',
    assignmentType: 'none',
    scope: 'Gate Entry Verification',
  },
  {
    code: 'ROL-06',
    value: 'Gate Exit Operator',
    label: 'Gate Exit Operator',
    assignmentType: 'none',
    scope: 'Gate Exit Clearance',
  },
  {
    code: 'ROL-07',
    value: 'Bay QR Scanner',
    label: 'Bay QR Scanner',
    assignmentType: 'bay',
    scope: 'Bay QR Verification Terminal',
  },
  {
    code: 'ROL-08',
    value: 'Microweighment Operator',
    label: 'Microweighment Operator',
    assignmentType: 'bay',
    scope: 'Bay Loading / Unloading & Special Micro-Weighment',
  },
  {
    code: 'ROL-09',
    value: 'Bay Operator',
    label: 'Bay Operator',
    assignmentType: 'bay',
    scope: 'Bay-Wise Vehicle Bay In & Bay Entry Records',
  },
  {
    code: 'ROL-10',
    value: 'Admin',
    label: 'Admin',
    assignmentType: 'none',
    scope: 'Plant Configuration, Master Data & Users',
  },
  {
    code: 'ROL-11',
    value: 'Weighbridge Operator',
    label: 'Weighbridge Operator',
    assignmentType: 'none',
    scope: 'Weighment Records & Vehicle Listing',
  },
];

export function getRoleAssignmentType(role) {
  return USER_ROLES.find((r) => r.value === role)?.assignmentType || 'none';
}

const SEED_USERS = [
  {
    id: 'USR-001',
    operatorId: 'UWS-1042',
    name: 'Arjun Menon',
    role: 'Vehicle Entry Operator',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-002',
    operatorId: 'BAY-201',
    name: 'Vikram Menon',
    role: 'Bay Allocator',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-003',
    operatorId: 'PRK-301',
    name: 'Suresh Nair',
    role: 'Parking Bay',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-004',
    operatorId: 'WBR-401',
    name: 'Rahul Varma',
    role: 'Weighment Terminal',
    assignedWeighbridgeId: 'WB-01',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-005',
    operatorId: 'GATE-501',
    name: 'Karthik Nair',
    role: 'Gate Entry Operator',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-006',
    operatorId: 'EXIT-601',
    name: 'Manoj Pillai',
    role: 'Gate Exit Operator',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-007',
    operatorId: 'BQR-701',
    name: 'Deepak Nair',
    role: 'Bay QR Scanner',
    assignedWeighbridgeId: '',
    assignedBayId: 'BAY-001',
    active: true,
  },
  {
    id: 'USR-008',
    operatorId: 'BOP-801',
    name: 'Roshan Kurian',
    role: 'Microweighment Operator',
    assignedWeighbridgeId: '',
    assignedBayId: 'BAY-002',
    assignedMicroWeighbridgeId: 'MWB-02',
    active: true,
  },
  {
    id: 'USR-009',
    operatorId: 'BAY-802',
    name: 'Vikram Nair',
    role: 'Bay Operator',
    assignedWeighbridgeId: '',
    assignedBayId: 'BAY-01',
    assignedMicroWeighbridgeId: '',
    active: true,
  },
  {
    id: 'USR-010',
    operatorId: 'ADM-901',
    name: 'System Admin',
    role: 'Admin',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
  {
    id: 'USR-011',
    operatorId: 'WBO-402',
    name: 'Anand Menon',
    role: 'Weighbridge Operator',
    assignedWeighbridgeId: '',
    assignedBayId: '',
    active: true,
  },
];

const SEED_LAST_LOGINS = {
  'USR-001': '2026-12-29T09:15:00',
  'USR-002': '2026-12-29T08:42:00',
  'USR-003': '2026-12-29T07:50:00',
  'USR-004': '2026-12-29T10:05:00',
  'USR-005': '2026-12-29T08:18:00',
  'USR-006': '2026-12-28T19:40:00',
  'USR-007': '2026-12-29T09:33:00',
  'USR-008': '2026-12-29T09:55:00',
  'USR-009': '2026-12-28T17:20:00',
  'USR-010': '2026-12-29T11:10:00',
  'USR-011': '2026-12-29T10:28:00',
};

function withLastLogin(users) {
  return users.map((u) => ({
    ...u,
    lastLoginAt: u.lastLoginAt !== undefined ? u.lastLoginAt : SEED_LAST_LOGINS[u.id] || null,
  }));
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(ADMIN_USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return withLastLogin(parsed);
    }
  } catch {
    // ignore parse errors
  }
  const seeded = withLastLogin(SEED_USERS);
  localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveUsers(users) {
  localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(users));
  return users;
}

export const adminUsersService = {
  getAll() {
    return loadUsers();
  },

  createUser({
    operatorId,
    name,
    role,
    assignedWeighbridgeId = '',
    assignedBayId = '',
    assignedMicroWeighbridgeId = '',
  }) {
    if (role === 'Admin') {
      throw new Error('Admin users cannot be created.');
    }
    const users = loadUsers();
    const cleanId = operatorId.trim().toUpperCase();
    if (users.some((u) => u.operatorId.toUpperCase() === cleanId)) {
      throw new Error(`Operator ID "${cleanId}" already exists.`);
    }
    const assignmentType = getRoleAssignmentType(role);
    const next = {
      id: `USR-${String(Date.now()).slice(-6)}`,
      operatorId: cleanId,
      name: name.trim(),
      role,
      assignedWeighbridgeId: assignmentType === 'weighbridge' ? assignedWeighbridgeId : '',
      assignedBayId: assignmentType === 'bay' ? assignedBayId : '',
      assignedMicroWeighbridgeId: role === 'Microweighment Operator' ? assignedMicroWeighbridgeId : '',
      active: true,
      locked: false,
      lastLoginAt: null,
    };
    return saveUsers([next, ...users]);
  },

  toggleUserActive(id, active) {
    const users = loadUsers();
    const updated = users.map((u) => (u.id === id ? { ...u, active } : u));
    return saveUsers(updated);
  },

  toggleUserLocked(id, locked) {
    const users = loadUsers();
    const updated = users.map((u) => (u.id === id ? { ...u, locked } : u));
    return saveUsers(updated);
  },

  deleteUser(id) {
    const users = loadUsers();
    const updated = users.filter((u) => u.id !== id);
    return saveUsers(updated);
  },

  getRoleSettings() {
    try {
      const raw = localStorage.getItem(ADMIN_ROLE_SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore parse errors
    }
    const defaults = {};
    USER_ROLES.forEach((r) => {
      defaults[r.code] = {
        fingerprintLogin: r.value !== 'Parking Bay',
        fingerprintOverride: r.value === 'Admin' || r.value === 'Bay Allocator',
      };
    });
    localStorage.setItem(ADMIN_ROLE_SETTINGS_KEY, JSON.stringify(defaults));
    return defaults;
  },

  toggleRoleSetting(roleCode, field, value) {
    const current = this.getRoleSettings();
    const next = {
      ...current,
      [roleCode]: {
        fingerprintLogin: current[roleCode]?.fingerprintLogin ?? false,
        fingerprintOverride: current[roleCode]?.fingerprintOverride ?? false,
        [field]: value,
      },
    };
    localStorage.setItem(ADMIN_ROLE_SETTINGS_KEY, JSON.stringify(next));
    return next;
  },
};
