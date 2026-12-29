const AUDIT_ENDPOINTS = [
  {
    module: 'Vehicle Entry',
    role: 'Vehicle Entry Operator',
    operatorId: 'UWS-1042',
    operatorName: 'Arjun Menon',
    method: 'POST',
    endpoint: '/api/v1/vehicles/register',
    status: 201,
    latencyMs: 142,
    message: 'Vehicle registered successfully',
    errorMessage: '',
    description: 'Vehicle KL07CX4821 registered at Entry Desk with 1 invoice',
    queryParams: { plantId: 'KAD-01', gate: 'ENTRY-01' },
    requestPayload: {
      vehicleNumber: 'KL07CX4821',
      vehicleType: '20 ft Container',
      entryReason: 'unloading',
      transactionType: 'normal',
      driverPhone: '9847011223',
      invoices: [{ invoiceNumber: 'INV-2026-5401', materialName: 'Raw Black Pepper', quantity: 7500, unit: 'KG' }],
    },
    responseBody: {
      success: true,
      visitId: 'SYN-2026-7014',
      entryId: 'ENT-7014-01',
      status: 'AWAITING ALLOTMENT',
    },
  },
  {
    module: 'Bay Allocation',
    role: 'Bay Allocator',
    operatorId: 'BAY-201',
    operatorName: 'Vikram Menon',
    method: 'PUT',
    endpoint: '/api/v1/bays/allocate',
    status: 200,
    latencyMs: 98,
    message: 'Bay slot allotted successfully',
    errorMessage: '',
    description: 'Allotted BAY-001 to visit SYN-2026-7014',
    queryParams: { plantId: 'KAD-01', reallocate: 'false' },
    requestPayload: {
      visitId: 'SYN-2026-7014',
      bayId: 'BAY-001',
      slotDate: '2026-12-29',
      slotTime: '10:30',
      specialMicroWeighment: true,
    },
    responseBody: {
      success: true,
      allottedId: 'ALT-7014-01',
      bayId: 'BAY-001',
      status: 'ALLOTTED',
    },
  },
  {
    module: 'Gate Entry',
    role: 'Gate Entry Operator',
    operatorId: 'GATE-501',
    operatorName: 'Karthik Nair',
    method: 'POST',
    endpoint: '/api/v1/gate-entry/verify',
    status: 200,
    latencyMs: 186,
    message: 'Gate entry verified',
    errorMessage: '',
    description: 'ANPR plate KL07CX4821 verified at Gate Entry',
    queryParams: { cameraId: 'CAM-ANPR-01', gate: 'GATE-01' },
    requestPayload: {
      plateNumber: 'KL07CX4821',
      ocrPlateNumber: 'KL07CX4821',
      manuallyEdited: false,
      entryType: 'Entry',
    },
    responseBody: {
      allowed: true,
      gateStatus: 'ENTERED',
      visitId: 'SYN-2026-7014',
    },
  },
  {
    module: 'Weighbridge',
    role: 'Weighment Terminal',
    operatorId: 'WBR-401',
    operatorName: 'Rahul Varma',
    method: 'POST',
    endpoint: '/api/v1/weighbridge/capture',
    status: 201,
    latencyMs: 215,
    message: 'Weighbridge capture saved',
    errorMessage: '',
    description: 'Initial weight 21,450 KG captured and QR generated',
    queryParams: { terminalId: 'KAD-01-WB04', stage: 'INITIAL' },
    requestPayload: {
      visitId: 'SYN-2026-7014',
      vehicleNumber: 'KL07CX4821',
      weightKg: 21450,
      microSensorOk: true,
      foreignObjectOk: true,
      cabinCrewCount: 1,
    },
    responseBody: {
      weighmentId: 'WB-REC-1100',
      result: 'SUCCESS',
      qrId: 'UWS-QR-1100-WB04',
    },
  },
  {
    module: 'Bay Operations',
    role: 'Bay Operator',
    operatorId: 'BAY-802',
    operatorName: 'Vikram Nair',
    method: 'POST',
    endpoint: '/api/v1/bay-ops/bay-in',
    status: 200,
    latencyMs: 112,
    message: 'Bay In recorded',
    errorMessage: '',
    description: 'Vehicle KL07CX4821 checked into BAY-001 via QR scan',
    queryParams: { bayId: 'BAY-001', method: 'QR' },
    requestPayload: {
      qrId: 'UWS-QR-1100-WB04',
      vehicleNumber: 'KL07CX4821',
      operationType: 'unloading',
    },
    responseBody: {
      bayEntryId: 'BAY-ENT-3041',
      bayStatus: 'BAY IN',
      specialMicroWeighment: true,
    },
  },
  {
    module: 'Micro-Weighment',
    role: 'Microweighment Operator',
    operatorId: 'BOP-801',
    operatorName: 'Roshan Kurian',
    method: 'POST',
    endpoint: '/api/v1/micro-weighment/record',
    status: 422,
    latencyMs: 310,
    message: 'Micro-weighment anomaly flagged',
    errorMessage: 'ANOMALY_DETECTED: Weighment altered during capture',
    description: 'Run 1 stopped at Weight 1 due to material disturbance',
    queryParams: { bayId: 'BAY-001', station: 'MWB-01' },
    requestPayload: {
      visitId: 'SYN-2026-7014',
      weightIndex: 1,
      grossWeightKg: 449.5,
      tareWeightKg: 24.0,
    },
    responseBody: {
      success: false,
      error: 'ANOMALY_DETECTED',
      message: 'Weighment altered — material added or removed during capture',
    },
  },
  {
    module: 'Gate Exit',
    role: 'Main Exit Gate Operator',
    operatorId: 'EXIT-601',
    operatorName: 'Manoj Pillai',
    method: 'POST',
    endpoint: '/api/v1/gate-exit/clear',
    status: 200,
    latencyMs: 164,
    message: 'Gate exit cleared',
    errorMessage: '',
    description: 'Weighment slip WB-REC-1100 verified; vehicle exited',
    queryParams: { gate: 'EXIT-01', slipVerified: 'true' },
    requestPayload: {
      visitId: 'SYN-2026-7014',
      plateNumber: 'KL07CX4821',
      weighmentSlipNo: 'WB-REC-1100',
      reentryRequested: false,
    },
    responseBody: {
      cleared: true,
      exitId: 'EXIT-9021',
      status: 'EXITED',
    },
  },
  {
    module: 'Admin',
    role: 'Admin',
    operatorId: 'ADM-901',
    operatorName: 'System Admin',
    method: 'PATCH',
    endpoint: '/api/v1/admin/bays/BAY-001/relaxation',
    status: 200,
    latencyMs: 74,
    message: 'Relaxation time updated',
    errorMessage: '',
    description: 'Updated BAY-001 relaxation window (Before: 20 min, After: 30 min)',
    queryParams: { plantId: 'KAD-01' },
    requestPayload: {
      relaxationBeforeMin: 20,
      relaxationAfterMin: 30,
    },
    responseBody: {
      updated: true,
      bayId: 'BAY-001',
      relaxationBeforeMin: 20,
      relaxationAfterMin: 30,
    },
  },
  {
    module: 'Weighbridge',
    role: 'Weighment Terminal',
    operatorId: 'WBR-401',
    operatorName: 'Rahul Varma',
    method: 'GET',
    endpoint: '/api/v1/weighbridge/records',
    status: 500,
    latencyMs: 890,
    message: 'Weighbridge node timeout',
    errorMessage: 'SCALE_BRIDGE_TIMEOUT: RS-232 weighbridge node did not respond within 800ms',
    description: 'Failed to fetch live weighbridge records from KAD-01-WB04',
    queryParams: { page: '1', limit: '20', terminalId: 'KAD-01-WB04' },
    requestPayload: null,
    responseBody: {
      success: false,
      error: 'SCALE_BRIDGE_TIMEOUT',
      message: 'RS-232 weighbridge node did not respond within 800ms',
    },
  },
];

