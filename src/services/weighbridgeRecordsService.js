import { bayOperatorHistoryService } from './bayOperatorHistoryService';
import { invoiceToleranceKg } from './plantConfigService';

const WB_RECORDS_KEY = 'synthite_uws_weighbridge_records_v12';
const WEIGHBRIDGE_IDS = ['KAD-01-WB01', 'KAD-01-WB02', 'KAD-01-WB03', 'KAD-01-WB04'];

function createSvgDataUrl(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeVehicleCamSvg(plate, accent = '#3B82F6') {
  return createSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270">
    <rect width="480" height="270" fill="#0F172A"/>
    <rect x="40" y="185" width="400" height="14" fill="#1E293B"/>
    <rect x="95" y="95" width="210" height="84" rx="4" fill="#1E3A8A" stroke="${accent}" stroke-width="2"/>
    <rect x="310" y="115" width="75" height="64" rx="4" fill="#1D4ED8" stroke="#60A5FA" stroke-width="2"/>
    <circle cx="145" cy="184" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <circle cx="265" cy="184" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <circle cx="350" cy="184" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <rect x="175" y="216" width="130" height="28" fill="#FACC15"/>
    <text x="240" y="236" fill="#0F172A" font-family="monospace" font-size="14" font-weight="bold" text-anchor="middle">${plate}</text>
  </svg>`);
}

function makePlateSvg(plate) {
  return createSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="80" viewBox="0 0 320 80">
    <rect width="320" height="80" fill="#FACC15" stroke="#0F172A" stroke-width="4"/>
    <text x="160" y="50" fill="#0F172A" font-family="monospace" font-size="30" font-weight="bold" text-anchor="middle">${plate}</text>
  </svg>`);
}

function makeObjectCamSvg() {
  return createSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270">
    <rect width="480" height="270" fill="#0F172A"/>
    <rect x="45" y="190" width="390" height="14" fill="#1E293B" stroke="#334155" stroke-width="2"/>
    <rect x="105" y="96" width="200" height="86" rx="4" fill="#1E3A8A" stroke="#14B8A6" stroke-width="2"/>
    <rect x="310" y="116" width="70" height="66" rx="4" fill="#1D4ED8" stroke="#60A5FA" stroke-width="2"/>
    <circle cx="150" cy="188" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <circle cx="265" cy="188" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
    <circle cx="348" cy="188" r="16" fill="#0B1120" stroke="#64748B" stroke-width="4"/>
  </svg>`);
}

function makeCabinCamSvg() {
  return createSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270">
    <rect width="480" height="270" fill="#0F172A"/>
    <rect x="80" y="40" width="320" height="190" rx="6" fill="#111827" stroke="#334155" stroke-width="2"/>
    <rect x="105" y="60" width="270" height="98" rx="4" fill="#1E293B" stroke="#475569" stroke-width="2"/>
    <circle cx="185" cy="104" r="20" fill="#3B82F6" opacity="0.85"/>
    <path d="M148 156 C148 130, 222 130, 222 156 Z" fill="#3B82F6" opacity="0.85"/>
    <rect x="150" y="175" width="180" height="12" rx="2" fill="#334155"/>
  </svg>`);
}

const PLATES = [
  'KL07CX4821',
  'KA01MG5590',
  'TN38AB7712',
  'AP16TR2241',
  'KL40R9104',
  'KL07AK1010',
  'TN45BC1011',
  'KA05MN1012',
  'KL17P9101',
  'MH12PQ8842',
  'KL08DE3319',
  'TN09XY4401',
];

const INITIAL_STATUSES = ['WEIGHMENT BRIDGE', 'ALLOTTED', 'PREMISES', 'RE-ENTRY', 'EXITED', 'BAY OUT'];
const MATERIALS = [
  'Raw Black Pepper',
  'Dried Turmeric Fingers',
  'Chilli Powder Bulk Pack',
  'Dried Ginger',
  'Nutmeg Whole',
  'Marigold Petals',
  'Oleoresin Capsicum Drum',
];
const DRIVERS = [
  { name: 'Rajesh Kumar', phone: '9847011223', license: 'KL0720170088123', local: true },
  { name: 'Vijayan P', phone: '9895234567', license: 'KL4020160044210', local: true },
  { name: 'Srinivas Rao', phone: '9848022446', license: 'AP1620180033199', local: false },
  { name: 'Suresh Babu', phone: '9847123456', license: 'KL0720190055432', local: true },
  { name: 'Karthik Raja', phone: '9442556677', license: 'TN3820150077890', local: false },
  { name: 'Praveen Kumar', phone: '9901223344', license: 'KA0120180066123', local: false },
];
const OBJECT_REASONS = ['Shadow / Lighting False Positive', 'Water / Rain Reflection', 'Physically Verified Clear', ''];
const CABIN_REASONS = ['Driver Exited Cabin', 'Window Reflection / False Detection', 'Helper / Co-driver Inside', ''];
const MICRO_REASONS = ['Sensor Calibration Drift', 'Ambient Heat / Sunlight Glare', 'Physically Verified Clear', ''];

