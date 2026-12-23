const BAY_OPS_HISTORY_KEY = 'synthite_uws_bay_ops_history_v1';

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
  ];
}

export const bayOpsHistoryService = {
  getAll(bayId) {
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
    if (!bayId) return list;
    return list.filter((item) => item.bayId === bayId);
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
};