function buildAuditLogs() {
  const list = [];
  const base = new Date('2026-12-29T15:10:00');
  const devices = ['desktop', 'desktop', 'tablet'];
  const browsers = ['Chrome', 'Edge', 'Chrome'];
  const osList = ['Windows', 'Windows', 'Android'];
  for (let i = 0; i < 45; i += 1) {
    const tpl = AUDIT_ENDPOINTS[i % AUDIT_ENDPOINTS.length];
    const dt = new Date(base.getTime() - i * 19 * 60000);
    const device = devices[i % devices.length];
    const browser = browsers[i % browsers.length];
    const os = osList[i % osList.length];
    list.push({
      id: `AUD-${2045 - i}`,
      timestamp: dt.toISOString(),
      module: tpl.module,
      role: tpl.role,
      operatorId: tpl.operatorId,
      operatorName: tpl.operatorName,
      method: tpl.method,
      endpoint: tpl.endpoint,
      status: tpl.status,
      latencyMs: tpl.latencyMs + ((i * 13) % 45),
      message: tpl.message,
      errorMessage: tpl.errorMessage || '',
      description: tpl.description,
      ipAddress: `14.195.80.${200 + (i % 45)}:${61000 + i * 17}`,
      device,
      browser,
      os,
      userAgent:
        os === 'Android'
          ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
          : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      queryParams: tpl.queryParams,
      requestPayload: tpl.requestPayload,
      responseBody: tpl.responseBody,
    });
  }
  return list;
}

