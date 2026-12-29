import { deriveSeedInvoiceNumber, deriveSeedPoNumber } from '../models/vehicleRegistrationModel';
import { getDemoBayEntries } from '../utils/demoBayOperations';

const BAY_OPS_HISTORY_KEY = 'synthite_uws_bay_ops_history_v3';

// PO number and invoice number are separate fields; older records get stable demo values.
function withInvoiceRefs(item) {
  const key = item.id || item.txnNumber || '';
  return {
    ...item,
    poNumber: item.poNumber && item.poNumber !== '—' ? item.poNumber : deriveSeedPoNumber(key),
    invoiceNumber:
      item.invoiceNumber && item.invoiceNumber !== '—' ? item.invoiceNumber : deriveSeedInvoiceNumber(key),
  };
}

// Bay entries have only two statuses: BAY IN (vehicle at the bay) or BAY OUT (left the bay).
// Legacy COMPLETED / REJECTED records become BAY OUT; rejected ones keep productRejected.
export function normalizeBayStatus(item) {
  if (item.bayStatus === 'BAY IN') return item;
  const wasRejected = item.bayStatus === 'REJECTED' || item.productRejected;
  return {
    ...item,
    bayStatus: 'BAY OUT',
    productRejected: Boolean(wasRejected),
    bayOutAt: item.bayOutAt || item.enteredAt,
  };
}

/** Normal Bay vs Special Micro-weighment label for a bay entry. */
export function getBayTypeLabel(item) {
  return item?.specialMicroWeighment ? 'Special Micro-weighment' : 'Normal Bay';
}

function seedBayOpsHistory() {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'BAYENT-1001',
      txnNumber: 'SYN-2026-1001',
      vehicleNumber: 'KL07CX4821',
      vehicleTypeLabel: '20 ft Container',
      bayId: 'BAY-01',
      bayName: 'Bay 01 — Spice Unloading',
      operationType: 'unloading',
      specialMicroWeighment: true,
      entryMethod: 'QR',
      bayStatus: 'BAY IN',
      enteredAt: `${today}T09:15:00.000Z`,
      operatorName: 'Vikram Nair',
      driverName: 'Rajesh Kumar',
      driverPhone: '9847011223',
      poNumber: 'PO-2026-48204',
      materialName: 'Chilli Powder Bulk',
    },
    {
      id: 'BAYENT-1002',
      txnNumber: 'SYN-2026-1008',
      vehicleNumber: 'KL07AK1010',
      vehicleTypeLabel: '20 ft Container',
      bayId: 'BAY-01',
      bayName: 'Bay 01 — Spice Unloading',
      operationType: 'unloading',
      specialMicroWeighment: false,
      entryMethod: 'VEHICLE_NUMBER',
      bayStatus: 'COMPLETED',
      enteredAt: `${today}T08:40:00.000Z`,
      operatorName: 'Vikram Nair',
      driverName: 'Suresh Babu',
      driverPhone: '9847123456',
      poNumber: 'PO-2026-41008',
      materialName: 'Dried Ginger',
    },
    {
      id: 'BAYENT-1003',
      txnNumber: 'SYN-2026-1014',
      vehicleNumber: 'TN45BC1016',
      vehicleTypeLabel: '40 ft Container',
      bayId: 'BAY-01',
      bayName: 'Bay 01 — Spice Unloading',
      operationType: 'loading',
      specialMicroWeighment: false,
      entryMethod: 'VEHICLE_NUMBER',
      bayStatus: 'REJECTED',
      rejectionReason: 'Wrong bay allotment',
      enteredAt: `${today}T08:05:00.000Z`,
      operatorName: 'Vikram Nair',
      driverName: 'Karthik Raja',
      driverPhone: '9442556677',
      poNumber: 'PO-2026-71014',
      materialName: 'Nutmeg Whole',
    },
    ...getDemoBayEntries(),
  ];
}

export const bayOpsHistoryService = {
  getAll(bayId) {
    try {
      localStorage.removeItem('synthite_uws_bay_ops_history_v1');
      localStorage.removeItem('synthite_uws_bay_ops_history_v2');
    } catch {
      // ignore
    }
    let list;
    try {
      const raw = localStorage.getItem(BAY_OPS_HISTORY_KEY);
      list = raw ? JSON.parse(raw) : null;
    } catch {
      list = null;
    }
    if (!Array.isArray(list) || list.length === 0) {
      list = seedBayOpsHistory();
      try {
        localStorage.setItem(BAY_OPS_HISTORY_KEY, JSON.stringify(list));
      } catch {
        // Ignore storage quota errors
      }
    }
    list = list.map((item) => normalizeBayStatus(withInvoiceRefs(item)));
    if (!bayId) return list;
    // Same bay whatever the id format (Bay 01 / BAY-01 / BAY-001)
    const num = (v) => { const m = String(v || '').match(/(\d+)/); return m ? Number(m[1]) : null; };
    return list.filter((item) => num(item.bayId) !== null && num(item.bayId) === num(bayId));
  },

  getById(id) {
    return this.getAll().find((item) => item.id === id) || null;
  },

  addEntry(entry) {
    const all = this.getAll();
    const nextNum = 1001 + all.length;
    const record = {
      id: `BAYENT-${nextNum}`,
      enteredAt: new Date().toISOString(),
      ...entry,
    };
    const updated = [record, ...all];
    try {
      localStorage.setItem(BAY_OPS_HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    return record;
  },

  /** Merges a patch into one bay entry and persists the whole list. */
  updateEntry(id, patch) {
    const updated = this.getAll().map((item) => (item.id === id ? { ...item, ...patch } : item));
    try {
      localStorage.setItem(BAY_OPS_HISTORY_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    return updated.find((item) => item.id === id) || null;
  },
};
