import { createUserSession, PLANT_LOCATIONS } from '../models/authModel';

const SESSION_STORAGE_KEY = 'synthite_uws_session';

const DEMO_OPERATORS = [
  {
    operatorId: 'UWS-1042',
    email: 'operator@synthite.local',
    password: 'uws2026',
    operatorName: 'Arjun Menon',
    role: 'Vehicle Entry Operator',
  },
  {
    operatorId: 'ADMIN-01',
    email: 'admin@synthite.local',
    password: 'admin123',
    operatorName: 'Priya Nair',
    role: 'Plant Quality Supervisor',
  },
  {
    operatorId: 'BAY-201',
    email: 'allocator@synthite.local',
    password: 'bay2026',
    operatorName: 'Vikram Menon',
    role: 'Bay Allocator',
  },
  {
    operatorId: 'PRK-301',
    email: 'parking@synthite.local',
    password: 'park2026',
    operatorName: 'Suresh Nair',
    role: 'Parking Bay',
  },
  {
    operatorId: 'WBR-401',
    email: 'weighbridge@synthite.local',
    password: 'wb2026',
    operatorName: 'Rahul Varma',
    role: 'Weighment Terminal',
  },
  {
    operatorId: 'WBO-402',
    email: 'wboperator@synthite.local',
    password: 'wbo2026',
    operatorName: 'Anand Menon',
    role: 'Weighbridge Operator',
  },
  {
    operatorId: 'GATE-501',
    email: 'gate@synthite.local',
    password: 'gate2026',
    operatorName: 'Karthik Nair',
    role: 'Gate Entry Operator',
  },
  {
    operatorId: 'EXIT-601',
    email: 'exit@synthite.local',
    password: 'exit2026',
    operatorName: 'Manoj Pillai',
    role: 'Gate Exit Operator',
  },
  {
    operatorId: 'BQR-701',
    email: 'bayqr@synthite.local',
    password: 'bqr2026',
    operatorName: 'Deepak Nair',
    role: 'Bay QR Scanner',
  },
  {
    operatorId: 'BOP-801',
    email: 'bayop@synthite.local',
    password: 'bop2026',
    operatorName: 'Arjun Menon',
    role: 'Microweighment Operator',
  },
  {
    operatorId: 'BAY-802',
    email: 'bay@synthite.local',
    password: 'bay2026',
    operatorName: 'Vikram Nair',
    role: 'Bay Operator',
    assignedBayId: 'BAY-01',
  },
  {
    operatorId: 'ADM-901',
    email: 'admin@synthite.local',
    password: 'admin2026',
    operatorName: 'System Admin',
    role: 'Admin',
  },
];