const TOP_OVERRIDE_CASES = [
  {
    plate: 'KL07CX4821',
    initialStatus: 'WEIGHMENT BRIDGE',
    wbId: 'KAD-01-WB04',
    microOverrideReason: 'Afternoon sunlight hit IR sensor',
    objectOverrideReason: 'Shadow / Lighting False Positive',
    cabinOverrideReason: 'Escort security officer seated in cabin',
    cabinDetectedCount: 2,
  },
  {
    plate: 'KA01MG5590',
    initialStatus: 'ALLOTTED',
    wbId: 'KAD-01-WB02',
    microOverrideReason: '',
    objectOverrideReason: 'Tarpaulin strap fluttered near bridge edge',
    cabinOverrideReason: 'Driver Exited Cabin',
    cabinDetectedCount: 0,
  },
  {
    plate: 'TN38AB7712',
    initialStatus: 'RE-ENTRY',
    wbId: 'KAD-01-WB01',
    microOverrideReason: 'Sensor Calibration Drift',
    objectOverrideReason: 'Water / Rain Reflection',
    cabinOverrideReason: '',
    cabinDetectedCount: 1,
  },
  {
    plate: 'AP16TR2241',
    initialStatus: 'PREMISES',
    wbId: 'KAD-01-WB03',
    microOverrideReason: 'Exhaust heat spike verified normal',
    objectOverrideReason: '',
    cabinOverrideReason: 'Trainee co-driver verified inside cabin',
    cabinDetectedCount: 2,
  },
  {
    plate: 'KL40R9104',
    initialStatus: 'EXITED',
    wbId: 'KAD-01-WB04',
    microOverrideReason: 'Physically Verified Clear',
    objectOverrideReason: 'Wet tyre reflection on platform corner',
    cabinOverrideReason: 'Window Reflection / False Detection',
    cabinDetectedCount: 2,
  },
  {
    plate: 'KL07AK1010',
    initialStatus: 'WEIGHMENT BRIDGE',
    wbId: 'KAD-01-WB01',
    microOverrideReason: 'IR sensor lens cleaned & verified clear',
    objectOverrideReason: '',
    cabinOverrideReason: '',
    cabinDetectedCount: 1,
  },
];

