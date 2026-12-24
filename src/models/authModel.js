/**
 * Auth & Terminal Data Models — Synthite UWS
 */

export const PLANT_LOCATIONS = [
  { id: 'PLT-KAD-01', name: 'TastePark Plant', code: 'KAD-01', bayCount: 6 },
  { id: 'PLT-KOL-02', name: 'Kolenchery Extraction Unit', code: 'KOL-02', bayCount: 4 },
  { id: 'PLT-MAR-03', name: 'Maradu Spice Processing', code: 'MAR-03', bayCount: 3 },
  { id: 'PLT-HO-00', name: 'Corporate HQ — Kochi', code: 'HQ-00', bayCount: 0 },
];

export const SHIFT_CODES = [
  { id: 'SHIFT-A', label: 'Shift A (06:00 – 14:00)' },
  { id: 'SHIFT-B', label: 'Shift B (14:00 – 22:00)' },
  { id: 'SHIFT-C', label: 'Shift C (22:00 – 06:00)' },
];

export function createLoginCredentials(overrides = {}) {
  return {
    operatorId: '',
    password: '',
    plantId: PLANT_LOCATIONS[0].id,
    shiftId: SHIFT_CODES[0].id,
    rememberTerminal: true,
    ...overrides,
  };
}

export function createUserSession(payload = {}) {
  return {
    token: payload.token || '',
    operatorId: payload.operatorId || '',
    operatorName: payload.operatorName || 'Operator',
    role: payload.role || 'Weighment Terminal',
    plantId: payload.plantId || PLANT_LOCATIONS[0].id,
    plantName: payload.plantName || PLANT_LOCATIONS[0].name,
    shiftId: payload.shiftId || SHIFT_CODES[0].id,
    terminalId: payload.terminalId || 'WB-TERM-04',
    assignedBayId: payload.assignedBayId || '',
    authenticatedAt: payload.authenticatedAt || new Date().toISOString(),
  };
}

export function validateLoginCredentials(credentials) {
  const errors = {};

  if (!credentials.operatorId || !credentials.operatorId.trim()) {
    errors.operatorId = 'Operator ID or corporate email is required.';
  } else if (credentials.operatorId.trim().length < 3) {
    errors.operatorId = 'Enter at least 3 characters.';
  }

  if (!credentials.password || !credentials.password.trim()) {
    errors.password = 'Passcode is required.';
  } else if (credentials.password.length < 4) {
    errors.password = 'Passcode must be at least 4 characters.';
  }

  if (!credentials.plantId) {
    errors.plantId = 'Select an active plant scope.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