export const authService = {
  /**
   * Authenticates an operator locally (supports passwordless login).
   */
  async login(credentials = {}) {
    await new Promise((resolve) => setTimeout(resolve, 250));

    const rawId = (credentials.operatorId || '').trim();
    const identifier = rawId.toLowerCase();
    const matched = DEMO_OPERATORS.find(
      (op) => op.operatorId.toLowerCase() === identifier || op.email.toLowerCase() === identifier
    );

    if (credentials.password && matched && matched.password !== credentials.password) {
      const error = new Error('Incorrect password for this Operator ID.');
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const plant = PLANT_LOCATIONS.find((p) => p.id === credentials.plantId) || PLANT_LOCATIONS[0];

    const isBayRole = credentials.role === 'Bay Allocator';
    const isParkingRole = credentials.role === 'Parking Bay';
    const isWeighbridgeRole = credentials.role === 'Weighment Terminal';
    const isWeighbridgeOperatorRole = credentials.role === 'Weighbridge Operator';
    const isMainGateRole =
      credentials.role === 'Gate Entry Operator' || credentials.role === 'Main Entry Gate Operator';
    const isExitGateRole = credentials.role === 'Gate Exit Operator' || credentials.role === 'Main Exit Gate Operator';
    const isBayQrRole = credentials.role === 'Bay QR Scanner';
    const isBayOpRole = credentials.role === 'Microweighment Operator' || credentials.role === 'Bay Operator';
    const isAdminRole = credentials.role === 'Admin';
    const defaultId = isParkingRole
      ? 'PRK-301'
      : isBayRole
        ? 'BAY-201'
        : isWeighbridgeRole
          ? 'WBR-401'
          : isWeighbridgeOperatorRole
            ? 'WBO-402'
            : isMainGateRole
              ? 'GATE-501'
              : isExitGateRole
                ? 'EXIT-601'
                : isBayQrRole
                  ? 'BQR-701'
                  : isBayOpRole
                    ? 'BOP-801'
                    : isAdminRole
                      ? 'ADM-901'
                      : 'UWS-1042';
    const defaultName = 'Sayanik';
    const termSuffix = isParkingRole
      ? 'PRK01'
      : isBayRole
        ? 'BAY01'
        : isWeighbridgeRole
          ? 'WB04'
          : isWeighbridgeOperatorRole
            ? 'WBO01'
            : isMainGateRole
              ? 'GATE01'
            : isExitGateRole
              ? 'EXIT01'
              : isBayQrRole
                ? 'BAYQR01'
                : isBayOpRole
                  ? 'BAYOP01'
                  : isAdminRole
                    ? 'ADMIN01'
                    : 'WB01';

    const session = createUserSession({
      token: `uws-local-${Date.now().toString(36)}`,
      operatorId: matched ? matched.operatorId : rawId ? rawId.toUpperCase() : defaultId,
      operatorName: matched ? matched.operatorName : rawId || defaultName,
      role: matched ? matched.role : credentials.role || 'Vehicle Entry Operator',
      plantId: plant.id,
      plantName: plant.name,
      shiftId: credentials.shiftId || 'SHIFT-A',
      terminalId: `${plant.code}-${termSuffix}`,
      assignedBayId: credentials.role === 'Bay Operator' ? matched?.assignedBayId || 'BAY-01' : '',
    });

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  },

  /**
   * Offline-ready Google Sign-In flow for Vehicle Entry Operator.
   */
  async loginWithGoogle(role = 'Vehicle Entry Operator') {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const isBayRole = role === 'Bay Allocator';
    const isParkingRole = role === 'Parking Bay';
    const isWeighbridgeRole = role === 'Weighment Terminal';
    const isWeighbridgeOperatorRole = role === 'Weighbridge Operator';
    const isMainGateRole =
      role === 'Gate Entry Operator' || role === 'Main Entry Gate Operator';
    const isExitGateRole = role === 'Gate Exit Operator' || role === 'Main Exit Gate Operator';
    const isBayQrRole = role === 'Bay QR Scanner';
    const isBayOpRole = role === 'Microweighment Operator' || role === 'Bay Operator';
    const isAdminRole = role === 'Admin';
    const plant = PLANT_LOCATIONS[0];
    const session = createUserSession({
      token: `uws-google-${Date.now().toString(36)}`,
      operatorId: isParkingRole
        ? 'G-PRK-301'
        : isBayRole
          ? 'G-BAY-201'
          : isWeighbridgeRole
            ? 'G-WBR-401'
            : isWeighbridgeOperatorRole
              ? 'G-WBO-402'
              : isMainGateRole
                ? 'G-GATE-501'
                : isExitGateRole
                  ? 'G-EXIT-601'
                  : isBayQrRole
                    ? 'G-BQR-701'
                    : isBayOpRole
                      ? 'G-BOP-801'
                      : isAdminRole
                        ? 'G-ADM-901'
                        : 'G-OP-1042',
      operatorName: 'Sayanik',
      role,
      plantId: plant.id,
      plantName: plant.name,
      shiftId: 'SHIFT-A',
      terminalId: `${plant.code}-${
        isParkingRole
          ? 'PRK01'
          : isBayRole
            ? 'BAY01'
            : isWeighbridgeRole
              ? 'WB04'
              : isWeighbridgeOperatorRole
                ? 'WBO01'
                : isBayQrRole
                ? 'BAYQR01'
                : isBayOpRole
                  ? 'BAYOP01'
                  : isAdminRole
                    ? 'ADMIN01'
                    : 'WB01'
      }`,
      assignedBayId: role === 'Bay Operator' ? 'BAY-01' : '',
    });

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  },

  logout() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  },

  getStoredSession() {
    const raw =
      localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  getTerminalDiagnostics() {
    return {
      mode: 'OFFLINE-READY LOCAL NODE',
      buildVersion: 'UWS-2.4.0',
      scaleBridgeStatus: 'CONNECTED (RS-232 / 9600bps)',
      localQueueCount: 0,
      lastSyncAt: 'Local Cache Active',
    };
  },
};