function buildSeedRecords() {
  const list = [];
  const baseDate = new Date();
  for (let i = 0; i < 55; i += 1) {
    const topCase = i < TOP_OVERRIDE_CASES.length ? TOP_OVERRIDE_CASES[i] : null;
    const plate = topCase ? topCase.plate : PLATES[i % PLATES.length];
    const initialStatus = topCase
      ? topCase.initialStatus
      : INITIAL_STATUSES[i % INITIAL_STATUSES.length];
    const skipQr = initialStatus === 'EXITED' || initialStatus === 'PREMISES';
    const txnNum =
      i >= 12 && i < 36 && i % 2 === 0
        ? `SYN-2026-${1100 + (i % 12)}`
        : `SYN-2026-${1100 + i}`;
    const dt = new Date(baseDate.getTime() - i * 37 * 60000);
    const dateStr = dt.toISOString().slice(0, 10);
    const timeStr = dt.toTimeString().slice(0, 5);
    const weightKg = 13800 + ((i * 673) % 14200);
    const driver = DRIVERS[i % DRIVERS.length];
    const material = MATERIALS[i % MATERIALS.length];

    const isFailed = !topCase && i % 6 === 5;
    const hasObjectOverride = !isFailed && i % 5 === 1;
    const hasCabinOverride = !isFailed && i % 6 === 2;
    const hasMicroOverride = !isFailed && i % 7 === 3;
    const wbId = topCase ? topCase.wbId : WEIGHBRIDGE_IDS[i % WEIGHBRIDGE_IDS.length];
    const qrId = skipQr || isFailed ? null : `UWS-QR-${1100 + i}-${wbId.slice(-4)}`;

    const isFinalSeed = initialStatus === 'EXITED' || initialStatus === 'BAY OUT';
    const isReentrySeed = initialStatus === 'RE-ENTRY';
    const hasComparisonSeed = !isFailed && (isFinalSeed || isReentrySeed);
    const seedPrevKg = hasComparisonSeed ? weightKg + (i % 2 === 0 ? 4800 : -4400) : null;
    const seedBridgeDiffKg = hasComparisonSeed ? Math.abs(weightKg - seedPrevKg) : null;
    const seedMicroNetKg =
      hasComparisonSeed && i % 2 === 0 ? seedBridgeDiffKg - 25 : null;
    const seedMicroVsMainDiffKg =
      seedBridgeDiffKg !== null && seedMicroNetKg !== null
        ? Math.abs(seedBridgeDiffKg - seedMicroNetKg)
        : null;
    const seedInvoiceDeclaredKg = hasComparisonSeed
      ? seedBridgeDiffKg + (i % 3 === 0 ? 20 : -180)
      : Math.round(weightKg * 0.62);
    const seedInvoiceVarianceKg =
      seedBridgeDiffKg !== null ? seedBridgeDiffKg - seedInvoiceDeclaredKg : null;
    const seedInvoiceMatchStatus =
      seedInvoiceVarianceKg !== null
        ? Math.abs(seedInvoiceVarianceKg) <= invoiceToleranceKg(seedInvoiceDeclaredKg)
          ? 'MATCHED'
          : 'VARIANCE'
        : null;

    const isAllocatedSeed =
      initialStatus === 'ALLOTTED' ||
      initialStatus === 'BAY OUT' ||
      initialStatus === 'EXITED' ||
      (initialStatus === 'RE-ENTRY' && i % 2 === 0);
    const entryIdSeed = i % 5 === 4 ? null : `ENT-${1100 + i}-01`;
    const allottedIdSeed = isAllocatedSeed ? `ALT-${1100 + i}-01` : null;

    list.push({
      id: `WB-REC-${1100 + i}`,
      txnNumber: txnNum,
      entryId: entryIdSeed,
      allottedId: allottedIdSeed,
      vehicleNumber: plate,
      vehicleType: i % 3 === 0 ? '20 ft Container' : i % 3 === 1 ? '10-Wheeler Truck' : '12-Wheeler Truck',
      entryReason: i % 2 === 0 ? 'Unloading' : 'Loading',
      transactionType: isReentrySeed ? 're_entry' : 'normal',
      entryType: isReentrySeed ? 'Re-entry' : 'Entry',
      entryTime: timeStr,
      source: i % 4 === 1 ? 'Manual Override' : 'OCR Scanned',
      specialWeighment: i % 2 === 0,
      driverName: driver.name,
      driverPhone: driver.phone,
      driverLicense: driver.license,
      isLocalDriver: driver.local,
      initialStatus,
      finalStatus: isFailed
        ? 'FAILED'
        : isFinalSeed
          ? 'COMPLETED'
          : 'WEIGHMENT DONE',
      result: isFailed ? 'FAIL' : 'SUCCESS',
      failReason: isFailed ? 'Foreign object / sensor check failed' : '',
      weightKg: isFailed ? 0 : weightKg,
      isFinalWeighment: isFinalSeed,
      isReentry: isReentrySeed,
      previousWeightKg: seedPrevKg,
      bridgeDiffKg: seedBridgeDiffKg,
      microNetKg: seedMicroNetKg,
      microVsMainDiffKg: seedMicroVsMainDiffKg,
      invoiceDeclaredKg: seedInvoiceDeclaredKg,
      invoiceVarianceKg: seedInvoiceVarianceKg,
      invoiceMatchStatus: seedInvoiceMatchStatus,
      lastInvoiceNumber: isReentrySeed ? `INV-2026-${5399 + i}` : null,
      recordedAt: `${dateStr} ${timeStr}`,
      terminalId: wbId,
      isAllocated: isAllocatedSeed,
      qrId,
      objectOverrideReason: topCase
        ? topCase.objectOverrideReason
        : hasObjectOverride
          ? OBJECT_REASONS[i % 3]
          : '',
      cabinOverrideReason: topCase
        ? topCase.cabinOverrideReason
        : hasCabinOverride
          ? CABIN_REASONS[i % 3]
          : '',
      cabinDetectedCount: topCase ? topCase.cabinDetectedCount : hasCabinOverride ? 2 : 1,
      microOverrideReason: topCase
        ? topCase.microOverrideReason
        : hasMicroOverride
          ? MICRO_REASONS[i % 3]
          : '',
      microTemp: (31.5 + (i % 6) * 0.8).toFixed(1),
      currentInvoice: {
        invoiceNumber: `INV-2026-${5400 + i}`,
        materialName: material,
        quantity: `${seedInvoiceDeclaredKg} KG`,
        supplier: i % 2 === 0 ? 'Erode Agro Traders' : 'Synthite Spice Extracts',
      },
      images: {
        anprFull: makeVehicleCamSvg(plate),
        plateCropped: makePlateSvg(plate),
        weighObject: makeObjectCamSvg(),
        cabinPerson: makeCabinCamSvg(),
      },
    });
  }
  return list;
}

