/**
 * Visit journey generator (admin Visit Records).
 *
 * Every visit (Visit ID) is a plant journey made of one or more trips: the first trip plus
 * any re-entries approved at the exit gate. Each trip runs through the operator steps:
 *
 *   Registration / Re-entry  → Vehicle Entry Operator
 *   Bay Allocation           → Bay Allocator           (normal transactions only)
 *   Gate Entry               → Gate Entry Operator
 *   Initial Weighment        → Weighbridge Operator    (not for no-weighment / courier)
 *   Bay Operation (1–2 bays) → Bay QR Scanner + Bay Operator (micro-weighments, anomalies)
 *   Final Weighment          → Weighbridge Operator (after bay out)
 *   Gate Exit                → Gate Exit Operator      (exit, hold, re-entry approval)
 *
 * Weighbridge: the vehicle arrives with the load of every trip. Each trip unloads (or loads)
 * its own invoices, so a re-entry's initial weight is the previous trip's final weight — the
 * vehicle is not weighed again; the next final weighment is taken after bay out.
 *
 * A visit can be rejected at the allocation, gate entry, first weighment, bay (material) or
 * exit step, can still be in the plant (steps after "now" are pending) or can be exited.
 * Everything is deterministic: the random stream is seeded from the Visit ID.
 */
import {
  BAY_MASTER,
  INSIDE_COMPANIES,
  MANUAL_OVERRIDE_REASONS,
  getInvoiceNumber,
  getInvoicePoNumber,
} from '../models/vehicleRegistrationModel';
import { invoiceToleranceKg, plantConfigService } from './plantConfigService';

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const STEP_META = {
  registration: { label: 'Vehicle Registration', role: 'Vehicle Entry Operator', icon: 'app_registration' },
  reentry: { label: 'Re-entry Registration', role: 'Vehicle Entry Operator', icon: 'replay' },
  allocation: { label: 'Bay Allocation', role: 'Bay Allocator', icon: 'event_available' },
  gate_entry: { label: 'Gate Entry', role: 'Gate Entry Operator', icon: 'how_to_reg' },
  weigh_in: { label: 'Initial Weighment', role: 'Weighbridge Operator', icon: 'scale' },
  bay: { label: 'Bay Operation', role: 'Bay Operator', icon: 'warehouse' },
  weigh_out: { label: 'Final Weighment', role: 'Weighbridge Operator', icon: 'monitor_weight' },
  gate_exit: { label: 'Gate Exit', role: 'Gate Exit Operator', icon: 'departure_board' },
};

/** Operator roles in journey order (anomalies are grouped by these). */
export const OPERATOR_ROLES = [
  { role: 'Vehicle Entry Operator', icon: 'app_registration' },
  { role: 'Bay Allocator', icon: 'event_available' },
  { role: 'Gate Entry Operator', icon: 'how_to_reg' },
  { role: 'Weighbridge Operator', icon: 'scale' },
  { role: 'Bay QR Scanner', icon: 'qr_code_scanner' },
  { role: 'Bay Operator', icon: 'warehouse' },
  { role: 'Micro-Weighment Operator', icon: 'monitor_weight' },
  { role: 'Gate Exit Operator', icon: 'departure_board' },
];

/** Steps a visit can be rejected at (filter options). */
export const REJECTION_STEPS = [
  { value: 'allocation', label: 'Bay Allocation' },
  { value: 'gate_entry', label: 'Gate Entry' },
  { value: 'weigh_in', label: 'Initial Weighment' },
  { value: 'bay', label: 'Bay (Material Rejected)' },
  { value: 'gate_exit', label: 'Gate Exit (Detained)' },
];

export const TRANSACTION_TYPES = {
  normal: 'Normal',
  no_allocation: 'No Allocation',
  no_weighment: 'No Weighment',
  courier: 'Courier',
};

const OPS = {
  registration: ['Anil Kumar', 'Deepa Joseph', 'Sreejith M'],
  allocation: ['Priya Menon', 'Arjun Das'],
  gate_entry: ['Rajan K', 'Shaji P', 'Noushad A'],
  weigh: ['Midhun Raj', 'Sabu Thomas'],
  bay: ['Vikram Nair', 'Anjali Menon', 'Rahul Iyer'],
  qr: ['Sanal P', 'Fathima S', 'Jithin K'],
  micro: ['Sneha K', 'Arun Raj', 'Divya M'],
  gate_exit: ['Babu V', 'Jomon George', 'Ratheesh R'],
};

// Operator IDs (same format as the user accounts: UWS-1042 = Vehicle Entry, GATE-501 …).
const OPERATOR_IDS = {
  'Anil Kumar': 'UWS-1042', 'Deepa Joseph': 'UWS-1043', 'Sreejith M': 'UWS-1044',
  'Priya Menon': 'BAY-201', 'Arjun Das': 'BAY-202',
  'Rajan K': 'GATE-501', 'Shaji P': 'GATE-502', 'Noushad A': 'GATE-503',
  'Midhun Raj': 'WBR-401', 'Sabu Thomas': 'WBR-403',
  'Vikram Nair': 'BOP-801', 'Anjali Menon': 'BOP-802', 'Rahul Iyer': 'BOP-803',
  'Sanal P': 'BQR-701', 'Fathima S': 'BQR-702', 'Jithin K': 'BQR-703',
  'Sneha K': 'MWO-851', 'Arun Raj': 'MWO-852', 'Divya M': 'MWO-853',
  'Babu V': 'EXIT-601', 'Jomon George': 'EXIT-602', 'Ratheesh R': 'EXIT-603',
};
export const operatorIdOf = (name) => OPERATOR_IDS[name] || '';