const HISTORY_EVENTS = [
  {
    module: 'Auth',
    actionType: 'LOGIN_SUCCESS',
    action: 'Operator Signed In',
    actorId: 'ADM-901',
    actorName: 'System Admin',
    role: 'Admin',
    target: 'KAD-01-ADMIN01',
    summary: 'Admin signed in via Operator ID & Password from Windows Chrome.',
    details: {
      operatorId: 'ADM-901',
      role: 'Admin',
      loginMethod: 'Password',
      ipAddress: '14.195.80.242:61555',
      device: 'desktop',
      browser: 'Chrome',
      os: 'Windows',
      status: 'SUCCESS',
    },
  },
  {
    module: 'Auth',
    actionType: 'LOGIN_SUCCESS',
    action: 'Operator Signed In',
    actorId: 'WBR-401',
    actorName: 'Rahul Varma',
    role: 'Weighment Terminal',
    target: 'KAD-01-WB04',
    summary: 'Weighment Terminal signed in at WB-04 kiosk.',
    details: {
      operatorId: 'WBR-401',
      role: 'Weighment Terminal',
      loginMethod: 'Password',
      ipAddress: '10.24.1.44:54120',
      device: 'desktop',
      browser: 'Chrome',
      os: 'Windows',
      status: 'SUCCESS',
    },
  },
  {
    module: 'Auth',
    actionType: 'LOGIN_FAILED',
    action: 'Failed Login Attempt',
    actorId: 'GATE-501',
    actorName: 'Karthik Nair',
    role: 'Gate Entry Operator',
    target: 'KAD-01-GATE01',
    summary: 'Incorrect password entered at Gate Entry terminal.',
    details: {
      operatorId: 'GATE-501',
      role: 'Gate Entry Operator',
      loginMethod: 'Password',
      ipAddress: '10.24.1.21:58312',
      device: 'tablet',
      browser: 'Chrome',
      os: 'Android',
      status: 'FAILED',
      reason: 'INVALID_CREDENTIALS',
    },
  },
  {
    module: 'Auth',
    actionType: 'LOGOUT',
    action: 'Operator Signed Out',
    actorId: 'BAY-201',
    actorName: 'Vikram Menon',
    role: 'Bay Allocator',
    target: 'KAD-01-BAY01',
    summary: 'Bay Allocator ended shift session.',
    details: {
      operatorId: 'BAY-201',
      role: 'Bay Allocator',
      ipAddress: '10.24.1.18:60214',
      device: 'desktop',
      browser: 'Edge',
      os: 'Windows',
      status: 'LOGGED_OUT',
    },
  },
  {
    module: 'Admin',
    actionType: 'CONFIG_UPDATE',
    action: 'Updated Bay Relaxation Time',
    actorId: 'ADM-901',
    actorName: 'System Admin',
    role: 'Admin',
    target: 'BAY-001',
    summary: 'Changed relaxation window to Before: 20 min, After: 30 min.',
    details: { bayId: 'BAY-001', previousBeforeMin: 30, nextBeforeMin: 20, previousAfterMin: 30, nextAfterMin: 30 },
  },
  {
    module: 'Bay Allocation',
    actionType: 'REALLOTMENT',
    action: 'Re-allotted Overdue Slot',
    actorId: 'BAY-201',
    actorName: 'Vikram Menon',
    role: 'Bay Allocator',
    target: 'ALT-1008-01',
    summary: 'Vehicle KL07AK1010 missed slot window; re-allotted to BAY-003.',
    details: { visitId: 'SYN-2026-1008', previousBay: 'BAY-001', newBay: 'BAY-003', slotTime: '14:30' },
  },
  {
    module: 'Gate Entry',
    actionType: 'MANUAL_OVERRIDE',
    action: 'Approved Gate Entry Override',
    actorId: 'GATE-501',
    actorName: 'Karthik Nair',
    role: 'Gate Entry Operator',
    target: 'GATE-1052',
    summary: 'Manual plate verification approved for KL40R2290.',
    details: { ocrPlate: 'KL40R2299', verifiedPlate: 'KL40R2290', reason: 'Mud obscuring last digit' },
  },
  {
    module: 'Weighbridge',
    actionType: 'MANUAL_OVERRIDE',
    action: 'Overrode Cabin Crew Alert',
    actorId: 'WBR-401',
    actorName: 'Rahul Varma',
    role: 'Weighment Terminal',
    target: 'WB-REC-1100',
    summary: 'Security escort seated in cabin; verified and continued weighment.',
    details: { weighmentId: 'WB-REC-1100', detectedCount: 2, reason: 'Escort security officer seated in cabin' },
  },
  {
    module: 'Admin',
    actionType: 'USER_MANAGEMENT',
    action: 'Created Operator Account',
    actorId: 'ADM-901',
    actorName: 'System Admin',
    role: 'Admin',
    target: 'WBO-402',
    summary: 'Created Weighbridge Operator account for Anand Menon.',
    details: { operatorId: 'WBO-402', role: 'Weighbridge Operator', active: true },
  },
  {
    module: 'Micro-Weighment',
    actionType: 'ANOMALY_DISCARD',
    action: 'Discarded Anomaly Weighment Run',
    actorId: 'BOP-801',
    actorName: 'Roshan Kurian',
    role: 'Microweighment Operator',
    target: 'SYN-2026-7014',
    summary: 'Run 1 stopped at Weight 1 due to platform interference; restarted.',
    details: { bayId: 'BAY-001', run: 1, stoppedAtWeight: 1, grossKg: 449.5 },
  },
  {
    module: 'Vehicle Entry',
    actionType: 'REGISTRATION',
    action: 'Registered Re-entry Trip',
    actorId: 'UWS-1042',
    actorName: 'Arjun Menon',
    role: 'Vehicle Entry Operator',
    target: 'ENT-7014-02',
    summary: 'Registered Trip 2 re-entry for KL07CX4821 with 1 invoice.',
    details: { visitId: 'SYN-2026-7014', entryType: 'Re-entry', invoiceNumber: 'INV-2026-5408' },
  },
];

