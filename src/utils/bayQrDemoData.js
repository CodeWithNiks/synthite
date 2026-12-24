import { BAY_MASTER, INSIDE_COMPANIES, getInvoiceNumber, getInvoicePoNumber } from '../models/vehicleRegistrationModel';

// Bay QR scanner: fills any field a demo record is missing with stable, realistic
// values (same record → same values every scan). Stored data is not changed.

function hashOf(text) {
  let h = 0;
  for (const ch of String(text || '')) h = (h * 31 + ch.charCodeAt(0)) % 100000;
  return h;
}

function addMinutes(hhmm, minutes) {
  const [h, m] = String(hhmm || '08:00').split(':').map(Number);
  const total = ((h || 0) * 60 + (m || 0) + minutes + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function buildBayQrDetails(rec, wbRecord, currentInvoice) {
  if (!rec) return null;
  const seed = hashOf(rec.txnNumber || rec.id || rec.vehicleNumber);
  const tail = String(rec.txnNumber || rec.id || seed).replace(/^SYN-/, '').replace(/[^A-Z0-9-]/gi, '');
  const bay = BAY_MASTER[seed % BAY_MASTER.length];
  const noWeighment = rec.transactionType === 'no_weighment';

  const entryTime = rec.entryTime || addMinutes('07:30', (seed % 12) * 15);
  const firstWeightTime = noWeighment ? '' : rec.firstWeightTime || addMinutes(entryTime, 12 + (seed % 10));
  const slotTime = rec.allotment?.time || addMinutes(firstWeightTime || entryTime, 25 + (seed % 4) * 5);

  const allotment = {
    allocationId: rec.allotment?.allocationId || `ALC-${tail}`,
    bayId: rec.allotment?.bayId || bay.code,
    bayName: rec.allotment?.bayName || bay.label,
    date: rec.allotment?.date || todayIso(),
    time: slotTime,
    allottedAt: rec.allotment?.allottedAt || '',
  };

  const weightKg = noWeighment
    ? 0
    : wbRecord?.weightKg > 0
      ? Number(wbRecord.weightKg)
      : 13800 + ((seed * 673) % 14200);

  const weighment = {
    weightKg,
    firstWeightTime,
    terminalId: wbRecord?.terminalId || `KAD-01-WB0${(seed % 2) + 1}`,
    result: noWeighment ? 'EXEMPT' : wbRecord?.result || 'RECORDED',
  };

  const inv = currentInvoice || {};
  const materials = bay.materials?.length ? bay.materials : ['Raw Black Pepper'];
  const invoice = {
    ...inv,
    materialName: inv.materialName || materials[seed % materials.length],
    poNumber: getInvoicePoNumber({ id: rec.txnNumber, ...inv }),
    invoiceNumber: getInvoiceNumber({ id: rec.txnNumber, ...inv }),
    insideCompany: inv.insideCompany || INSIDE_COMPANIES[seed % INSIDE_COMPANIES.length].value,
    quantity: Number(inv.quantity) > 0 ? inv.quantity : Math.round((weightKg || 12000) * 0.62),
    unit: Number(inv.quantity) > 0 ? inv.unit : 'KG',
    weightTime: inv.weightTime || firstWeightTime,
  };

  return {
    entryTime,
    allotment,
    weighment,
    invoice,
    vehicleTypeLabel: rec.vehicleTypeLabel || 'Truck (10 Wheeler)',
    driverName: rec.driverName || 'Rajesh Kumar',
  };
}
