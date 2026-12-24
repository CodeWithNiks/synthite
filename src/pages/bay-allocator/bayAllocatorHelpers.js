import { getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';

export const BAY_ALLOCATOR_STATUS_PILLS = {
  'AWAITING ALLOTMENT': 'bg-[#D97706] text-white border-[#D97706]',
  'SLOT OVERDUE': 'bg-[#EA580C] text-white border-[#EA580C]',
  ALLOTTED: 'bg-[#2563EB] text-white border-[#2563EB]',
  REALLOTTED: 'bg-[#7C3AED] text-white border-[#7C3AED]',
  ENTERED: 'bg-[#0D9488] text-white border-[#0D9488]',
  REJECTED: 'bg-[#DC2626] text-white border-[#DC2626]',
};

export const BAY_ALLOCATOR_STATUS_CARDS = [
  { status: 'AWAITING ALLOTMENT', icon: 'hourglass_top', bg: 'bg-[#D97706]', ring: 'ring-[#D97706]' },
  { status: 'SLOT OVERDUE', icon: 'timer_off', bg: 'bg-[#EA580C]', ring: 'ring-[#EA580C]' },
  { status: 'ALLOTTED', icon: 'event_available', bg: 'bg-[#2563EB]', ring: 'ring-[#2563EB]' },
  { status: 'REALLOTTED', icon: 'event_repeat', bg: 'bg-[#7C3AED]', ring: 'ring-[#7C3AED]' },
  { status: 'ENTERED', icon: 'login', bg: 'bg-[#0D9488]', ring: 'ring-[#0D9488]' },
  { status: 'REJECTED', icon: 'cancel', bg: 'bg-[#DC2626]', ring: 'ring-[#DC2626]' },
];

export const BAY_ALLOCATOR_STATUS_OPTIONS = BAY_ALLOCATOR_STATUS_CARDS.map((c) => ({
  value: c.status,
  label: c.status,
}));

const ENTERED_RAW_STATUSES = new Set([
  'ENTERED',
  'PREMISES',
  'BAY IN',
  'BAY OUT',
  'EXITED',
  'COMPLETED',
]);

export function getBayAllocatorStatus(rec, invoiceIndex = 0) {
  if (!rec) return 'AWAITING ALLOTMENT';
  if (rec.status === 'REJECTED') return 'REJECTED';
  if (rec.status === 'SLOT OVERDUE') return 'SLOT OVERDUE';
  if (rec.status === 'AWAITING ALLOTMENT' || rec.status === 'SCANNED') {
    return 'AWAITING ALLOTMENT';
  }
  if (ENTERED_RAW_STATUSES.has(rec.status)) {
    return 'ENTERED';
  }
  if (
    rec.status === 'REALLOTTED' ||
    rec.allotment?.reallotted ||
    (rec.status === 'RE-ENTRY' && rec.allotment) ||
    (invoiceIndex > 0 && rec.allotment && rec.status === 'REALLOTTED')
  ) {
    return 'REALLOTTED';
  }
  if (rec.allotment) return 'ALLOTTED';
  return 'AWAITING ALLOTMENT';
}

export function getAllottedId(rec, invoiceIndex = 0) {
  if (!rec) return '—';
  const txnSuffix = String(rec.txnNumber || rec.id || '').replace(/^(?:TXN|SYN)-\d+-/, '');
  return `ALT-${txnSuffix}-${String(invoiceIndex + 1).padStart(2, '0')}`;
}

export function getEntryTime(rec, activeInvoice) {
  if (!rec) return '—';
  return (
    activeInvoice?.entryTime ||
    activeInvoice?.scanTime ||
    rec.entryTime ||
    rec.firstScanTime ||
    (rec.registeredAt
      ? new Date(rec.registeredAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : '09:15')
  );
}

export function getAllocationHistory(rec, invoiceIndex = 0) {
  if (!rec) return [];
  const allocatorStatus = getBayAllocatorStatus(rec, invoiceIndex);
  const allottedId = getAllottedId(rec, invoiceIndex, allocatorStatus);

  if (Array.isArray(rec.allocationHistory) && rec.allocationHistory.length > 0) {
    return rec.allocationHistory.map((item, idx) => ({
      ...item,
      allottedId: item.allottedId || allottedId,
      id: item.id || `hist-${idx}`,
    }));
  }

  if (!rec.allotment && allocatorStatus !== 'REJECTED') return [];

  const baseTimestamp = rec.allotment?.allottedAt || rec.registeredAt || new Date().toISOString();
  const baseMs = new Date(baseTimestamp).getTime();
  const isoOffset = (mins) => new Date(baseMs + mins * 60000).toISOString();
  const recordNum = parseInt(String(rec.id || '').replace(/\D/g, ''), 10) || 0;

  const history = [];

  if (rec.allotment) {
    const initialBay = rec.allotment.bayName || 'Bay 01 — Spice Unloading';
    const initialTime = rec.allotment.time || '09:30';

    history.push({
      id: 'hist-initial',
      allottedId,
      action: 'Allotted',
      status: 'ALLOTTED',
      bayId: rec.allotment.bayId,
      bayName: initialBay,
      date: rec.allotment.date,
      time: initialTime,
      specialWeighment: Boolean(rec.allotment.specialWeighment),
      timestamp: isoOffset(0),
      actor: 'Bay Allocator',
      note: 'Initial bay & slot allotment',
    });

    if (allocatorStatus === 'ALLOTTED' && recordNum % 2 === 0) {
      history.push({
        id: 'hist-update-allot',
        allottedId,
        action: 'Update Allocation',
        status: 'ALLOTTED',
        bayId: rec.allotment.bayId,
        bayName: initialBay,
        date: rec.allotment.date,
        time: initialTime,
        specialWeighment: Boolean(rec.allotment.specialWeighment),
        timestamp: isoOffset(25),
        actor: 'Bay Allocator',
        note: `Updated allocation slot time to ${initialTime}`,
      });
    }
  }

  if (allocatorStatus === 'SLOT OVERDUE' || allocatorStatus === 'REALLOTTED') {
    history.push({
      id: 'hist-overdue',
      allottedId,
      action: 'Slot Overdue',
      status: 'SLOT OVERDUE',
      bayId: rec.allotment?.bayId,
      bayName: rec.allotment?.bayName,
      date: rec.allotment?.date,
      time: rec.allotment?.time,
      specialWeighment: Boolean(rec.allotment?.specialWeighment),
      timestamp: isoOffset(45),
      actor: 'System',
      note: 'Vehicle missed the allotted bay slot window',
    });
  }

  if (allocatorStatus === 'REALLOTTED') {
    history.push({
      id: 'hist-reallotted',
      allottedId,
      action: 'Reallotted',
      status: 'REALLOTTED',
      bayId: rec.allotment?.bayId,
      bayName: rec.allotment?.bayName,
      date: rec.allotment?.date,
      time: rec.allotment?.time,
      specialWeighment: Boolean(rec.allotment?.specialWeighment),
      timestamp: isoOffset(65),
      actor: 'Bay Allocator',
      note: 'Re-allotted new bay & slot after slot overdue',
    });

    if (recordNum % 2 === 0) {
      history.push({
        id: 'hist-update-reallot',
        allottedId,
        action: 'Update Reallocation',
        status: 'REALLOTTED',
        bayId: rec.allotment?.bayId,
        bayName: rec.allotment?.bayName,
        date: rec.allotment?.date,
        time: rec.allotment?.time,
        specialWeighment: Boolean(rec.allotment?.specialWeighment),
        timestamp: isoOffset(85),
        actor: 'Bay Allocator',
        note: `Updated re-allocated slot details (${rec.allotment?.bayName})`,
      });
    }
  }

  if (allocatorStatus === 'ENTERED') {
    history.push({
      id: 'hist-entered',
      allottedId,
      action: 'Entered',
      status: 'ENTERED',
      bayId: rec.allotment?.bayId,
      bayName: rec.allotment?.bayName,
      date: rec.allotment?.date,
      time: rec.entryTime || rec.allotment?.time,
      specialWeighment: Boolean(rec.allotment?.specialWeighment),
      timestamp: isoOffset(90),
      actor: 'Gate Entry',
      note: 'Vehicle entered premises against allotted slot',
    });
  }

  if (allocatorStatus === 'REJECTED') {
    history.push({
      id: 'hist-rejected',
      allottedId,
      action: 'Rejected',
      status: 'REJECTED',
      bayId: rec.allotment?.bayId || '—',
      bayName: rec.allotment?.bayName || '—',
      date: rec.allotment?.date || rec.registeredDate,
      time: rec.allotment?.time || '—',
      specialWeighment: false,
      timestamp: rec.rejectedAt || isoOffset(30),
      actor: 'Bay Allocator',
      note: rec.rejectionReason || 'Rejected by Bay Allocator',
    });
  }

  return history;
}

export function expandBayAllocatorEntries(records) {
  const rows = [];
  records.forEach((rec) => {
    const rawInvoices = Array.isArray(rec.invoices) && rec.invoices.length > 0 ? rec.invoices : [null];
    rawInvoices.forEach((inv, idx) => {
      const allocatorStatus = getBayAllocatorStatus(rec, idx);
      const allottedId = getAllottedId(rec, idx, allocatorStatus);
      const entryTime = getEntryTime(rec, inv);
      const poNumber = inv ? getInvoicePoNumber(inv) || '—' : '—';
      const invoiceNumber = inv ? getInvoiceNumber(inv) || '—' : '—';
      rows.push({
        ...rec,
        rowKey: `${rec.id}-inv-${idx}`,
        invoiceIndex: idx,
        invoice: inv,
        allocatorStatus,
        allottedId,
        entryTime,
        poNumber,
        invoiceNumber,
      });
    });
  });
  return rows;
}