function buildActivityHistory() {
  const list = [];
  const base = new Date('2026-12-29T15:15:00');
  for (let i = 0; i < 40; i += 1) {
    const tpl = HISTORY_EVENTS[i % HISTORY_EVENTS.length];
    const dt = new Date(base.getTime() - i * 27 * 60000);
    list.push({
      id: `HIS-${3040 - i}`,
      timestamp: dt.toISOString(),
      ...tpl,
    });
  }
  return list;
}

const LOGIN_SEED_USERS = [
  { operatorId: 'ADM-901', operatorName: 'System Admin', role: 'Admin', terminalId: 'KAD-01-ADMIN01', loginMethod: 'Password' },
  { operatorId: 'UWS-1042', operatorName: 'Arjun Menon', role: 'Vehicle Entry Operator', terminalId: 'KAD-01-WB01', loginMethod: 'Password' },
  { operatorId: 'BAY-201', operatorName: 'Vikram Menon', role: 'Bay Allocator', terminalId: 'KAD-01-BAY01', loginMethod: 'Password' },
  { operatorId: 'GATE-501', operatorName: 'Karthik Nair', role: 'Gate Entry Operator', terminalId: 'KAD-01-GATE01', loginMethod: 'Password' },
  { operatorId: 'WBR-401', operatorName: 'Rahul Varma', role: 'Weighment Terminal', terminalId: 'KAD-01-WB04', loginMethod: 'Password' },
  { operatorId: 'WBO-402', operatorName: 'Anand Menon', role: 'Weighbridge Operator', terminalId: 'KAD-01-WBO01', loginMethod: 'Password' },
  { operatorId: 'BAY-802', operatorName: 'Vikram Nair', role: 'Bay Operator', terminalId: 'KAD-01-BAYOP01', loginMethod: 'Password' },
  { operatorId: 'BOP-801', operatorName: 'Roshan Kurian', role: 'Microweighment Operator', terminalId: 'KAD-01-BAYOP01', loginMethod: 'Password' },
  { operatorId: 'EXIT-601', operatorName: 'Manoj Pillai', role: 'Main Exit Gate Operator', terminalId: 'KAD-01-EXIT01', loginMethod: 'Password' },
  { operatorId: 'BQR-701', operatorName: 'Deepak Nair', role: 'Bay QR Scanner', terminalId: 'KAD-01-BAYQR01', loginMethod: 'Password' },
];

