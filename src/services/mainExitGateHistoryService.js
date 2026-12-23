const EXIT_ENTRIES_STORAGE_KEY = 'synthite_uws_main_exit_entries_v2';
const SEEDED_FLAG_KEY = 'synthite_uws_main_exit_seeded_v2';

const VEHICLE_TYPES = [
  '20 ft Container',
  '14-Wheeler Truck',
  '10-Wheeler Tipper',
  '40 ft Trailer',
  'Pickup Van',
  'Tanker',
];

const DRIVERS = [
  { name: 'Biju Mathew', phone: '+91 98470 11234', license: 'KL-17-20180034211', local: true },
  { name: 'Rajesh Kumar', phone: '+91 98470 11223', license: 'KL-07-20190048123', local: true },
  { name: 'Anil Thomas', phone: '+91 98952 44109', license: 'KL-40-20170022901', local: true },
  { name: 'Murugan S', phone: '+91 97890 33120', license: 'TN-38-20200077412', local: false },
  { name: 'Suresh Babu', phone: '+91 98460 77812', license: 'KL-07-20160010289', local: true },
  { name: 'Prakash Rao', phone: '+91 99001 66543', license: 'KA-01-20180055120', local: false },
  { name: 'Jayan K', phone: '+91 94462 51230', license: 'KL-08-20150033402', local: true },
  { name: 'Shaji P', phone: '+91 98473 90124', license: 'KL-17-20210088201', local: true },
  { name: 'Niyas M', phone: '+91 97450 22311', license: 'KL-11-20200044198', local: true },
  { name: 'Karthikeyan R', phone: '+91 96001 44589', license: 'TN-45-20180090213', local: false },
  { name: 'Manoj V', phone: '+91 94475 78901', license: 'KL-05-20160066123', local: true },
  { name: 'Faisal K', phone: '+91 98950 12340', license: 'KL-39-20190011804', local: true },
];

const PLATES = [
  'KL17P9101', 'KL07CX4821', 'KL40R2290', 'TN38AB7741', 'KL07AK1028',
  'KA01MN5512', 'KL08BN3340', 'KL17M8820', 'KL11AB4419', 'TN45XY9021',
  'KL05TR6612', 'KL39CD1180', 'KL07BZ3301', 'KL01CD8820', 'KA01MG5590',
  'AP16TR2241', 'TN38AB7712', 'KL40R9104', 'KL07BZ9901', 'TN22GH1092',
];

const OVERRIDE_REASONS = [
  'Driver forgot signed dispatch copy — approved for quick re-entry',
  'Final weighment slip verified manually with weighbridge operator',
  'Supervisor cleared vehicle exit after manual inspection',
  'Pending system sync — physical exit pass verified',
];

const REJECT_REASONS = [
  'Missing weighment slip',
  'Pending bay clearance',
  'Unverified vehicle / gate pass mismatch',
  'Incomplete dispatch documentation',
  'Suspicious transaction flagged',
];

const SEED_ENTRIES = Array.from({ length: 55 }, (_, i) => {
  const num = 1055 - i;
  const plate = PLATES[i % PLATES.length];
  const drv = DRIVERS[i % DRIVERS.length];
  const dayOffset = Math.floor(i / 10);
  const day = String(21 - dayOffset).padStart(2, '0');
  const hour = String(9 + ((i * 2) % 10)).padStart(2, '0');
  const min = String((i * 13) % 60).padStart(2, '0');
  const manuallyEdited = i % 5 === 1;
  const ocrPlate = manuallyEdited ? `${plate.slice(0, -1)}${(i + 4) % 10}` : plate;
  const exitStatus = i % 6 === 0 ? 'REJECTED' : i % 4 === 1 ? 'RE-ENTRY' : 'EXITED';
  const isRejected = exitStatus === 'REJECTED';
  const isReentry = exitStatus === 'RE-ENTRY';
  const isOverridden = !isRejected && i % 7 === 2;
  const statusOk = !isRejected && !isOverridden;
  const transactionTypes = ['normal', 'no_allotment', 'no_weighment'];
  const transactionType = transactionTypes[i % 3];
  const entryReason = i % 2 === 0 ? 'loading' : 'unloading';
  const vehicleStatus = isReentry
    ? 'RE-ENTRY'
    : isRejected
      ? i % 2 === 0
        ? 'SUSPICIOUS TRANSACTION'
        : 'UNREGISTERED'
      : i % 3 === 0
        ? 'COMPLETED'
        : 'EXITED';

  return {
    id: `EXIT-${num}`,
    txnNumber: vehicleStatus === 'UNREGISTERED' ? '—' : `SYN-2026-${num}`,
    plateNumber: plate,
    ocrPlateNumber: ocrPlate,
    manuallyEdited,
    vehicleType: VEHICLE_TYPES[i % VEHICLE_TYPES.length],
    entryReason,
    transactionType,
    driverName: drv.name,
    driverPhone: drv.phone,
    driverLicense: drv.license,
    isLocalDriver: drv.local,
    exitStatus,
    statusOk,
    overridden: isOverridden,
    overrideReason: isOverridden ? OVERRIDE_REASONS[i % OVERRIDE_REASONS.length] : '',
    rejectReason: isRejected ? REJECT_REASONS[i % REJECT_REASONS.length] : '',
    vehicleStatus,
    terminalId: 'KAD-01-EXIT01',
    exitAt: `2026-12-${day}T${hour}:${min}:00.000Z`,
    exitTime: `${hour}:${min}`,
  };
});

function ensureSeeded() {
  try {
    const alreadySeeded = localStorage.getItem(SEEDED_FLAG_KEY);
    const raw = localStorage.getItem(EXIT_ENTRIES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed) ? parsed : [];

    if (!alreadySeeded) {
      const userEntries = existing.filter((e) => !SEED_ENTRIES.some((s) => s.id === e.id));
      const merged = [...userEntries, ...SEED_ENTRIES];
      localStorage.setItem(EXIT_ENTRIES_STORAGE_KEY, JSON.stringify(merged));
      localStorage.setItem(SEEDED_FLAG_KEY, '1');
      return merged;
    }
    return existing;
  } catch {
    return SEED_ENTRIES;
  }
}

export const mainExitGateHistoryService = {
  getAll() {
    return ensureSeeded();
  },

  getById(id) {
    return ensureSeeded().find((item) => item.id === id) || null;
  },

  findByPlate(plateNumber) {
    const p = (plateNumber || '').toUpperCase();
    if (!p) return null;
    return ensureSeeded().find((item) => (item.plateNumber || '').toUpperCase() === p) || null;
  },

  addEntry(entry) {
    const current = ensureSeeded();
    const updated = [entry, ...current].slice(0, 200);
    try {
      localStorage.setItem(EXIT_ENTRIES_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors in demo mode
    }
    return updated;
  },
};