const ALLOCATION_REJECT = [
  'Bay Capacity Full',
  'Documentation / PO Mismatch',
  'Vehicle Safety / Inspection Failed',
  'Material / Quantity Discrepancy',
  'Driver Verification Failed',
  'Plant Hold / Slot Unavailable',
];
const GATE_ENTRY_REJECT = [
  'Missing / invalid gate pass',
  'Security check failed',
  'Suspicious transaction flagged',
  'Driver licence expired / not verified',
  'Vehicle fitness / PUC certificate expired',
];
const GATE_OVERRIDE = [
  'Emergency spare parts delivery approved by Plant Manager',
  'System sync delayed — physical gate pass verified with security',
  'Re-entry for documentation correction approved by Shift Supervisor',
];
const WEIGH_REJECT = [
  'Overloaded beyond permitted GVW',
  'Tare weight mismatch with previous records',
  'Container seal tampered / missing',
  'Weighment slip does not match the registration',
];
const BAY_QR_OVERRIDE = ['QR code damaged / unreadable', 'Driver lost the QR slip', 'QR scanner offline'];
const MICRO_ANOMALY = [
  'Items on the weighing platform were moved after the weight was captured',
  'Weighment altered — material added or removed during capture',
  'Person interfered with the items on the weighing platform',
  'Camera view blocked or covered during weighment',
  'Camera position changed — scene does not match the weighment',
];
const MATERIAL_REJECT = [
  'Quality check failed',
  'Damaged packaging / leakage',
  'Contaminated / foreign material',
  'Moisture / temperature out of spec',
  'Wrong material / mismatch',
  'Quantity shortage / discrepancy',
];
const EXIT_HOLD = [
  'Missing weighment slip',
  'Pending bay clearance',
  'Incomplete dispatch documentation',
  'Gate pass mismatch',
];
const WEIGH_OVERRIDE = [
  'Weighbridge camera offline — weight verified by the supervisor',
  'ANPR not read at the weighbridge — plate entered manually',
  'Load cell fault — weight captured manually from the indicator',
];
const EXIT_OVERRIDE = [
  'Slip printer down — weighment slip verified on the system',
  'Exit ANPR offline — plate verified physically by security',
  'Gate pass reprinted — exit allowed by the Security Head',
];
const SUPERVISORS = ['Suresh Menon (Shift Supervisor)', 'Lakshmi Nair (Plant Manager)', 'Ajay Varma (Security Head)'];
// Overridable checks: a trip in 'override' mode turns all of these on.
const OVERRIDE_KINDS = new Set(['plate', 'gateOverride', 'weighOverride', 'qr', 'exitOverride']);
const EXIT_DETAIN = [
  'Unverified vehicle / gate pass mismatch',
  'Suspicious transaction flagged',
  'Undeclared material found during exit check',
];
const PARTIES = ['Malabar Spice Farms', 'Erode Agro Traders', 'Idukki Cardamom Co-op', 'Wayanad Pepper Growers', 'Guntur Chilli Traders', 'Kerala Agro Exports', 'Nilgiri Estates', 'Salem Turmeric Mart'];
const CUSTOMERS = ['Spice World Exports', 'Olam Food Ingredients', 'ITC Foods Division', 'McCormick India', 'Everest Spices', 'Kancor Ingredients'];

// Tare range and maximum load (KG) by vehicle type.
const VEHICLE_WEIGHTS = {
  '20 ft Container': [14000, 16000, 18000],
  '40 ft Container': [18000, 21000, 26000],
  '10-Wheeler Truck': [9000, 11000, 15000],
  '12-Wheeler Truck': [11000, 13000, 20000],
  '14-Wheeler Truck': [13000, 15000, 25000],
  'LCV / Tempo': [2500, 3500, 3500],
  'Pickup Van': [1800, 2400, 1200],
  Tanker: [12000, 14000, 18000],
};

const DAY = 86400000;
const p2 = (n) => String(n).padStart(2, '0');
function localStamp(d) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
}
const MIN = 60000;

/**
 * @param base   { txnNumber, at, vehicleNumber, vehicleTypeLabel, operation }
 * @param forced optional settings taken from a real registration:
 *               { transactionType, operation, invoices, outcome, cutStage, trips }
 */