function buildLoginHistory() {
  const list = [];
  const base = new Date('2026-12-29T15:25:00');
  const statuses = ['SUCCESS', 'SUCCESS', 'SUCCESS', 'LOGGED_OUT', 'FAILED', 'SUCCESS'];
  const devices = ['desktop', 'desktop', 'tablet'];
  const browsers = ['Chrome', 'Edge', 'Chrome'];
  const osList = ['Windows', 'Windows', 'Android'];
  for (let i = 0; i < 45; i += 1) {
    const u = LOGIN_SEED_USERS[i % LOGIN_SEED_USERS.length];
    const dt = new Date(base.getTime() - i * 23 * 60000);
    const status = statuses[i % statuses.length];
    const device = devices[i % devices.length];
    const browser = browsers[i % browsers.length];
    const os = osList[i % osList.length];
    list.push({
      id: `LGN-${3045 - i}`,
      timestamp: dt.toISOString(),
      operatorId: u.operatorId,
      operatorName: u.operatorName,
      role: u.role,
      terminalId: u.terminalId,
      loginMethod: u.loginMethod,
      status,
      failureReason: status === 'FAILED' ? 'Incorrect password for Operator ID' : '',
      ipAddress: `14.195.80.${200 + (i % 45)}:${61000 + i * 19}`,
      device,
      browser,
      os,
      userAgent:
        os === 'Android'
          ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
          : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
  }
  return list;
}

const AUDIT_LOGS = buildAuditLogs();
const ACTIVITY_HISTORY = buildActivityHistory();
const LOGIN_HISTORY = buildLoginHistory();

export const auditLogsService = {
  getAuditLogs() {
    return AUDIT_LOGS;
  },
  getActivityHistory() {
    return ACTIVITY_HISTORY;
  },
  getLoginHistory() {
    return LOGIN_HISTORY;
  },
};
