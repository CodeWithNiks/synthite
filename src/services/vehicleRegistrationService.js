import { anprApi } from './api';
const REGISTRATIONS_STORAGE_KEY = 'synthite_uws_vehicle_registrations_v37';
let inMemoryRegistrations = null;

function pruneLegacyStorageKeys() {
  try {
    const keepKeys = new Set([
      REGISTRATIONS_STORAGE_KEY,
      'synthite_uws_weighbridge_records_v8',
      'synthite_uws_bay_op_history_v4',
      'synthite_uws_main_gate_entries_v2',
      'synthite_uws_main_exit_entries_v2',
    ]);
    const prefixes = [
      'synthite_uws_vehicle_registrations',
      'synthite_uws_weighbridge_records',
      'synthite_uws_bay_op_history',
      'synthite_uws_main_gate_entries',
      'synthite_uws_main_exit_entries',
    ];
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && prefixes.some((p) => k.startsWith(p)) && !keepKeys.has(k)) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // ignore storage access errors
  }
}

function safePersistRegistrations(list) {
  inMemoryRegistrations = list;
  try {
    pruneLegacyStorageKeys();
    localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // QuotaExceededError fallback: keep inMemoryRegistrations without crashing
  }
}

const DEMO_PLATES = ['KL07CX4821', 'KL40R9104', 'TN38AB7712', 'KA01MG5590', 'AP16TR2241'];

const daysAgoISO = (n) => new Date(Date.now() - 86400000 * n).toISOString().slice(0, 10);
const todayISO = daysAgoISO(0);
const yesterdayISO = daysAgoISO(1);
const twoDaysAgoISO = daysAgoISO(2);