export function buildJourney(base, { now = Date.now(), forced = null, config = null } = {}) {
  // Plant Configuration rules used by the journey (bay dwell threshold, anomaly re-weighs, tolerance).
  const cfg = config || plantConfigService.getConfig();
  const dwellLimit = Number(cfg.bayDwellThresholdMinutes) || 90;
  const maxAnomalyRuns = Math.max(1, Number(cfg.maxAnomalyRuns) || 3);
  const rand = mulberry32(hashString(String(base.txnNumber)));
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
  const chance = (p) => rand() < p;
  const weighted = (list) => {
    const total = list.reduce((n, [, w]) => n + w, 0);
    let r = rand() * total;
    for (const [v, w] of list) {
      r -= w;
      if (r <= 0) return v;
    }
    return list[list.length - 1][0];
  };

  // ---------- scenario ----------
  const txType =
    forced?.transactionType && TRANSACTION_TYPES[forced.transactionType]
      ? forced.transactionType
      : weighted([['normal', 70], ['no_allocation', 16], ['no_weighment', 9], ['courier', 5]]);
  const operation = forced?.operation || base.operation || (chance(0.7) ? 'Unloading' : 'Loading');
  const isLoading = operation === 'Loading';
  const weighs = txType === 'normal' || txType === 'no_allocation';
  const hasBay = txType !== 'courier';

  let outcome = forced ? forced.outcome || 'IN_PLANT' : weighted([['EXITED', 74], ['REJECTED', 15], ['IN_PLANT', 11]]);
  // A visit (Visit ID) usually runs several trips: the first entry plus re-entries approved at
  // the exit gate, each with its own invoices and weighments. Courier / no-weighment visits
  // cannot re-enter, so they stay single.
  const singleOnly = txType === 'courier' || txType === 'no_weighment';
  let tripCount =
    forced?.trips ||
    (singleOnly
      ? 1
      : weighted([[1, 4], [2, 14], [3, 15], [4, 13], [5, 11], [6, 9], [7, 8], [8, 7], [9, 5], [10, 5]]));
  let rejectStage = null;
  if (outcome === 'REJECTED') {
    rejectStage =
      forced?.rejectStage ||
      weighted(
        [
          txType === 'normal' && ['allocation', 30],
          ['gate_entry', 20],
          weighs && ['weigh_in', 14],
          hasBay && ['bay', 28],
          ['gate_exit', 8],
        ].filter(Boolean)
      );
    // An allocation / gate rejection ends the visit before any re-entry would happen.
  }

  const vw = VEHICLE_WEIGHTS[base.vehicleTypeLabel] || VEHICLE_WEIGHTS['10-Wheeler Truck'];
  const tare = int(vw[0], vw[1]);
  const company = pick(INSIDE_COMPANIES);
  const party = isLoading ? pick(CUSTOMERS) : pick(PARTIES);
  const ocrMisread = (plate) => {
    const s = String(plate || '');
    if (!s) return s;
    const i = int(Math.max(0, s.length - 4), s.length - 1);
    const swap = { 0: '8', 8: 'B', 5: '6', 1: '7', 2: 'Z', 6: '5', 3: '8', 4: 'A', 7: '1', 9: '8', B: '8', D: '0', S: '5', Z: '2' };
    return `${s.slice(0, i)}${swap[s[i]] || '8'}${s.slice(i + 1)}`;
  };

  // ---------- invoices ----------
  let invoiceSeq = int(1000, 9999);
  const makeInvoices = (tripIndex) => {
    const forcedInv = tripIndex === 0 ? forced?.invoices : null;
    const multiBay = hasBay && chance(0.22);
    const maxLoad = vw[2];
    if (forcedInv?.length) {
      return forcedInv.map((inv) => {
        const bay = BAY_MASTER.find((b) => b.materials.includes(inv.materialName)) || pick(BAY_MASTER);
        const qty = Number(inv.quantity) || 0;
        const kg = inv.unit === 'MT' ? qty * 1000 : qty || int(2, 12) * 500;
        return {
          ...inv,
          invoiceNumber: getInvoiceNumber(inv) || `INV-2026-${int(1000, 9999)}`,
          poNumber: getInvoicePoNumber(inv) || `PO-2026-${int(40000, 79999)}`,
          outsideCompany: inv.outsideCompany || party,
          quantity: String(Math.min(kg, Math.round(maxLoad / tripCount))),
          unit: 'KG',
          bayId: bay.value,
          companyLabel: INSIDE_COMPANIES.find((c) => c.value === inv.insideCompany)?.label || company.label,
        };
      });
    }
    const bays = [...BAY_MASTER].sort(() => rand() - 0.5).slice(0, multiBay ? 2 : 1);
    return bays.map((bay) => {
      invoiceSeq += int(3, 40);
      const share = multiBay ? 0.5 : 1;
      const budget = maxLoad / tripCount;
      const kg = Math.round((int(Math.round(budget * 0.6), Math.round(budget * 0.95)) * share) / 10) * 10;
      return {
        id: `${base.txnNumber}-T${tripIndex + 1}-${bay.value}`,
        invoiceNumber: `INV-2026-${invoiceSeq}`,
        poNumber: `PO-2026-${int(40000, 79999)}`,
        materialName: pick(bay.materials),
        quantity: String(kg),
        unit: 'KG',
        insideCompany: company.value,
        companyLabel: company.label,
        outsideCompany: party,
        bayId: bay.value,
      };
    });
  };

  // ---------- step timeline (minutes from the start) ----------
  let t = 0;
  let stopped = false; // rejected before entering / detained: nothing after
  let escorted = false; // rejected inside the plant: straight to the exit gate
  let materialRejected = false;
  const trips = [];
  let anomalySeq = 0;

  // Every trip's invoices are known up front: the vehicle carries the whole load in.
  const tripInvoices = Array.from({ length: tripCount }, (_, i) => makeInvoices(i));
  const tripActual = tripInvoices.map((list, i) => {
    const d = list.reduce((n, inv) => n + Number(inv.quantity || 0), 0);
    const big = chance(0.16) && forced?.tripModes?.[i] !== 'normal';
    return Math.round((d * (1 + (big ? (rand() - 0.4) * 0.12 : (rand() - 0.5) * 0.01))) / 10) * 10;
  });
  // Weight of the vehicle on the weighbridge going into the next trip: the first initial
  // weighment, then each trip's final weighment.
  let scaleKg = isLoading ? tare : tare + tripActual.reduce((n, k) => n + k, 0);
  let lastWb = '';
  let lastSlip = '';

  for (let ti = 0; ti < tripCount && !stopped; ti += 1) {
    const lastTrip = ti === tripCount - 1;
    const tripLabel = `Trip ${ti + 1}`;
    const invoices = tripInvoices[ti];
    const declaredKg = invoices.reduce((n, inv) => n + Number(inv.quantity || 0), 0);
    const steps = [];
    const rejectHere = (key) => outcome === 'REJECTED' && lastTrip && rejectStage === key;
    materialRejected = false;
    escorted = false;
    // Per-trip mode: undefined = random, 'normal' = nothing happens, 'override' = every
    // override, [kinds] = exactly those events. The random draw is always consumed so other
    // trips stay the same.
    const mode = forced?.tripModes?.[ti];
    const flag = (kind, p) => {
      const r = chance(p);
      if (mode === undefined || mode === null) return r;
      if (mode === 'normal') return false;
      if (mode === 'override') return OVERRIDE_KINDS.has(kind);
      return Array.isArray(mode) && mode.includes(kind);
    };
    const supervisor = () => pick(SUPERVISORS);
    // Weighbridge override (real weighments only — a carried re-entry weight is not weighed).
    const weighOverride = (s, which) => {
      if (flag('weighOverride', 0.05)) {
        const reason = pick(WEIGH_OVERRIDE);
        const by = supervisor();
        s.details.push(['Override', `Yes — ${reason}`], ['Override Approved By', by]);
        anomaly(s, s.start + 1, {
          title: `Weighbridge override — ${which} weighment`,
          reason,
          severity: 'Medium',
          resolution: `Weight accepted by override — approved by ${by}`,
        });
      } else {
        s.details.push(['Override', 'No']);
      }
    };

    const step = (key, wait, dur, extra = {}) => {
      const start = t + wait;
      const s = {
        id: `${ti}-${key}-${steps.length}`,
        key,
        tripIndex: ti,
        tripLabel,
        ...STEP_META[key],
        state: 'done',
        start,
        end: start + dur,
        waitMin: steps.length || ti > 0 ? wait : 0,
        durMin: dur,
        operator: '',
        location: '',
        details: [],
        anomalies: [],
        attempts: [],
        note: '',
        ...extra,
      };
      s.operatorId = operatorIdOf(s.operator);
      t = s.end;
      steps.push(s);
      return s;
    };
    const skip = (key, note) =>
      steps.push({
        id: `${ti}-${key}-${steps.length}`,
        key,
        tripIndex: ti,
        tripLabel,
        ...STEP_META[key],
        state: 'skipped',
        note,
        details: [],
        anomalies: [],
        attempts: [],
      });
    const anomaly = (s, at, { role = s.role, title, reason, severity = 'Medium', resolution = '', capture = null }) => {
      if (mode === 'normal') return;
      anomalySeq += 1;
      s.anomalies.push({
        id: `ANM-${anomalySeq}`,
        stepKey: s.key,
        stepLabel: s.label,
        role,
        tripIndex: ti,
        tripLabel,
        at,
        title,
        reason,
        severity,
        resolution,
        capture,
      });
    };

    // 1. Registration / re-entry
    {
      const key = ti === 0 ? 'registration' : 'reentry';
      const s = step(key, ti === 0 ? 0 : int(25, 140), int(3, 9), {
        operator: pick(OPS.registration),
        location: 'Vehicle Entry Desk',
      });
      const plateFix = flag('plate', 0.09);
      const invoiceOcrFail = flag('invoiceOcr', 0.04);
      const photoRetake = flag('photo', 0.025);
      const plateReason = plateFix ? pick(MANUAL_OVERRIDE_REASONS.slice(0, 4)).label : '';
      const plateBy = plateFix ? supervisor() : '';
      const ocr = plateFix ? ocrMisread(base.vehicleNumber) : base.vehicleNumber;
      s.details.push(
        ['Entry Reason', operation],
        ['Transaction Type', TRANSACTION_TYPES[txType]],
        ['Driver', base.driverName || '—'],
        ['Invoices', String(invoices.length)],
        ['Declared Load', `${declaredKg.toLocaleString('en-IN')} KG`],
        ['Plate OCR (ANPR)', ocr],
        ['Plate Override', plateFix ? `Yes — corrected to ${base.vehicleNumber}` : 'No'],
        ['Plate Override Reason', plateFix ? plateReason : '—'],
        ['Plate Override Approved By', plateFix ? plateBy : '—'],
        ['Invoice OCR', invoiceOcrFail ? 'Failed — entered manually' : 'Read OK'],
        ['Driver Photo', photoRetake ? 'Retaken' : 'Captured']
      );
      if (plateFix) {
        anomaly(s, s.start + 1, {
          title: 'Number plate corrected manually',
          reason: `${plateReason} — ANPR read ${ocr}`,
          severity: 'Low',
          resolution: `Plate corrected — approved by ${plateBy}`,
        });
      }
      if (invoiceOcrFail) {
        anomaly(s, s.start + 2, {
          title: 'Invoice OCR failed',
          reason: 'Invoice image could not be read — details entered manually',
          severity: 'Low',
          resolution: 'Invoice details typed in and checked',
        });
      }
      if (photoRetake) {
        anomaly(s, s.start + 3, {
          title: 'Driver photo retaken',
          reason: 'Face not clear in the first capture',
          severity: 'Low',
          resolution: 'Second photo accepted',
        });
      }
      if (ti > 0) s.details.push(['Re-entry No', String(ti)]);
    }

    // 2. Bay allocation (normal transactions)
    let slotAt = null;
    if (txType !== 'normal') {
      skip('allocation', `Not required — ${TRANSACTION_TYPES[txType]} transaction`);
    } else {
      const s = step('allocation', int(3, 35), int(1, 4), { operator: pick(OPS.allocation), location: 'Bay Allocation Desk' });
      const bayLabel = invoices.map((inv) => inv.bayId).join(', ');
      if (rejectHere('allocation')) {
        const reason = chance(0.15) ? 'Others — vehicle type not suitable for the requested bay' : pick(ALLOCATION_REJECT);
        s.state = 'rejected';
        s.rejection = { reason, at: s.end };
        s.attempts.push({ label: 'Allocation rejected', at: s.end, result: 'REJECTED', detail: reason });
        s.details.push(['Requested Bay', bayLabel], ['Decision', 'Rejected']);
        stopped = true;
      } else {
        slotAt = s.end + int(15, 75);
        s.attempts.push({ label: 'Bay allotted', at: s.end, result: 'ALLOTTED', detail: bayLabel, slot: slotAt });
        let reallots = 0;
        const overdueRuns = flag('realloc', 0.45) ? (chance(0.45) ? 2 : 1) : 0;
        for (let r = 0; r < overdueRuns; r += 1) {
          const overdueAt = slotAt + 30;
          const reallotAt = overdueAt + int(5, 30);
          s.attempts.push({
            label: 'Slot overdue',
            at: overdueAt,
            result: 'SLOT OVERDUE',
            detail: bayLabel,
            note: 'Vehicle did not reach the gate within 30 minutes of the allotted slot',
          });
          slotAt = reallotAt + int(15, 45);
          s.attempts.push({ label: `Re-allotted (${r + 1})`, at: reallotAt, result: 'REALLOTTED', detail: bayLabel, slot: slotAt });
          s.end = reallotAt;
          reallots += 1;
        }
        t = s.end;
        s.durMin = s.end - s.start;
        s.details.push(['Allotted Bay', bayLabel], ['Slot', slotAt], ['Re-allotments', String(reallots)]);
      }
    }

    // 3. Gate entry
    if (stopped) {
      ['gate_entry', 'weigh_in', 'bay', 'weigh_out', 'gate_exit'].forEach((k) => skip(k, 'Not reached — rejected at Bay Allocation'));
    } else {
      const arrive = slotAt !== null ? Math.max(t + 2, slotAt + int(-12, chance(0.15) ? 35 : 10)) : t + int(5, 40);
      const s = step('gate_entry', arrive - t, int(2, 7), {
        operator: pick(OPS.gate_entry),
        location: chance(0.5) ? 'Main Gate 1' : 'Main Gate 2',
      });
      if (slotAt !== null) s.details.push(['Allotted Slot', slotAt]);
      s.details.push(['Gate ANPR', `Matched — ${base.vehicleNumber}`]);
      if (slotAt !== null && s.start > slotAt + 15) {
        anomaly(s, s.start, {
          title: 'Arrived after the allotted slot',
          reason: `Reached the gate ${s.start - slotAt} min after the slot time`,
          severity: 'Low',
          resolution: 'Allowed within the relaxation window',
        });
      }
      if (flag('gateAnpr', 0.06)) {
        const misread = ocrMisread(base.vehicleNumber);
        s.details[s.details.length - 1] = ['Gate ANPR', `Read ${misread} — verified manually`];
        anomaly(s, s.start + 1, {
          title: 'Plate mismatch at gate',
          reason: `Gate camera read ${misread} — differs from the registered plate`,
          severity: 'Medium',
          resolution: 'Security verified the plate physically',
        });
      }
      if (rejectHere('gate_entry')) {
        const reason = pick(GATE_ENTRY_REJECT);
        s.state = 'rejected';
        s.rejection = { reason, at: s.end };
        s.details.push(['Decision', 'Entry Rejected']);
        stopped = true;
        ['weigh_in', 'bay', 'weigh_out', 'gate_exit'].forEach((k) => skip(k, 'Not reached — rejected at Gate Entry'));
      } else {
        if (flag('gateOverride', 0.06)) {
          const reason = pick(GATE_OVERRIDE);
          const by = supervisor();
          anomaly(s, s.start + 2, {
            title: 'Entry override',
            reason,
            severity: 'Medium',
            resolution: `Entry allowed by override — approved by ${by}`,
          });
          s.details.push(['Override', `Yes — ${reason}`], ['Override Approved By', by], ['Decision', 'Entered (Override)']);
        } else {
          s.details.push(['Override', 'No'], ['Decision', 'Entered']);
        }
      }
    }

    // 4. First weighment
    let firstKg = null;
    let wbNo = '';
    let slipNo = '';
    if (!stopped) {
      if (!weighs) {
        skip('weigh_in', `Not required — ${TRANSACTION_TYPES[txType]} transaction`);
      } else if (ti > 0 && lastSlip) {
        // Re-entry: no new weighment — the initial weight is the previous trip's final weight.
        wbNo = lastWb;
        slipNo = `WS-${wbNo.slice(3)}-${int(10000, 99999)}`;
        firstKg = scaleKg;
        const s = step('weigh_in', int(1, 4), 1, { operator: 'Carried forward', location: `Weighbridge ${wbNo}` });
        s.carried = true;
        s.details.push(
          ['Weight Type', isLoading ? 'Gross (loaded so far)' : 'Gross (remaining load)'],
          ['Captured', `${firstKg.toLocaleString('en-IN')} KG`],
          ['Source', `Trip ${ti} final weighment (${lastSlip})`],
          ['Slip No', slipNo]
        );
        s.note = `Same weight as the Trip ${ti} final weighment — the vehicle is not weighed again on re-entry`;
        if (rejectHere('weigh_in')) {
          s.state = 'rejected';
          s.rejection = { reason: pick(WEIGH_REJECT), at: s.end };
          escorted = true;
        }
      } else {
        wbNo = chance(0.5) ? 'WB-01' : 'WB-02';
        slipNo = `WS-${wbNo.slice(3)}-${int(10000, 99999)}`;
        const s = step('weigh_in', int(4, 25), int(3, 9), { operator: pick(OPS.weigh), location: `Weighbridge ${wbNo}` });
        firstKg = scaleKg;
        s.details.push(
          ['Weight Type', isLoading ? 'Tare (empty)' : 'Gross (loaded)'],
          ['Captured', `${firstKg.toLocaleString('en-IN')} KG`],
          ['Slip No', slipNo],
          ['Weighbridge ANPR', `Matched — ${base.vehicleNumber}`]
        );
        if (flag('unstable', 0.06)) {
          const delta = int(40, 260);
          s.attempts.push({ label: 'Reading 1', at: s.start + 1, result: 'UNSTABLE', detail: `${(firstKg + delta).toLocaleString('en-IN')} KG` });
          s.attempts.push({ label: 'Reading 2', at: s.end, result: 'ACCEPTED', detail: `${firstKg.toLocaleString('en-IN')} KG` });
          anomaly(s, s.start + 1, {
            title: 'Unstable reading — re-weighed',
            reason: `First reading drifted by ${delta} KG`,
            severity: 'Low',
            resolution: 'Vehicle re-weighed after the scale settled',
          });
        }
        const inCabin = flag('cabin', 0.03);
        s.details.push(['Driver Out of Cabin', inCabin ? 'No — weight re-captured' : 'Verified']);
        if (inCabin) {
          anomaly(s, s.start + 2, {
            title: 'Driver in cabin during weighment',
            reason: 'Camera showed the driver inside the cabin while the weight was captured',
            severity: 'Medium',
            resolution: 'Driver stepped out and the weight was captured again',
          });
        }
        if (flag('platform', 0.03)) {
          anomaly(s, s.start + 1, {
            title: 'Vehicle not fully on the platform',
            reason: 'Rear axle outside the platform edge',
            severity: 'Medium',
            resolution: 'Vehicle repositioned and re-weighed',
          });
        }
        weighOverride(s, 'initial');
        if (rejectHere('weigh_in')) {
          const reason = pick(WEIGH_REJECT);
          s.state = 'rejected';
          s.rejection = { reason, at: s.end };
          escorted = true;
        }
      }
    }

    // 5. Bay operations (one per invoice bay)
    let unloaded = 0;
    let rejectedDeclared = 0;
    if (!stopped) {
      if (!hasBay) {
        skip('bay', 'Not required — Courier transaction (handed over at the gate)');
      } else if (escorted) {
        skip('bay', 'Not reached — rejected at Initial Weighment');
      } else {
        const actualLoad = tripActual[ti];
        invoices.forEach((inv, bi) => {
          if (materialRejected) {
            skip('bay', 'Not reached — material rejected at the previous bay');
            return;
          }
          const bay = BAY_MASTER.find((b) => b.value === inv.bayId) || BAY_MASTER[0];
          const s = step('bay', bi === 0 ? int(5, 25) : int(5, 15), 1, {
            operator: pick(OPS.bay),
            location: `${bay.code} — ${bay.name}`,
            label: invoices.length > 1 ? `Bay Operation ${bi + 1}` : 'Bay Operation',
          });
          const qrOverride = flag('qr', 0.07);
          const qr = {
            method: qrOverride ? 'Manual Override' : 'QR Scan',
            reason: qrOverride ? pick(BAY_QR_OVERRIDE) : '',
            at: s.start,
            operator: pick(OPS.qr),
            device: `QR-${bay.code}`,
            wrongBay: '',
            approvedBy: qrOverride ? supervisor() : '',
          };
          if (qrOverride) {
            anomaly(s, s.start, {
              role: 'Bay QR Scanner',
              title: 'QR scan overridden',
              reason: qr.reason,
              severity: 'Low',
              resolution: `Bay entry confirmed manually — approved by ${qr.approvedBy}`,
            });
          }
          if (flag('wrongBay', 0.03)) {
            anomaly(s, s.start, {
              role: 'Bay QR Scanner',
              title: 'Arrived at the wrong bay',
              reason: (qr.wrongBay = `Vehicle reported at ${pick(BAY_MASTER.filter((b) => b.value !== bay.value)).code} first`),
              severity: 'Medium',
              resolution: `Redirected to ${bay.code}`,
            });
          }
          const bayIn = s.start + int(1, 3);
          const share = invoices.length > 1 ? Number(inv.quantity) / declaredKg : 1;
          const bayLoad = Math.round(actualLoad * share);
          // Micro-weighment (unloading): the operator weighs the material lot by lot. A camera
          // anomaly stops the run — that run is kept as an "anomaly weighment" (not counted)
          // and the operator weighs again from the start.
          const doMicro = true;
          const microOperator = pick(OPS.micro);
          const CONTAINERS = [
            { value: 'hdpe_drum', label: 'HDPE Drum', weightKg: 9.5 },
            { value: 'jute_bag', label: 'Jute Bag', weightKg: 1.2 },
            { value: 'carton', label: 'Carton Box', weightKg: 2.5 },
            { value: 'ms_drum', label: 'MS Drum', weightKg: 18 },
          ];
          const PALLETS = [
            { value: 'wood_pallet', label: 'Wooden Pallet', weightKg: 22 },
            { value: 'plastic_pallet', label: 'Plastic Pallet', weightKg: 15 },
          ];
          const container = pick(CONTAINERS);
          const pallet = chance(0.5) ? pick(PALLETS) : null;
          const microWeight = (id, index, at, netKg, flag = null) => {
            const count = int(4, 20);
            const containers = [{ ...container, count }];
            const pallets = pallet ? [{ ...pallet, count: 1 }] : [];
            const tareKg = Math.round((container.weightKg * count + (pallet ? pallet.weightKg : 0)) * 10) / 10;
            return {
              id,
              n: index,
              index,
              at,
              netKg: Math.max(netKg, 0),
              tareKg,
              grossKg: Math.round((Math.max(netKg, 0) + tareKg) * 10) / 10,
              containers,
              pallets,
              status: flag ? 'ANOMALY' : 'OK',
              reason: flag || '',
            };
          };
          const micro = [];
          const anomalyRuns = [];
          const anomalyWeighments = [];
          let cursor = bayIn + int(3, 8);
          if (doMicro) {
            const n = int(3, 8);
            const lot = Math.round(bayLoad / n);
            // Anomaly runs first (each stopped at the flagged weight), then the counted run.
            const runs = flag('microAnomaly', 0.5) ? Math.min(int(1, 2), maxAnomalyRuns) : 0;
            for (let r = 0; r < runs; r += 1) {
              const stopAt = int(1, Math.min(3, n));
              const reason = pick(MICRO_ANOMALY);
              const weights = [];
              for (let k = 1; k <= stopAt; k += 1) {
                weights.push(microWeight(`${s.id}-A${r + 1}-W${k}`, k, cursor, Math.round(lot * (0.85 + rand() * 0.3)), k === stopAt ? reason : null));
                cursor += int(4, 10);
              }
              const flagged = weights[weights.length - 1];
              anomalyWeighments.push({ id: `${s.id}-A${r + 1}`, run: r + 1, anomalyIndex: stopAt, at: flagged.at, reason, weights });
              anomalyRuns.push({ run: r + 1, weightNo: stopAt, at: flagged.at, reason, grossKg: flagged.grossKg });
              anomaly(s, flagged.at, {
                role: 'Micro-Weighment Operator',
                title: `Anomaly weighment ${r + 1} — stopped at weight ${stopAt}`,
                reason,
                severity: r ? 'High' : 'Medium',
                resolution: 'Run discarded — weighed again from the start',
                capture: { plate: base.vehicleNumber, kg: flagged.grossKg, bay: bay.code },
              });
              cursor += int(3, 8);
            }
            let left = bayLoad;
            for (let k = 0; k < n; k += 1) {
              const part = k === n - 1 ? left : Math.round(lot * (0.85 + rand() * 0.3));
              left -= part;
              micro.push(microWeight(`${s.id}-W${k + 1}`, k + 1, cursor, part));
              cursor += int(4, 12);
            }
          } else {
            cursor += int(25, 90);
          }
          const bayOut = cursor + int(2, 6);
          s.end = bayOut;
          s.durMin = s.end - s.start;
          t = s.end;
          if (s.durMin > dwellLimit) {
            anomaly(s, s.start + dwellLimit, {
              title: 'Bay dwell time exceeded',
              reason: `Vehicle stayed ${s.durMin} min at ${bay.code} (threshold ${dwellLimit} min)`,
              severity: 'Low',
              resolution: 'Noted for the shift report',
            });
          }
          const rejectMat = rejectHere('bay') && bi === invoices.length - 1;
          if (rejectMat) {
            const reason = pick(MATERIAL_REJECT);
            s.state = 'rejected';
            s.rejection = { reason, at: bayOut - 1 };
            materialRejected = true;
            rejectedDeclared += Number(inv.quantity || 0);
          } else {
            unloaded += bayLoad;
          }
          s.bay = {
            bayId: bay.value,
            code: bay.code,
            name: bay.name,
            zone: bay.zone,
            invoiceNumber: inv.invoiceNumber,
            material: inv.materialName,
            qr,
            bayIn,
            bayOut,
            micro,
            anomalyRuns,
            loadKg: bayLoad,
            mode: isLoading ? 'Loading with micro-weighment' : 'Unloading with micro-weighment',
            anomalyWeighments,
            microOperator,
            microStation: `MW-${bay.code}`,
          };
          s.details.push(
            ['Bay', `${bay.code} — ${bay.name}`],
            ['Material', inv.materialName],
            ['Invoice', inv.invoiceNumber],
            ['QR Scan', qrOverride ? `Overridden — ${qr.reason}` : 'Scanned'],
            ['Micro-Weights', doMicro ? String(micro.length) : '—'],
            ['Anomaly Weighments', doMicro ? String(anomalyRuns.length) : '—'],
            ['Decision', rejectMat ? 'Material Rejected' : isLoading ? 'Loaded' : 'Unloaded']
          );
        });
      }
    }

    // 6. Second weighment
    if (!stopped) {
      if (!weighs) {
        skip('weigh_out', `Not required — ${TRANSACTION_TYPES[txType]} transaction`);
      } else if (escorted) {
        skip('weigh_out', 'Not reached — rejected at Initial Weighment');
      } else {
        const s = step('weigh_out', int(5, 22), int(3, 8), { operator: pick(OPS.weigh), location: `Weighbridge ${wbNo}` });
        const moved = unloaded;
        const secondKg = isLoading ? firstKg + moved : firstKg - moved;
        const net = Math.abs(firstKg - secondKg);
        const expected = declaredKg - rejectedDeclared;
        const variance = net - expected;
        const tolerance = invoiceToleranceKg(expected, cfg);
        scaleKg = secondKg;
        lastWb = wbNo;
        lastSlip = slipNo;
        s.weights = {
          wb: wbNo,
          firstType: ti > 0 ? 'Carried' : isLoading ? 'Tare' : 'Gross',
          firstKg,
          secondType: isLoading || !lastTrip || materialRejected ? 'Gross' : 'Tare',
          secondKg,
          netKg: net,
          declaredKg: expected,
          varianceKg: variance,
          toleranceKg: tolerance,
          ok: Math.abs(variance) <= tolerance,
          returned: materialRejected,
        };
        s.details.push(
          ['Slip No', slipNo],
          ['Weight Type', isLoading ? 'Gross (loaded)' : lastTrip && !materialRejected ? 'Tare (empty)' : 'Gross (load left for next trip)'],
          ['Captured', `${secondKg.toLocaleString('en-IN')} KG`],
          ['Net Weight', `${net.toLocaleString('en-IN')} KG`],
          ['Invoice Variance', `${variance > 0 ? '+' : ''}${variance.toLocaleString('en-IN')} KG`]
        );
        weighOverride(s, 'final');
        if (materialRejected) {
          s.note = rejectedDeclared >= declaredKg
            ? 'Material returned — vehicle weighed out with the rejected load'
            : 'Part of the load returned — the rejected invoice stayed on the vehicle';
        }
        if (!s.weights.ok) {
          anomaly(s, s.end, {
            title: 'Invoice weight variance',
            reason: `Net weight differs from the invoice by ${variance > 0 ? '+' : ''}${variance.toLocaleString('en-IN')} KG (tolerance ±${tolerance} KG)`,
            severity: Math.abs(variance) > tolerance * 3 ? 'High' : 'Medium',
            resolution: 'Variance recorded against the invoice',
          });
        }
      }
    }

    // 7. Gate exit
    if (!stopped) {
      const s = step('gate_exit', int(4, 20), int(2, 6), {
        operator: pick(OPS.gate_exit),
        location: chance(0.5) ? 'Exit Gate 1' : 'Exit Gate 2',
      });
      const tripStart = steps[0].start;
      if (s.end - tripStart > 300) {
        anomaly(s, s.start, {
          title: 'Suspicious transaction flag',
          reason: `Trip turnaround ${Math.round((s.end - tripStart) / 6) / 10} h exceeded the threshold`,
          severity: 'Medium',
          resolution: 'Checked by security before exit',
        });
      }
      if (rejectHere('gate_exit')) {
        const reason = pick(EXIT_DETAIN);
        s.state = 'rejected';
        s.rejection = { reason, at: s.end };
        s.details.push(['Exit ANPR', `Matched — ${base.vehicleNumber}`], ['Decision', 'Detained']);
        stopped = true;
      } else {
        if (flag('exitHold', 0.06)) {
          const hold = pick(EXIT_HOLD);
          const clearedAt = s.end + int(5, 25);
          s.attempts.push({ label: 'Exit check 1', at: s.start + 1, result: 'HELD', detail: hold });
          s.attempts.push({ label: 'Exit check 2', at: clearedAt, result: 'CLEARED', detail: 'Documents verified' });
          anomaly(s, s.start + 1, {
            title: 'Exit held',
            reason: hold,
            severity: 'Medium',
            resolution: `Cleared after ${clearedAt - s.start - 1} min`,
          });
          s.end = clearedAt;
          s.durMin = s.end - s.start;
          t = s.end;
        }
        const reentry = !lastTrip;
        s.details.push(
          ['Exit ANPR', `Matched — ${base.vehicleNumber}`],
          ['Weighment Slip', slipNo ? `Verified — ${slipNo}` : 'Not required']
        );
        if (flag('exitOverride', 0.05)) {
          const reason = pick(EXIT_OVERRIDE);
          const by = supervisor();
          s.details.push(['Override', `Yes — ${reason}`], ['Override Approved By', by]);
          anomaly(s, s.start + 1, {
            title: 'Exit override',
            reason,
            severity: 'Medium',
            resolution: `Exit allowed by override — approved by ${by}`,
          });
        } else {
          s.details.push(['Override', 'No']);
        }
        s.details.push(
          ['Decision', escorted ? 'Escorted Out' : materialRejected ? 'Exited (material returned)' : 'Exited'],
          ['Re-entry', reentry ? 'Approved' : 'No']
        );
        if (escorted) s.note = 'Vehicle escorted out after the rejection at the weighbridge';
        if (escorted || materialRejected) stopped = !reentry || outcome === 'REJECTED';
      }
    }

    trips.push({ index: ti, label: tripLabel, invoices, declaredKg, steps });
    if (outcome === 'REJECTED' && stopped) break;
  }

  // ---------- place on the clock ----------
  const all = trips.flatMap((tr) => tr.steps).filter((s) => s.state !== 'skipped');
  const totalMin = all.length ? Math.max(...all.map((s) => s.end)) : 0;

  let nowMin = Infinity;
  if (forced?.cutStage) {
    const lastTrip = trips[trips.length - 1];
    const order = ['registration', 'reentry', 'allocation', 'gate_entry', 'weigh_in', 'bay', 'weigh_out', 'gate_exit'];
    const from = order.indexOf(forced.cutStage);
    const target = lastTrip.steps.find((s) => s.state !== 'skipped' && order.indexOf(s.key) >= from);
    if (target) nowMin = target.key === 'bay' ? target.start + Math.max(4, Math.round(target.durMin / 2)) : target.start + 0.5;
    outcome = target ? 'IN_PLANT' : 'EXITED';
  } else if (outcome === 'IN_PLANT') {
    // Still in the plant: somewhere in the last trip, so the earlier trips are complete.
    const lastStart = trips[trips.length - 1].steps[0]?.start ?? 0;
    nowMin = Math.round(lastStart + (totalMin - lastStart) * (0.1 + rand() * 0.8));
  }

  let t0;
  if (nowMin !== Infinity) {
    t0 = now - nowMin * MIN;
  } else {
    t0 = new Date(base.at).getTime();
    if (Number.isNaN(t0)) t0 = now - 2 * DAY;
    if (t0 + totalMin * MIN > now) t0 = now - totalMin * MIN - int(10, 90) * MIN;
  }

  // Local timestamps without a zone ('2026-12-07T00:53:00'): formatDate / formatTime then show
  // the same local day and time, and new Date() reads them back as local time.
  const iso = (m) => localStamp(new Date(t0 + m * MIN));
  const keepTrips = [];
  trips.forEach((tr) => {
    const firstStart = tr.steps[0]?.start ?? 0;
    if (firstStart > nowMin) return; // a re-entry that has not started yet
    tr.steps.forEach((s) => {
      if (s.state === 'skipped') return;
      if (s.start > nowMin) {
        s.state = 'pending';
      } else if (s.end > nowMin) {
        s.state = 'in_progress';
        if (s.bay) {
          s.bay.micro = s.bay.micro.filter((w) => w.at <= nowMin);
          s.bay.anomalyRuns = s.bay.anomalyRuns.filter((r) => r.at <= nowMin);
          s.bay.anomalyWeighments = s.bay.anomalyWeighments.filter((g) => g.at <= nowMin);
          if (s.bay.bayOut > nowMin) s.bay.bayOut = null;
        }
        s.attempts = s.attempts.filter((a) => a.at <= nowMin);
      }
      s.anomalies = s.anomalies.filter((a) => a.at <= nowMin);
      if (s.state === 'pending') {
        s.anomalies = [];
        s.attempts = [];
        s.weights = undefined;
      }
    });
    keepTrips.push(tr);
  });

  // Convert minutes to timestamps.
  keepTrips.forEach((tr) =>
    tr.steps.forEach((s) => {
      if (s.state === 'skipped') return;
      const pending = s.state === 'pending';
      const running = s.state === 'in_progress';
      s.startedAt = pending ? null : iso(s.start);
      s.endedAt = pending || running ? null : iso(s.end);
      s.plannedAt = pending ? iso(s.start) : null;
      if (running) s.durMin = Math.max(1, Math.round(nowMin - s.start));
      if (pending) s.durMin = null;
      s.attempts = s.attempts.map((a) => ({
        ...a,
        at: iso(a.at),
        slot: a.slot !== undefined ? iso(a.slot) : null,
      }));
      s.details = s.details.map(([k, v]) => [k, typeof v === 'number' ? { at: iso(v) } : v]);
      s.anomalies = s.anomalies.map((a) => ({ ...a, at: iso(a.at) }));
      if (s.rejection) s.rejection = { ...s.rejection, at: iso(s.rejection.at) };
      if (s.bay) {
        s.bay = {
          ...s.bay,
          qr: { ...s.bay.qr, at: iso(s.bay.qr.at) },
          bayIn: iso(s.bay.bayIn),
          bayOut: s.bay.bayOut === null ? null : iso(s.bay.bayOut),
          micro: s.bay.micro.map((w) => ({ ...w, at: iso(w.at) })),
          anomalyRuns: s.bay.anomalyRuns.map((r) => ({ ...r, at: iso(r.at) })),
          anomalyWeighments: s.bay.anomalyWeighments.map((g) => ({ ...g, at: iso(g.at), weights: g.weights.map((w) => ({ ...w, at: iso(w.at) })) })),
        };
      }
      })
  );

  const steps = keepTrips.flatMap((tr) => tr.steps);
  const anomalies = steps.flatMap((s) => s.anomalies);
  const rejected = steps.find((s) => s.state === 'rejected');
  const active = steps.find((s) => s.state === 'in_progress' || s.state === 'pending');
  const lastDone = [...steps].reverse().find((s) => s.endedAt);

  let status;
  if (rejected && !active) status = 'REJECTED';
  else if (!active) status = 'EXITED';
  else {
    const inReentry = active.tripIndex > 0;
    const nowAt = now;
    switch (active.key) {
      case 'registration':
        status = 'REGISTERED';
        break;
      case 'reentry':
        status = 'RE-ENTRY';
        break;
      case 'allocation':
        status = inReentry ? 'RE-ENTRY' : 'AWAITING ALLOTMENT';
        break;
      case 'gate_entry': {
        const alloc = keepTrips[active.tripIndex].steps.find((s) => s.key === 'allocation' && s.state === 'done');
        const slot = alloc?.details.find(([k]) => k === 'Slot')?.[1]?.at;
        if (inReentry) status = 'RE-ENTRY';
        else if (!alloc) status = 'REGISTERED';
        else status = slot && nowAt > new Date(slot).getTime() + 30 * MIN ? 'SLOT OVERDUE' : 'ALLOTTED';
        break;
      }
      case 'weigh_in':
        status = 'PREMISES';
        break;
      case 'bay':
        status = active.state === 'in_progress' ? 'BAY IN' : 'PREMISES';
        break;
      case 'weigh_out':
        status = 'BAY OUT';
        break;
      default:
        status = 'COMPLETED';
    }
  }

  const startedAt = steps[0]?.startedAt || iso(0);
  const exitStep = [...steps].reverse().find((s) => s.key === 'gate_exit' && s.state === 'done');
  const endedAt = status === 'EXITED' ? exitStep?.endedAt : status === 'REJECTED' ? lastDone?.endedAt : null;
  const endMs = endedAt ? new Date(endedAt).getTime() : now;
  const tatMin = Math.max(0, Math.round((endMs - new Date(startedAt).getTime()) / MIN));
  const workMin = steps.reduce((n, s) => n + (s.state === 'done' || s.state === 'rejected' || s.state === 'in_progress' ? s.durMin || 0 : 0), 0);
  const weighments = steps.filter((s) => s.key === 'weigh_out' && s.weights).map((s) => ({ tripIndex: s.tripIndex, tripLabel: s.tripLabel, at: s.endedAt, ...s.weights }));
  const firstWeighments = steps.filter((s) => s.key === 'weigh_in' && s.startedAt);
  const bays = [...new Set(steps.filter((s) => s.bay).map((s) => s.bay.code))];
  const doneCount = steps.filter((s) => s.state === 'done').length;
  const applicable = steps.filter((s) => s.state !== 'skipped').length;
  const invoices = keepTrips.flatMap((tr) => tr.invoices.map((inv) => ({ ...inv, tripIndex: tr.index, tripLabel: tr.label })));

  return {
    transactionType: txType,
    transactionTypeLabel: TRANSACTION_TYPES[txType],
    operation,
    companyLabel: invoices[0]?.companyLabel || company.label,
    party: invoices[0]?.outsideCompany || party,
    trips: keepTrips,
    tripCount: keepTrips.length,
    reentryCount: keepTrips.length - 1,
    steps,
    anomalies,
    anomalyRoles: [...new Set(anomalies.map((a) => a.role))],
    status,
    outcome: status === 'EXITED' ? 'EXITED' : status === 'REJECTED' ? 'REJECTED' : 'IN PLANT',
    rejection: rejected
      ? {
          stepKey: rejected.key,
          stepLabel: rejected.key === 'bay' ? 'Bay (Material Rejected)' : rejected.key === 'gate_exit' ? 'Gate Exit (Detained)' : rejected.label,
          role: rejected.role,
          reason: rejected.rejection.reason,
          at: rejected.rejection.at,
          tripLabel: rejected.tripLabel,
          location: rejected.location,
          operator: rejected.operator,
        }
      : null,
    // Rejected at the bay or weighbridge, but the vehicle still left the plant.
    exitedAfterRejection: Boolean(rejected && exitStep && new Date(exitStep.endedAt) > new Date(rejected.rejection.at)),
    currentStep: active ? { key: active.key, label: active.label, state: active.state, tripLabel: active.tripLabel } : null,
    startedAt,
    endedAt: endedAt || null,
    tatMin,
    workMin,
    waitMin: Math.max(0, tatMin - workMin),
    invoices,
    declaredKg: invoices.reduce((n, inv) => n + Number(inv.quantity || 0), 0),
    netKg: weighments.reduce((n, w) => n + w.netKg, 0),
    weighments,
    firstWeighments: firstWeighments.length,
    microCount: steps.reduce((n, s) => n + (s.bay?.micro.length || 0), 0),
    bays,
    doneCount,
    applicableCount: applicable,
  };
}