export const weighbridgeRecordsService = {
  getAll() {
    try {
      const raw = localStorage.getItem(WB_RECORDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore parse errors
    }
    const seed = buildSeedRecords();
    localStorage.setItem(WB_RECORDS_KEY, JSON.stringify(seed));
    return seed;
  },

  addRecord(entry) {
    const existing = this.getAll();
    const plate = entry.vehicleNumber || 'UNKNOWN';
    const next = {
      id: `WB-REC-${Date.now()}`,
      txnNumber: entry.txnNumber || `SYN-2026-${Math.floor(2000 + Math.random() * 900)}`,
      entryId: entry.entryId || null,
      allottedId: entry.allottedId || null,
      vehicleNumber: plate,
      vehicleType: entry.vehicleType || '20 ft Container',
      entryReason: entry.entryReason || 'Unloading',
      transactionType: entry.transactionType || (entry.isReentry ? 're_entry' : 'normal'),
      entryType: entry.entryType || (entry.isReentry ? 'Re-entry' : 'Entry'),
      entryTime: entry.entryTime || new Date().toTimeString().slice(0, 5),
      source: entry.source || 'OCR Scanned',
      specialWeighment: Boolean(entry.specialWeighment),
      driverName: entry.driverName || 'Driver',
      driverPhone: entry.driverPhone || '9847000000',
      driverLicense: entry.driverLicense || 'KL0720170088123',
      isLocalDriver: entry.isLocalDriver ?? true,
      initialStatus: entry.initialStatus || 'WEIGHMENT BRIDGE',
      finalStatus: entry.finalStatus || 'WEIGHMENT DONE',
      result: entry.result || 'SUCCESS',
      failReason: entry.failReason || '',
      weightKg: entry.weightKg || 0,
      isFinalWeighment: Boolean(entry.isFinalWeighment),
      isReentry: Boolean(entry.isReentry),
      previousWeightKg: entry.previousWeightKg ?? null,
      bridgeDiffKg: entry.bridgeDiffKg ?? null,
      microNetKg: entry.microNetKg ?? null,
      microVsMainDiffKg: entry.microVsMainDiffKg ?? null,
      invoiceDeclaredKg: entry.invoiceDeclaredKg ?? null,
      invoiceVarianceKg: entry.invoiceVarianceKg ?? null,
      invoiceMatchStatus: entry.invoiceMatchStatus ?? null,
      lastInvoiceNumber: entry.lastInvoiceNumber ?? null,
      recordedAt: entry.recordedAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
      terminalId: entry.terminalId || 'KAD-01-WB04',
      isAllocated: Boolean(
        entry.isAllocated ||
          entry.allottedId ||
          entry.initialStatus === 'ALLOTTED' ||
          entry.initialStatus === 'BAY OUT' ||
          entry.initialStatus === 'EXITED'
      ),
      qrId: entry.qrId || null,
      objectOverrideReason: entry.objectOverrideReason || '',
      cabinOverrideReason: entry.cabinOverrideReason || '',
      cabinDetectedCount: entry.cabinDetectedCount || 1,
      microOverrideReason: entry.microOverrideReason || '',
      microTemp: entry.microTemp || '33.4',
      currentInvoice: entry.currentInvoice || {
        invoiceNumber: `INV-2026-${Math.floor(6000 + Math.random() * 900)}`,
        materialName: 'Raw Black Pepper',
        quantity: '10000 KG',
        supplier: 'Synthite Spice Extracts',
      },
      images: {
        anprFull: entry.images?.anprFull || makeVehicleCamSvg(plate),
        plateCropped: entry.images?.plateCropped || makePlateSvg(plate),
        weighObject: entry.images?.weighObject || makeObjectCamSvg(),
        cabinPerson: entry.images?.cabinPerson || makeCabinCamSvg(),
      },
    };
    const updated = [next, ...existing];
    localStorage.setItem(WB_RECORDS_KEY, JSON.stringify(updated));
    return next;
  },

  parseQtyToKg(qty, unit = 'KG') {
    const raw = String(qty || '').trim();
    const num = parseFloat(raw.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(num) || num <= 0) return 0;
    const upper = `${raw} ${unit || ''}`.toUpperCase();
    if (upper.includes('MT') || upper.includes('TON')) return Math.round(num * 1000 * 100) / 100;
    if (upper.includes('QTL')) return Math.round(num * 100 * 100) / 100;
    return Math.round(num * 100) / 100;
  },

  calculateReconciliation({ record, currentWeightKg }) {
    if (!record) return null;
    const status = record.status;
    const isReentry = status === 'RE-ENTRY' || (record.reentryCount || 0) > 0;
    const isFinalWeighment =
      status === 'BAY OUT' || status === 'EXITED' || status === 'FINAL WEIGHMENT';
    const isComparisonActive = isFinalWeighment || isReentry;

    const allWb = this.getAll();
    const prevWb = allWb.find(
      (w) =>
        w.weightKg > 0 &&
        ((record.txnNumber && w.txnNumber === record.txnNumber) ||
          (record.vehicleNumber && w.vehicleNumber === record.vehicleNumber))
    );

    // For final weighment or re-entry, use recorded previous weight (or last invoice final weight),
    // with a realistic fallback baseline if none was saved earlier in localStorage.
    const fallbackPrevKg = isComparisonActive ? 13200 : null;
    const previousWeightKg =
      Number(record.lastWeighmentKg) > 0
        ? Number(record.lastWeighmentKg)
        : prevWb?.weightKg > 0
          ? prevWb.weightKg
          : fallbackPrevKg;

    const invoices = Array.isArray(record.invoices) ? record.invoices : [];
    const reentryIdx = isReentry
      ? Math.min(Math.max(1, record.reentryCount || 1), Math.max(0, invoices.length - 1))
      : 0;
    const currentInvoice = invoices[reentryIdx] || invoices[0] || null;
    const lastInvoice = isReentry
      ? invoices[Math.max(0, reentryIdx - 1)] || invoices[0] || null
      : null;

    // Look up Bay Operator micro-weighment total net if any
    const bayOps = bayOperatorHistoryService.getAll();
    const matchedBayOps = bayOps.filter(
      (b) =>
        b.totalNetKg > 0 &&
        ((record.txnNumber && b.txnNumber === record.txnNumber) ||
          (record.vehicleNumber && b.vehicleNumber === record.vehicleNumber))
    );
    const microNetKg =
      matchedBayOps.length > 0
        ? Math.round(matchedBayOps.reduce((s, b) => s + Number(b.totalNetKg || 0), 0) * 100) / 100
        : null;

    const hasCurrent = currentWeightKg !== null && currentWeightKg !== undefined && Number(currentWeightKg) > 0;
    const bridgeDiffKg =
      hasCurrent && previousWeightKg > 0
        ? Math.round(Math.abs(Number(currentWeightKg) - previousWeightKg) * 100) / 100
        : null;

    const microVsMainDiffKg =
      bridgeDiffKg !== null && microNetKg !== null
        ? Math.round(Math.abs(bridgeDiffKg - microNetKg) * 100) / 100
        : null;

    const invoiceDeclaredKg = currentInvoice
      ? this.parseQtyToKg(currentInvoice.quantity, currentInvoice.unit)
      : 0;

    const invoiceVarianceKg =
      bridgeDiffKg !== null && invoiceDeclaredKg > 0
        ? Math.round((bridgeDiffKg - invoiceDeclaredKg) * 100) / 100
        : null;

    const invoiceMatchStatus =
      invoiceVarianceKg !== null
        ? Math.abs(invoiceVarianceKg) <= invoiceToleranceKg(invoiceDeclaredKg)
          ? 'MATCHED'
          : 'VARIANCE'
        : null;

    return {
      isFinalWeighment,
      isReentry,
      isComparisonActive,
      previousWeightKg,
      bridgeDiffKg,
      microNetKg,
      microVsMainDiffKg,
      currentInvoice,
      lastInvoiceNumber: lastInvoice?.invoiceNumber || null,
      invoiceDeclaredKg,
      invoiceVarianceKg,
      invoiceMatchStatus,
    };
  },
};