export function createMockDriverPhoto(initials, bg = '#1D4ED8') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <rect width="120" height="120" fill="${bg}"/>
    <circle cx="60" cy="44" r="20" fill="#DBEAFE"/>
    <path d="M24 108 C24 80, 96 80, 96 108 Z" fill="#DBEAFE"/>
    <text x="60" y="50" fill="#0F3D7A" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createMockBill(title, sub) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="140" viewBox="0 0 280 140">
    <rect width="280" height="140" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="0" y="0" width="280" height="28" fill="#0F3D7A"/>
    <text x="12" y="18" fill="#FFFFFF" font-family="sans-serif" font-size="11" font-weight="bold">BILL / CHALLAN</text>
    <text x="12" y="54" fill="#0F172A" font-family="sans-serif" font-size="12" font-weight="bold">${title}</text>
    <text x="12" y="76" fill="#334155" font-family="monospace" font-size="11">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SEED_REGISTRATIONS = [
  {
    id: 'REG-2026-1001',
    txnNumber: 'SYN-2026-1001',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    registeredDate: todayISO,
    firstScanTime: '08:14',
    firstWeightTime: '08:42',
    entryTime: '08:15',
    vehicleNumber: 'KL07CX4821',
    ocrPlateNumber: 'KL07CX4821',
    plateImageDataUrl: createPlateCanvasDataUrl('KL07CX4821'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('KL07CX4828'),
    isManualEdit: true,
    manualReason: 'Low-light glare on number plate',
    entryReason: 'unloading',
    transactionType: 'normal',
    vehicleType: '20ft_container',
    vehicleTypeLabel: '20 ft Container',
    driverName: 'Rajesh Kumar',
    driverPhone: '9847011223',
    driverLicense: 'KL0720180045123',
    driverPhotoDataUrl: createMockDriverPhoto('RK'),
    isLocalDriver: true,
    invoices: [
      {
        id: 'inv-seed-1',
        poNumber: 'PO-2026-40101',
        insideCompany: 'synthite_ind',
        outsideCompany: 'Malabar Spice Farms',
        materialName: 'Raw Black Pepper',
        quantity: '12400',
        unit: 'KG',
        comment: 'Sealed bags',
        isManualEdit: true,
        manualReason: 'Faded ink on printed PO number',
        ocrData: { poNumber: 'PO-2026-40108' },
        scanTime: '08:16',
        weightTime: '08:42',
        entryTime: '08:15',
        bayTime: '08:55',
        billImageDataUrl: createMockBill('Raw Black Pepper', '12400 KG · Malabar Spice Farms'),
      },
    ],
    allotment: {
      bayId: 'Bay 01',
      bayName: 'Bay 01 — Spice Unloading Dock',
      date: todayISO,
      time: '09:00',
      specialWeighment: true,
    },
    status: 'BAY IN',
  },
  {
    id: 'REG-2026-1002',
    txnNumber: 'SYN-2026-1002',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    registeredDate: todayISO,
    firstScanTime: '09:08',
    firstWeightTime: '09:35',
    entryTime: '09:10',
    exitTime: '11:30',
    reentryTimes: ['12:15', '15:05'],
    exitGateReentryApproved: true,
    vehicleNumber: 'TN38AB7712',
    ocrPlateNumber: 'TN38AB7712',
    plateImageDataUrl: createPlateCanvasDataUrl('TN38AB7712'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('TN38AB7719'),
    isManualEdit: true,
    manualReason: 'Partial plate obscured by bumper',
    entryReason: 'loading',
    transactionType: 'no_allocation',
    vehicleType: '40ft_container',
    vehicleTypeLabel: '40 ft Container',
    driverName: 'Senthil Nathan',
    driverPhone: '9443122334',
    driverLicense: 'TN3820160098112',
    driverPhotoDataUrl: createMockDriverPhoto('SN', '#0369A1'),
    isLocalDriver: false,
    invoices: [
      {
        id: 'inv-seed-2',
        poNumber: 'PO-2026-40201',
        insideCompany: 'synthite_spice',
        outsideCompany: '',
        materialName: 'Oleoresin Capsicum Drum',
        quantity: '18',
        unit: 'MT',
        comment: 'Visit 1 — Export dispatch',
        isManualEdit: true,
        manualReason: 'Manual PO correction after scan',
        ocrData: { poNumber: 'PO-2026-40200' },
        scanTime: '09:12',
        weightTime: '09:35',
        entryTime: '09:10',
        bayTime: '09:45',
        exitTime: '11:30',
        billImageDataUrl: createMockBill('Oleoresin Capsicum Drum', '18 MT · Visit 1'),
      },
      {
        id: 'inv-seed-2b',
        poNumber: 'PO-2026-40202',
        insideCompany: 'synthite_ind',
        outsideCompany: '',
        materialName: 'Turmeric Extract',
        quantity: '6',
        unit: 'MT',
        comment: 'Re-entry 1 — Second load',
        isManualEdit: true,
        manualReason: 'Smudged digit on PO barcode',
        ocrData: { poNumber: 'PO-2026-40209' },
        scanTime: '12:17',
        weightTime: '12:32',
        entryTime: '12:15',
        bayTime: '12:40',
        exitTime: '14:20',
        billImageDataUrl: createMockBill('Turmeric Extract', '6 MT · Re-entry 1'),
      },
      {
        id: 'inv-seed-2c',
        insideCompany: 'intergrow',
        outsideCompany: '',
        materialName: 'Cardamom Oil',
        quantity: '2',
        unit: 'MT',
        comment: 'Re-entry 2 — Final load',
        scanTime: '15:07',
        weightTime: '15:18',
        entryTime: '15:05',
        bayTime: '15:25',
        billImageDataUrl: createMockBill('Cardamom Oil', '2 MT · Re-entry 2'),
      },
    ],
    status: 'RE-ENTRY',
  },
  {
    id: 'REG-2026-1003',
    txnNumber: 'SYN-2026-1003',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    registeredDate: todayISO,
    firstScanTime: '07:38',
    firstWeightTime: '08:02',
    entryTime: '07:40',
    exitTime: '10:45',
    vehicleNumber: 'KL40R9104',
    ocrPlateNumber: 'KL40R9109',
    plateImageDataUrl: createPlateCanvasDataUrl('KL40R9104'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('KL40R9109'),
    isManualEdit: true,
    manualReason: 'Damaged / Muddy Plate',
    entryReason: 'unloading',
    transactionType: 'normal',
    vehicleType: '10_wheeler',
    vehicleTypeLabel: '10-Wheeler Truck',
    driverName: 'Vijayan P',
    driverPhone: '9895234567',
    driverLicense: 'KL4020150023491',
    driverPhotoDataUrl: createMockDriverPhoto('VP', '#0F766E'),
    isLocalDriver: true,
    invoices: [
      {
        id: 'inv-seed-3',
        insideCompany: 'synthite_bio',
        outsideCompany: 'Erode Agro Traders',
        materialName: 'Dried Turmeric Fingers',
        quantity: '9800',
        unit: 'KG',
        comment: 'Moisture checked at gate',
        scanTime: '07:42',
        weightTime: '08:02',
        entryTime: '07:40',
        bayTime: '08:10',
        exitTime: '10:45',
        isManualEdit: true,
        manualReason: 'AI Misread Characters',
        ocrData: {
          outsideCompany: 'Erode Agro Traders',
          materialName: 'Dried Turmeric',
          quantity: '9500',
          unit: 'KG',
        },
        billImageDataUrl: createMockBill('Dried Turmeric Fingers', '9800 KG · Erode Agro'),
      },
    ],
    status: 'COMPLETED',
  },
  {
    id: 'REG-2026-1004',
    txnNumber: 'SYN-2026-1004',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    registeredDate: todayISO,
    firstScanTime: '10:03',
    entryTime: '10:05',
    vehicleNumber: 'KL07BZ3301',
    ocrPlateNumber: 'KL07BZ3301',
    plateImageDataUrl: createPlateCanvasDataUrl('KL07BZ3301'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('KL07BZ3301'),
    isManualEdit: false,
    manualReason: '',
    entryReason: 'unloading',
    transactionType: 'no_weighment',
    vehicleType: 'lcv_tempo',
    vehicleTypeLabel: 'LCV / Tempo',
    driverName: 'Manoj Thomas',
    driverPhone: '9745001199',
    driverLicense: 'KL0720190011220',
    driverPhotoDataUrl: createMockDriverPhoto('MT'),
    isLocalDriver: true,
    invoices: [
      {
        id: 'inv-seed-4a',
        insideCompany: 'synthite_ind',
        outsideCompany: '',
        materialName: '',
        quantity: '',
        unit: 'KG',
        comment: '',
        billImageDataUrl: createMockBill('Synthite Industries Pvt Ltd', 'Bill #NW-401'),
      },
      {
        id: 'inv-seed-4b',
        insideCompany: 'intergrow',
        outsideCompany: '',
        materialName: '',
        quantity: '',
        unit: 'KG',
        comment: '',
        billImageDataUrl: createMockBill('Intergrow Brands Pvt Ltd', 'Bill #NW-402'),
      },
    ],
    status: 'PREMISES',
  },
  {
    id: 'REG-2026-1005',
    txnNumber: 'SYN-2026-1005',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 86400000).toISOString(),
    registeredDate: yesterdayISO,
    firstScanTime: '14:18',
    entryTime: '14:20',
    exitTime: '15:10',
    vehicleNumber: 'KL01CD8820',
    ocrPlateNumber: 'KL01CD8820',
    plateImageDataUrl: createPlateCanvasDataUrl('KL01CD8820'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('KL01CD8820'),
    isManualEdit: false,
    manualReason: '',
    entryReason: 'unloading',
    transactionType: 'courier',
    vehicleType: 'courier_van',
    vehicleTypeLabel: 'Courier Van',
    driverName: 'Arun Das',
    driverPhone: '9633889900',
    driverLicense: 'KL0120200077123',
    driverPhotoDataUrl: createMockDriverPhoto('AD', '#0F766E'),
    isLocalDriver: true,
    invoices: [
      {
        id: 'inv-seed-5',
        insideCompany: 'synthite_spice',
        outsideCompany: '',
        materialName: '',
        quantity: '',
        unit: 'BOX',
        comment: '',
        entryTime: '11:20',
        billImageDataUrl: createMockBill('Synthite Spice Extracts', 'Courier AWB #99281'),
      },
      {
        id: 'inv-seed-5b',
        insideCompany: 'synthite_industries',
        outsideCompany: '',
        materialName: '',
        quantity: '',
        unit: 'BOX',
        comment: '',
        entryTime: '11:20',
        billImageDataUrl: createMockBill('Synthite Industries', 'Courier AWB #99282'),
      },
      {
        id: 'inv-seed-5c',
        insideCompany: 'synthite_oleoresins',
        outsideCompany: '',
        materialName: '',
        quantity: '',
        unit: 'BOX',
        comment: '',
        entryTime: '11:20',
        billImageDataUrl: createMockBill('Synthite Oleoresins', 'Courier AWB #99283'),
      },
    ],
    status: 'EXITED',
  },
  {
    id: 'REG-2026-1006',
    txnNumber: 'SYN-2026-1006',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 86400000).toISOString(),
    registeredDate: yesterdayISO,
    firstScanTime: '10:58',
    firstWeightTime: '11:15',
    entryTime: '11:00',
    exitTime: '12:50',
    vehicleNumber: 'KA01MG5590',
    ocrPlateNumber: 'KA01MG5598',
    plateImageDataUrl: createPlateCanvasDataUrl('KA01MG5590'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('KA01MG5598'),
    isManualEdit: true,
    manualReason: 'Poor Lighting / Glare',
    entryReason: 'unloading',
    transactionType: 'no_allocation',
    vehicleType: 'tanker',
    vehicleTypeLabel: 'Tanker',
    driverName: 'Mahesh Gowda',
    driverPhone: '9900112233',
    driverLicense: 'KA0120140055901',
    driverPhotoDataUrl: createMockDriverPhoto('MG', '#0369A1'),
    isLocalDriver: false,
    invoices: [
      {
        id: 'inv-seed-6',
        insideCompany: 'synthite_ind',
        outsideCompany: 'Kochi Solvents Ltd',
        materialName: 'Food Grade Hexane',
        quantity: '14000',
        unit: 'LTR',
        comment: 'Tanker seal verified',
        scanTime: '10:59',
        weightTime: '11:15',
        entryTime: '11:00',
        bayTime: '11:20',
        exitTime: '12:50',
        billImageDataUrl: createMockBill('Food Grade Hexane', '14000 LTR · Kochi Solvents'),
      },
    ],
    status: 'SUSPICIOUS TRANSACTION',
  },
  {
    id: 'REG-2026-1007',
    txnNumber: 'SYN-2026-1007',
    plantId: 'PLT-KAD-01',
    plantName: 'TastePark Plant',
    registeredAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    registeredDate: twoDaysAgoISO,
    firstScanTime: '07:58',
    firstWeightTime: '08:22',
    entryTime: '08:00',
    exitTime: '10:15',
    reentryTimes: ['13:10'],
    exitGateReentryApproved: true,
    vehicleNumber: 'AP16TR2241',
    ocrPlateNumber: 'AP16TR2241',
    plateImageDataUrl: createPlateCanvasDataUrl('AP16TR2241'),
    plateCroppedDataUrl: createCroppedPlateDataUrl('AP16TR2241'),
    isManualEdit: false,
    manualReason: '',
    entryReason: 'loading',
    transactionType: 'normal',
    vehicleType: '12_wheeler',
    vehicleTypeLabel: '12-Wheeler Truck',
    driverName: 'Srinivas Rao',
    driverPhone: '9848022446',
    driverLicense: 'AP1620170033812',
    driverPhotoDataUrl: createMockDriverPhoto('SR'),
    isLocalDriver: false,
    invoices: [
      {
        id: 'inv-seed-7',
        insideCompany: 'intergrow',
        outsideCompany: 'Guntur Spice Depot',
        materialName: 'Chilli Powder Bulk Pack',
        quantity: '16',
        unit: 'MT',
        comment: 'Palletized load',
        scanTime: '07:59',
        weightTime: '08:22',
        entryTime: '08:00',
        bayTime: '08:30',
        exitTime: '10:15',
        billImageDataUrl: createMockBill('Chilli Powder Bulk Pack', '16 MT · Guntur Depot'),
      },
    ],
    status: 'SCANNED',
  },
  ...Array.from({ length: 180 }, (_, idx) => {
    const num = 1008 + idx;
    const plates = ['KL07AK', 'TN45BC', 'KA05MN', 'KL40D7', 'AP28XY', 'KL17P9'];
    const drivers = [
      { name: 'Suresh Babu', phone: '9847123456', lic: 'KL0720170088123', init: 'SB', local: true },
      { name: 'Karthik Raja', phone: '9442556677', lic: 'TN4520160044112', init: 'KR', local: false },
      { name: 'Praveen Kumar', phone: '9901223344', lic: 'KA0520190022334', init: 'PK', local: false },
      { name: 'Biju Mathew', phone: '9895667788', lic: 'KL4020150099110', init: 'BM', local: true },
      { name: 'Ramesh Varma', phone: '9848554433', lic: 'AP2820180077221', init: 'RV', local: false },
    ];
    const txTypes = ['normal', 'normal', 'courier', 'no_allocation', 'no_weighment', 'courier'];
    const vTypes = [
      { value: '20ft_container', label: '20 ft Container' },
      { value: '40ft_container', label: '40 ft Container' },
      { value: '10_wheeler', label: '10-Wheeler Truck' },
      { value: 'lcv_tempo', label: 'LCV / Tempo' },
      { value: 'tanker', label: 'Tanker' },
      { value: 'courier_van', label: 'Courier Van' },
    ];
    const statuses = [
      'SCANNED',
      'AWAITING ALLOTMENT',
      'ALLOTTED',
      'REALLOTTED',
      'ENTERED',
      'WEIGHMENT BRIDGE',
      'WEIGHMENT DONE',
      'PREMISES',
      'BAY IN',
      'BAY OUT',
      'EXITED',
      'RE-ENTRY',
      'COMPLETED',
      'SUSPICIOUS TRANSACTION',
    ];
    const normalStatuses = [
      'AWAITING ALLOTMENT',
      'ALLOTTED',
      'SLOT OVERDUE',
      'REALLOTTED',
      'ENTERED',
      'REJECTED',
    ];
    const materials = [
      { name: 'Dried Ginger', qty: '7500', unit: 'KG', outside: 'Wayanad Agro Co' },
      { name: 'Nutmeg Whole', qty: '4200', unit: 'KG', outside: 'Idukki Spices Ltd' },
      { name: 'Marigold Petals', qty: '11', unit: 'MT', outside: 'Mysore Florals' },
      { name: 'Curcumin Powder', qty: '3500', unit: 'KG', outside: 'Coimbatore Extracts' },
      { name: 'Paprika Oleoresin', qty: '14', unit: 'MT', outside: 'Byadgi Chilli Mart' },
    ];

    const plate = `${plates[idx % plates.length]}${1010 + idx}`;
    const drv = drivers[idx % drivers.length];
    const txType = txTypes[idx % txTypes.length];
    const vType =
      txType === 'courier'
        ? { value: 'courier_van', label: 'Courier Van' }
        : vTypes[idx % vTypes.length];
    const mat = materials[idx % materials.length];
    const normalOrder = Math.floor(idx / 6) * 2 + (idx % 6);
    const status =
      txType === 'normal'
        ? normalStatuses[normalOrder % normalStatuses.length]
        : statuses[idx % statuses.length];
    const slaStatus =
      status === 'AWAITING ALLOTMENT'
        ? idx % 6 === 0
          ? 'breached'
          : idx % 4 === 0
            ? 'warning'
            : undefined
        : undefined;
    const isNoWeigh = txType === 'no_weighment' || txType === 'courier';
    const dayOffset = idx % 6;
    const isManual = idx < 6 || idx % 5 === 0;
    const bayIds = ['BAY-01', 'BAY-02', 'BAY-03', 'BAY-04', 'BAY-05', 'BAY-06'];
    const bayNames = [
      'Bay 01 — Spice Unloading',
      'Bay 02 — Bulk Container',
      'Bay 03 — Oleoresin Dispatch',
      'Bay 04 — Tanker & Solvent',
      'Bay 05 — Micro-Weighment Bay',
      'Bay 06 — General Cargo',
    ];
    const hasAllotment =
      txType === 'normal' && status !== 'SCANNED' && status !== 'AWAITING ALLOTMENT';
    const isPastAllotment = status === 'SLOT OVERDUE';
    const tomorrowISO = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const allotDate =
      status === 'ALLOTTED' || status === 'REALLOTTED' ? tomorrowISO : todayISO;
    const allotHour = isPastAllotment ? 8 + (idx % 4) : 14 + (idx % 6);
    const allotMin = idx % 2 === 0 ? '00' : '30';
    const bayIdx = idx % 6;

    return {
      id: `REG-2026-${num}`,
      txnNumber: `SYN-2026-${num}`,
      plantId: 'PLT-KAD-01',
      plantName: 'TastePark Plant',
      registeredAt: new Date(Date.now() - 86400000 * dayOffset).toISOString(),
      registeredDate: daysAgoISO(dayOffset),
      firstScanTime: `0${8 + (idx % 2)}:${10 + (idx % 40)}`,
      firstWeightTime: isNoWeigh ? undefined : `0${8 + (idx % 2)}:${25 + (idx % 30)}`,
      entryTime: `0${8 + (idx % 2)}:${12 + (idx % 40)}`,
      exitTime: status === 'COMPLETED' || status === 'EXITED' ? `1${1 + (idx % 5)}:20` : undefined,
      exitGateReentryApproved: !isNoWeigh && idx % 4 === 0,
      slaStatus,
      rejectionReason:
        status === 'REJECTED'
          ? 'Bay capacity full / documentation mismatch'
          : undefined,
      rejectedAt:
        status === 'REJECTED'
          ? new Date(Date.now() - 3600000 * (1 + (idx % 4))).toISOString()
          : undefined,
      allotment: hasAllotment
        ? {
            bayId: bayIds[bayIdx],
            bayName: bayNames[bayIdx],
            date: allotDate,
            time: `${String(allotHour).padStart(2, '0')}:${allotMin}`,
            specialWeighment: idx % 2 === 0 && idx < 14,
            reallotted: status === 'REALLOTTED',
          }
        : undefined,
      vehicleNumber: plate,
      ocrPlateNumber: isManual ? `${plate.slice(0, -1)}9` : plate,
      plateImageDataUrl: createPlateCanvasDataUrl(plate),
      plateCroppedDataUrl: createCroppedPlateDataUrl(isManual ? `${plate.slice(0, -1)}9` : plate),
      isManualEdit: isManual,
      manualReason: isManual ? 'AI Misread Characters' : '',
      entryReason: idx % 2 === 0 ? 'unloading' : 'loading',
      transactionType: txType,
      vehicleType: vType.value,
      vehicleTypeLabel: vType.label,
      driverName: drv.name,
      driverPhone: drv.phone,
      driverLicense: drv.lic,
      driverPhotoDataUrl: createMockDriverPhoto(drv.init),
      isLocalDriver: drv.local,
      invoices:
        txType === 'courier'
          ? [
              {
                id: `inv-seed-${num}-1`,
                insideCompany: 'synthite_ind',
                outsideCompany: '',
                materialName: '',
                quantity: '',
                unit: mat.unit,
                comment: '',
                scanTime: `0${8 + (idx % 2)}:${13 + (idx % 40)}`,
                entryTime: `0${8 + (idx % 2)}:${12 + (idx % 40)}`,
                billImageDataUrl: createMockBill(
                  'Synthite Courier Parcel',
                  `Courier AWB #${num}A`
                ),
              },
              {
                id: `inv-seed-${num}-2`,
                insideCompany: 'synthite_spice',
                outsideCompany: '',
                materialName: '',
                quantity: '',
                unit: mat.unit,
                comment: '',
                scanTime: `0${8 + (idx % 2)}:${13 + (idx % 40)}`,
                entryTime: `0${8 + (idx % 2)}:${12 + (idx % 40)}`,
                billImageDataUrl: createMockBill(
                  'Synthite Courier Parcel',
                  `Courier AWB #${num}B`
                ),
              },
            ]
          : txType === 'no_weighment'
            ? [
                {
                  id: `inv-seed-${num}-1`,
                  insideCompany: idx % 2 === 0 ? 'synthite_ind' : 'synthite_spice',
                  outsideCompany: '',
                  materialName: '',
                  quantity: '',
                  unit: mat.unit,
                  comment: '',
                  scanTime: `0${8 + (idx % 2)}:${13 + (idx % 40)}`,
                  entryTime: `0${8 + (idx % 2)}:${12 + (idx % 40)}`,
                  billImageDataUrl: createMockBill(
                    'Synthite Delivery Challan',
                    `Challan #${num}`
                  ),
                },
              ]
            : [
            {
              id: `inv-seed-${num}`,
              poNumber: `PO-2026-${40000 + num}`,
              insideCompany: idx % 2 === 0 ? 'synthite_ind' : 'synthite_spice',
              outsideCompany: mat.outside,
              materialName: mat.name,
              quantity: mat.qty,
              unit: mat.unit,
              comment: 'Gate verified',
              isManualEdit: idx < 6 || idx % 4 === 0,
              manualReason:
                idx < 6 || idx % 4 === 0 ? 'Blurry print on physical bill' : undefined,
              ocrData:
                idx < 6 || idx % 4 === 0
                  ? {
                      poNumber: `PO-2026-${40000 + num - 1}`,
                    }
                  : undefined,
              scanTime: `0${8 + (idx % 2)}:${13 + (idx % 40)}`,
              weightTime: `0${8 + (idx % 2)}:${25 + (idx % 30)}`,
              entryTime: `0${8 + (idx % 2)}:${12 + (idx % 40)}`,
              bayTime: `0${9 + (idx % 2)}:05`,
              exitTime: status === 'COMPLETED' ? `1${1 + (idx % 5)}:20` : undefined,
              billImageDataUrl: createMockBill(mat.name, `${mat.qty} ${mat.unit}`),
            },
          ],
      status,
    };
  }),
];

export function createCroppedPlateDataUrl(plateText) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="90" viewBox="0 0 320 90">
    <rect width="320" height="90" fill="#0F172A"/>
    <rect x="20" y="14" width="280" height="62" rx="3" fill="#F8FAFC" stroke="#0F3D7A" stroke-width="3"/>
    <rect x="20" y="14" width="26" height="62" fill="#1D4ED8"/>
    <text x="33" y="50" fill="#FFFFFF" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">IND</text>
    <text x="172" y="56" fill="#0F172A" font-family="monospace" font-size="28" font-weight="bold" text-anchor="middle" letter-spacing="2">${plateText}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createPlateCanvasDataUrl(plateText) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 320 160">
    <rect width="320" height="160" fill="#E6EEF8"/>
    <rect x="0" y="128" width="320" height="32" fill="#CBD5E1"/>
    <!-- Container / Cargo Body -->
    <rect x="26" y="30" width="174" height="86" fill="#0F3D7A" stroke="#0F172A" stroke-width="2"/>
    <line x1="60" y1="30" x2="60" y2="116" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="95" y1="30" x2="95" y2="116" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="130" y1="30" x2="130" y2="116" stroke="#1D4ED8" stroke-width="2"/>
    <line x1="165" y1="30" x2="165" y2="116" stroke="#1D4ED8" stroke-width="2"/>
    <!-- Truck Cabin -->
    <path d="M204 52 L262 52 L286 82 L286 116 L204 116 Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
    <polygon points="212,59 255,59 273,82 212,82" fill="#93C5FD" stroke="#0F3D7A" stroke-width="1.5"/>
    <!-- Wheels -->
    <circle cx="72" cy="122" r="14" fill="#0F172A"/><circle cx="72" cy="122" r="6" fill="#CBD5E1"/>
    <circle cx="152" cy="122" r="14" fill="#0F172A"/><circle cx="152" cy="122" r="6" fill="#CBD5E1"/>
    <circle cx="252" cy="122" r="14" fill="#0F172A"/><circle cx="252" cy="122" r="6" fill="#CBD5E1"/>
    <!-- Number Plate Overlay -->
    <rect x="64" y="64" width="120" height="24" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5"/>
    <text x="124" y="80" fill="#0F172A" font-family="monospace" font-size="13" font-weight="bold" text-anchor="middle">${plateText}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createBillCanvasDataUrl(poNumber, invoiceNumber = '') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="140" viewBox="0 0 280 140">
    <rect width="280" height="140" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="0" y="0" width="280" height="28" fill="#0F3D7A"/>
    <text x="12" y="18" fill="#FFFFFF" font-family="sans-serif" font-size="11" font-weight="bold">TAX INVOICE · OCR CAPTURE</text>
    <rect x="10" y="38" width="220" height="26" fill="#FEF9C3" stroke="#CA8A04" stroke-width="1.5"/>
    <text x="18" y="56" fill="#0F172A" font-family="monospace" font-size="12" font-weight="bold">PO NO: ${poNumber}</text>
    <rect x="10" y="70" width="220" height="26" fill="#DBEAFE" stroke="#2563EB" stroke-width="1.5"/>
    <text x="18" y="88" fill="#0F172A" font-family="monospace" font-size="12" font-weight="bold">INV NO: ${invoiceNumber}</text>
    <text x="12" y="122" fill="#0F766E" font-family="monospace" font-size="10">AI OCR · PO &amp; INVOICE NUMBER EXTRACTED</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function applyEffectiveStatus(rec) {
  if (rec.status === 'ALLOTTED' && rec.allotment?.date && rec.allotment?.time) {
    const allottedDt = new Date(`${rec.allotment.date}T${rec.allotment.time}:00`);
    if (allottedDt < new Date()) {
      return { ...rec, status: 'SLOT OVERDUE' };
    }
  }
  return rec;
}

export const vehicleRegistrationService = {
  getAll(plantId) {
    let list = inMemoryRegistrations;
    if (!list) {
      const raw = localStorage.getItem(REGISTRATIONS_STORAGE_KEY);
      if (raw) {
        try {
          list = JSON.parse(raw);
          inMemoryRegistrations = list;
        } catch {
          list = SEED_REGISTRATIONS;
          safePersistRegistrations(list);
        }
      } else {
        list = SEED_REGISTRATIONS;
        safePersistRegistrations(list);
      }
    }

    const normalized = list.map(applyEffectiveStatus);
    if (!plantId) return normalized;
    return normalized.filter((item) => item.plantId === plantId);
  },

  getById(id) {
    const all = this.getAll();
    return all.find((item) => item.id === id) || null;
  },

  /** Finds a registration by its visit / transaction number (e.g. SYN-2026-1001). */
  getByTxnNumber(txnNumber) {
    if (!txnNumber) return null;
    return this.getAll().find((item) => item.txnNumber === txnNumber) || null;
  },

  /** Merges a patch into one registration (by id) and persists it. */
  updateRecord(recordId, patch) {
    this.getAll();
    const list = (inMemoryRegistrations || []).map((item) =>
      item.id === recordId ? { ...item, ...patch } : item
    );
    safePersistRegistrations(list);
    return list.find((item) => item.id === recordId) || null;
  },

  checkReentryEligibility(plateNumber) {
    const normalized = (plateNumber || '').trim().toUpperCase();
    if (!normalized) return { eligible: false, reason: 'Enter a valid vehicle number.' };

    const all = this.getAll();
    const match = all.find((item) => item.vehicleNumber.toUpperCase() === normalized);
    if (!match) {
      return {
        eligible: false,
        reason: `Vehicle ${normalized} is not registered or has not been called for re-entry from the Exit Gate.`,
      };
    }
    if (match.transactionType === 'no_weighment' || match.transactionType === 'courier') {
      return {
        eligible: false,
        reason: `Re-entry is not allowed for ${
          match.transactionType === 'courier' ? 'Courier' : 'No Weighment'
        } transactions.`,
      };
    }
    if (!match.exitGateReentryApproved) {
      return {
        eligible: false,
        reason: `Vehicle ${normalized} has not been cleared for re-entry from the Exit Gate.`,
      };
    }
    return { eligible: true, record: match };
  },

  saveReentry(recordId, invoiceData) {
    const all = this.getAll();
    const nowTime = new Date().toTimeString().slice(0, 5);
    let updatedRecord = null;

    const updated = all.map((rec) => {
      if (rec.id !== recordId) return rec;
      const nextReentryTimes = [...(rec.reentryTimes || []), nowTime];
      const nextInvoices = [
        ...(rec.invoices || []),
        {
          ...invoiceData,
          id: `inv-re-${Date.now()}`,
          scanTime: nowTime,
          entryTime: nowTime,
        },
      ];
      updatedRecord = {
        ...rec,
        reentryTimes: nextReentryTimes,
        invoices: nextInvoices,
        status: 'RE-ENTRY',
      };
      return updatedRecord;
    });

    safePersistRegistrations(updated);
    return updatedRecord;
  },

  /**
   * Plate scan. AI ANPR (uws-backend) is used only when asked — currently the Vehicle
   * Entry Operator screens (registration / re-entry). Gates and weighbridge use the
   * simple demo scan, which lets them match registered vehicles.
   */
  async runDemoPlateOcr({ useAnpr = false } = {}) {
    // Real ANPR via uws-backend (sample image → AI pipeline → first vehicle plate).
    if (useAnpr) try {
      const res = await anprApi.scan();
      if (res?.plateNumber) {
        return {
          plateNumber: res.plateNumber,
          imageDataUrl: res.imageDataUrl || createPlateCanvasDataUrl(res.plateNumber),
          plateCroppedDataUrl: res.plateCroppedDataUrl || createCroppedPlateDataUrl(res.plateNumber),
          confidence: res.confidence ?? null,
          source: 'anpr',
        };
      }
    } catch {
      // Backend unavailable → simple demo logic below.
    }

    await new Promise((resolve) => setTimeout(resolve, 450));
    const randomPlate = DEMO_PLATES[Math.floor(Math.random() * DEMO_PLATES.length)];
    return {
      plateNumber: randomPlate,
      imageDataUrl: createPlateCanvasDataUrl(randomPlate),
      plateCroppedDataUrl: createCroppedPlateDataUrl(randomPlate),
    };
  },

  async runDemoInvoiceOcr(entryReason = 'unloading') {
    // Demo OCR: the PO number and the invoice number are extracted; other invoice fields are manual.
    await new Promise((resolve) => setTimeout(resolve, 450));
    const prefix = entryReason === 'unloading' ? '4' : '7';
    const poNumber = `PO-2026-${prefix}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    const invoiceNumber = `INV-2026-${prefix}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;

    return {
      poNumber,
      invoiceNumber,
      billImageDataUrl: createBillCanvasDataUrl(poNumber, invoiceNumber),
    };
  },

  findDriverByVehicle(plateNumber) {
    const normalized = (plateNumber || '').trim().toUpperCase();
    if (!normalized) return null;
    const all = this.getAll();
    return all.find((item) => item.vehicleNumber.toUpperCase() === normalized) || null;
  },

  findDriverByPhoneOrLicense(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return null;
    const all = this.getAll();
    return (
      all.find(
        (item) =>
          (item.driverName || '').toLowerCase().includes(q) ||
          (item.driverPhone || '').toLowerCase().includes(q) ||
          (item.driverLicense || '').toLowerCase().includes(q)
      ) || null
    );
  },

  searchDrivers(query, limit = 8) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const all = this.getAll();
    const seen = new Set();
    const results = [];

    for (const item of all) {
      const name = (item.driverName || '').trim();
      const phone = (item.driverPhone || '').trim();
      const license = (item.driverLicense || '').trim();
      const matches =
        name.toLowerCase().includes(q) ||
        phone.toLowerCase().includes(q) ||
        license.toLowerCase().includes(q);
      if (!matches) continue;

      const key = `${phone.toLowerCase()}|${license.toLowerCase()}|${name.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);

      results.push({
        driverName: name,
        driverPhone: phone,
        driverLicense: license,
        driverPhotoDataUrl: item.driverPhotoDataUrl || '',
        isLocalDriver: Boolean(item.isLocalDriver),
        vehicleNumber: item.vehicleNumber || '',
      });

      if (results.length >= limit) break;
    }

    return results;
  },

  saveRegistration(payload, session) {
    const all = this.getAll();
    const nextNumber = 1001 + all.length;
    const now = new Date();
    const record = {
      id: `REG-2026-${nextNumber}`,
      txnNumber: `SYN-2026-${nextNumber}`,
      plantId: session?.plantId || 'PLT-KAD-01',
      plantName: session?.plantName || 'TastePark Plant',
      registeredAt: now.toISOString(),
      registeredDate: now.toISOString().slice(0, 10),
      vehicleNumber: payload.vehicle.plateNumber.trim().toUpperCase(),
      ocrPlateNumber: payload.vehicle.ocrPlateNumber,
      plateImageDataUrl: payload.vehicle.plateImageDataUrl || '',
      plateCroppedDataUrl: payload.vehicle.plateCroppedDataUrl || '',
      isManualEdit: payload.vehicle.isManualEdit,
      manualReason: payload.vehicle.isManualEdit
        ? payload.vehicle.manualReasonCode === 'other'
          ? payload.vehicle.manualReasonCustom
          : payload.vehicle.manualReasonCode
        : '',
      entryReason: payload.vehicle.entryReason,
      transactionType: payload.vehicle.transactionType,
      vehicleType: payload.vehicle.vehicleType,
      vehicleTypeLabel: payload.vehicle.vehicleTypeLabel,
      driverName: payload.driver.name.trim(),
      driverPhone: payload.driver.phone.trim(),
      driverLicense: payload.driver.licenseNumber.trim(),
      driverPhotoDataUrl: payload.driver.photoDataUrl || '',
      isLocalDriver: payload.driver.isLocalDriver,
      invoices: payload.invoices.map((inv) => ({
        ...inv,
        manualReason: inv.isManualEdit
          ? inv.manualReasonCode === 'other'
            ? inv.manualReasonCustom
            : inv.manualReasonCode
          : '',
      })),
      status: 'SCANNED',
    };

    const updated = [record, ...all];
    safePersistRegistrations(updated);
    return record;
  },

  getAllotments(plantId, date, bayId) {
    const all = this.getAll(plantId);
    return all.filter((rec) => {
      if (!rec.allotment) return false;
      if (date && rec.allotment.date !== date) return false;
      if (bayId && bayId !== 'all' && rec.allotment.bayId !== bayId) return false;
      return true;
    });
  },

  allotVehicle(recordId, allotmentPayload, session) {
    const all = this.getAll();
    let updatedRecord = null;
    const nowIso = new Date().toISOString();

    const updated = all.map((rec) => {
      if (rec.id !== recordId) return rec;
      const wasOverdue = rec.status === 'SLOT OVERDUE';
      const wasAlreadyAllotted = Boolean(rec.allotment);
      // REALLOTTED only happens after SLOT OVERDUE; updating an ALLOTTED or REALLOTTED slot preserves its status.
      const nextStatus = wasOverdue
        ? 'REALLOTTED'
        : rec.status === 'REALLOTTED'
          ? 'REALLOTTED'
          : 'ALLOTTED';
      const actionLabel = wasOverdue
        ? 'Reallotted'
        : wasAlreadyAllotted
          ? nextStatus === 'REALLOTTED'
            ? 'Update Reallocation'
            : 'Update Allocation'
          : 'Allotted';

      const prevHistory = Array.isArray(rec.allocationHistory)
        ? rec.allocationHistory
        : rec.allotment
          ? [
              {
                id: `hist-init-${rec.id}`,
                action: 'Allotted',
                status: 'ALLOTTED',
                bayId: rec.allotment.bayId,
                bayName: rec.allotment.bayName,
                date: rec.allotment.date,
                time: rec.allotment.time,
                specialWeighment: Boolean(rec.allotment.specialWeighment),
                timestamp: rec.allotment.allottedAt || rec.registeredAt || nowIso,
                actor: 'Bay Allocator',
                note: 'Initial bay & slot allotment',
              },
              ...(wasOverdue
                ? [
                    {
                      id: `hist-overdue-${rec.id}`,
                      action: 'Slot Overdue',
                      status: 'SLOT OVERDUE',
                      bayId: rec.allotment.bayId,
                      bayName: rec.allotment.bayName,
                      date: rec.allotment.date,
                      time: rec.allotment.time,
                      specialWeighment: Boolean(rec.allotment.specialWeighment),
                      timestamp: nowIso,
                      actor: 'System',
                      note: 'Vehicle missed the allotted bay slot window',
                    },
                  ]
                : []),
            ]
          : [];

      const nextHistoryEntry = {
        id: `hist-${Date.now()}`,
        action: actionLabel,
        status: nextStatus,
        bayId: allotmentPayload.bayId,
        bayName: allotmentPayload.bayName,
        date: allotmentPayload.date,
        time: allotmentPayload.time,
        specialWeighment: Boolean(allotmentPayload.specialWeighment),
        timestamp: nowIso,
        actor: session?.displayName || session?.username || 'Bay Allocator',
        note: wasOverdue
          ? 'Re-allotted after slot overdue'
          : wasAlreadyAllotted
            ? 'Updated bay / slot allocation'
            : 'Initial bay & slot allotment',
      };

      updatedRecord = {
        ...rec,
        allotment: {
          bayId: allotmentPayload.bayId,
          bayName: allotmentPayload.bayName,
          date: allotmentPayload.date,
          time: allotmentPayload.time,
          specialWeighment: Boolean(allotmentPayload.specialWeighment),
          allottedAt: nowIso,
          reallotted: nextStatus === 'REALLOTTED',
        },
        allocationHistory: [...prevHistory, nextHistoryEntry],
        status: nextStatus,
      };
      return updatedRecord;
    });

    safePersistRegistrations(updated);
    return updatedRecord;
  },

  rejectVehicle(recordId, reason, session) {
    const all = this.getAll();
    let updatedRecord = null;
    const nowIso = new Date().toISOString();
    const cleanReason = (reason || '').trim() || 'Rejected by Bay Allocator';

    const updated = all.map((rec) => {
      if (rec.id !== recordId) return rec;
      const prevHistory = Array.isArray(rec.allocationHistory)
        ? rec.allocationHistory
        : rec.allotment
          ? [
              {
                id: `hist-init-${rec.id}`,
                action: 'Allotted',
                status: 'ALLOTTED',
                bayId: rec.allotment.bayId,
                bayName: rec.allotment.bayName,
                date: rec.allotment.date,
                time: rec.allotment.time,
                specialWeighment: Boolean(rec.allotment.specialWeighment),
                timestamp: rec.allotment.allottedAt || rec.registeredAt || nowIso,
                actor: 'Bay Allocator',
                note: 'Initial bay & slot allotment',
              },
            ]
          : [];

      const rejectEntry = {
        id: `hist-reject-${Date.now()}`,
        action: 'Rejected',
        status: 'REJECTED',
        bayId: rec.allotment?.bayId || '—',
        bayName: rec.allotment?.bayName || '—',
        date: rec.allotment?.date || rec.registeredDate,
        time: rec.allotment?.time || '—',
        specialWeighment: false,
        timestamp: nowIso,
        actor: session?.displayName || session?.username || 'Bay Allocator',
        note: cleanReason,
      };

      updatedRecord = {
        ...rec,
        status: 'REJECTED',
        rejectionReason: cleanReason,
        rejectedAt: nowIso,
        allocationHistory: [...prevHistory, rejectEntry],
      };
      return updatedRecord;
    });

    safePersistRegistrations(updated);
    return updatedRecord;
  },
};