/** Status the registration shows → journey settings for that visit. */
export function forcedFromRegistration(reg) {
  const status = String(reg.status || '').toUpperCase();
  const base = {
    transactionType: reg.transactionType === 'no_allotment' ? 'no_allocation' : reg.transactionType,
    operation: reg.entryReason === 'loading' ? 'Loading' : 'Unloading',
    invoices: (reg.invoices || []).filter((inv) => inv.materialName),
  };
  if (status === 'EXITED') return { ...base, outcome: 'EXITED' };
  if (status === 'REJECTED') return { ...base, outcome: 'REJECTED', rejectStage: base.transactionType === 'normal' ? 'allocation' : 'gate_entry', trips: 1 };
  if (status === 'COMPLETED') return { ...base, cutStage: 'gate_exit' };
  if (status === 'BAY OUT') return { ...base, cutStage: 'weigh_out' };
  if (status === 'BAY IN') return { ...base, cutStage: 'bay' };
  if (['PREMISES', 'SCANNED', 'SUSPICIOUS TRANSACTION', 'WEIGHMENT BRIDGE'].includes(status)) return { ...base, cutStage: 'weigh_in' };
  if (['ALLOTTED', 'REALLOTTED', 'SLOT OVERDUE'].includes(status)) return { ...base, cutStage: 'gate_entry' };
  if (status === 'RE-ENTRY') return { ...base, trips: (reg.reentryTimes?.length || 1) + 1, cutStage: 'gate_entry' };
  return { ...base, cutStage: 'allocation' };
}

/** '2h 05m' / '45m' */
export function formatDuration(min) {
  if (min === null || min === undefined || Number.isNaN(min)) return '—';
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m}m`;
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const r = m % 60;
  return d ? `${d}d ${h}h ${String(r).padStart(2, '0')}m` : `${h}h ${String(r).padStart(2, '0')}m`;
}
