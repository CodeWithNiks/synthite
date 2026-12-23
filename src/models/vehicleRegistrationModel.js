export const ENTRY_REASONS = [
  { value: 'unloading', label: 'Unloading' },
  { value: 'loading', label: 'Loading' },
];

export const TRANSACTION_TYPES = [
  { value: 'normal', label: 'Normal' },
  { value: 'no_allocation', label: 'No Allocation' },
  { value: 'no_weighment', label: 'No Weighment' },
  { value: 'courier', label: 'Courier' },
];

export const VEHICLE_TYPES = [
  { value: '20ft_container', label: '20 ft Container' },
  { value: '40ft_container', label: '40 ft Container' },
  { value: '10_wheeler', label: '10-Wheeler Truck' },
  { value: '12_wheeler', label: '12-Wheeler Truck' },
  { value: 'lcv_tempo', label: 'LCV / Tempo' },
  { value: 'tanker', label: 'Tanker' },
  { value: 'trailer', label: 'Trailer' },
  { value: 'courier_van', label: 'Courier Van' },
  { value: 'other', label: 'Other' },
];

export const MANUAL_OVERRIDE_REASONS = [
  { value: 'damaged_plate', label: 'Damaged / Muddy Plate' },
  { value: 'poor_lighting', label: 'Poor Lighting / Glare' },
  { value: 'ai_misread', label: 'AI Misread Characters' },
  { value: 'temp_plate', label: 'Temporary / Paper Plate' },
  { value: 'other', label: 'Other' },
];

export const INSIDE_COMPANIES = [
  { value: 'synthite_ind', label: 'Synthite Industries Pvt Ltd' },
  { value: 'synthite_spice', label: 'Synthite Spice Extracts' },
  { value: 'synthite_bio', label: 'Synthite Bio-Ingredients' },
  { value: 'intergrow', label: 'Intergrow Brands Pvt Ltd' },
];

export const QUANTITY_UNITS = [
  { value: 'KG', label: 'KG' },
  { value: 'MT', label: 'MT' },
  { value: 'LTR', label: 'LTR' },
  { value: 'BOX', label: 'BOX' },
  { value: 'BAG', label: 'BAG' },
];

export const BAY_MASTER = [
  {
    value: 'BAY-01',
    label: 'Bay 01 — Spice Unloading',
    code: 'BAY-01',
    name: 'Spice Unloading Bay',
    zone: 'North Processing Wing',
    materials: ['Raw Black Pepper', 'Dried Turmeric Fingers', 'Dried Ginger', 'Nutmeg Whole'],
    microWeighment: false,
    status: 'ACTIVE',
  },
  {
    value: 'BAY-02',
    label: 'Bay 02 — Bulk Container',
    code: 'BAY-02',
    name: 'Bulk Container Bay',
    zone: 'Central Dispatch Yard',
    materials: ['Chilli Powder Bulk Pack', 'Paprika Oleoresin', 'Marigold Petals'],
    microWeighment: false,
    status: 'ACTIVE',
  },
  {
    value: 'BAY-03',
    label: 'Bay 03 — Oleoresin Dispatch',
    code: 'BAY-03',
    name: 'Oleoresin Dispatch Bay',
    zone: 'Extraction Block B',
    materials: ['Oleoresin Capsicum Drum', 'Turmeric Extract', 'Cardamom Oil'],
    microWeighment: true,
    status: 'ACTIVE',
  },
  {
    value: 'BAY-04',
    label: 'Bay 04 — Tanker & Solvent',
    code: 'BAY-04',
    name: 'Tanker & Solvent Bay',
    zone: 'Hazmat & Solvent Terminal',
    materials: ['Food Grade Hexane', 'Solvent Drum Lot'],
    microWeighment: false,
    status: 'ACTIVE',
  },
  {
    value: 'BAY-05',
    label: 'Bay 05 — Micro-Weighment Bay',
    code: 'BAY-05',
    name: 'Micro-Weighment Bay',
    zone: 'High-Precision QA Wing',
    materials: ['Curcumin Powder', 'Cardamom Oil', 'Turmeric Extract'],
    microWeighment: true,
    status: 'ACTIVE',
  },
  {
    value: 'BAY-06',
    label: 'Bay 06 — General Cargo',
    code: 'BAY-06',
    name: 'General Cargo Bay',
    zone: 'South Gate Dock',
    materials: ['Packaging Cartons', 'Palletized Spices', 'Dried Ginger'],
    microWeighment: false,
    status: 'ACTIVE',
  },
];

/** Deterministic demo PO number for seeded invoices that pre-date PO capture. */
export function deriveSeedPoNumber(seedKey) {
  const str = String(seedKey || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = (hash * 31 + str.charCodeAt(i)) % 90000;
  return `INV-2026-${String(10000 + hash).padStart(5, '0')}`;
}

/** PO number to display for an invoice ('' when none recorded). */
/** All PO numbers of a list of invoices, comma-separated ('—' if none). */
export function getPoNumbersLabel(invoices) {
  const list = (Array.isArray(invoices) ? invoices : [invoices])
    .map((i) => getInvoicePoNumber(i))
    .filter(Boolean);
  return list.length ? [...new Set(list)].join(', ') : '—';
}

export function getInvoicePoNumber(inv) {
  if (!inv) return '';
  if (inv.invoiceNumber) return inv.invoiceNumber;
  if (inv.poNumber) return inv.poNumber;
  // Seeded demo invoices pre-date invoice capture: derive a stable demo invoice number.
  const id = String(inv.id || '');
  if (id.toLowerCase().startsWith('inv-seed')) return deriveSeedPoNumber(id);
  const invNo = String(inv.invoiceNumber || '');
  if (/^INV-2026-\d+$/.test(invNo)) return deriveSeedPoNumber(invNo);
  return '';
}

export function createEmptyInvoice() {
  return {
    id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    poNumber: '',
    insideCompany: 'synthite_ind',
    outsideCompany: '',
    materialName: '',
    quantity: '',
    unit: 'KG',
    comment: '',
    billImageDataUrl: '',
    ocrProcessed: false,
  };
}

export function createInitialRegistration() {
  return {
    vehicle: {
      ocrCompleted: false,
      ocrPlateNumber: '',
      plateNumber: '',
      plateImageDataUrl: '',
      isManualEdit: false,
      manualReasonCode: '',
      manualReasonCustom: '',
      entryReason: 'unloading',
      transactionType: 'normal',
      vehicleType: '20ft_container',
      vehicleTypeCustom: '',
    },
    driver: {
      name: '',
      phone: '',
      licenseNumber: '',
      isLocalDriver: true,
      photoDataUrl: '',
      matchedPreviousVisit: false,
    },
    invoices: [createEmptyInvoice()],
  };
}
