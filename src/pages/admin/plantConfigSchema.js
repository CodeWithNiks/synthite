/**
 * Plant Configuration — one section per operator, built from what each operator's screens do.
 *
 * Field shape:
 *   { key, label, help, type: 'toggle' }
 *   { key, label, help, type: 'number', unit, min, max, step }
 * Defaults live in plantConfigService (DEFAULT_CONFIG); keys here must exist there.
 */
export const OPERATOR_CONFIG = [
  {
    key: 'vehicle_entry',
    title: 'Vehicle Entry Operator',
    icon: 'directions_car',
    pages: ['Vehicle Registration', 'Re-entry', 'Vehicle Listing & Details'],
    fields: [
      { key: 'anprEnabled', type: 'toggle', label: 'ANPR Plate Reading', help: 'Read the number plate from the camera at registration.' },
      { key: 'plateOverrideFingerprint', type: 'toggle', label: 'Fingerprint for Plate Override', help: 'Supervisor fingerprint is needed to correct the ANPR plate.' },
      { key: 'invoiceOcrEnabled', type: 'toggle', label: 'Invoice OCR', help: 'Read PO and invoice numbers from the invoice image.' },
      { key: 'driverPhotoRequired', type: 'toggle', label: 'Driver Photo Required', help: 'Block registration until the driver photo is captured.' },
      { key: 'maxInvoicesPerVehicle', type: 'number', unit: 'invoices', min: 1, max: 50, step: 1, label: 'Max Invoices per Vehicle', help: 'Most invoices one registration can carry.' },
      { key: 'allowCourierMultipleInvoices', type: 'toggle', label: 'Courier: Multiple Invoices', help: 'Allow more than one invoice for courier entries.' },
    ],
  },
  {
    key: 'bay_allocator',
    title: 'Bay Allocator',
    icon: 'event_available',
    pages: ['Awaiting Allotment', 'Slot Overdue', 'Vehicle Listing & Details', 'Bay Calendar', 'Bay Master'],
    fields: [
      { key: 'allocatedRelaxationMinutes', type: 'number', unit: 'min', min: 0, max: 240, step: 1, label: 'Allocated Relaxation Time', help: 'Grace time after the slot before the vehicle is marked Slot Overdue.' },
      { key: 'defaultSlotDurationMinutes', type: 'number', unit: 'min', min: 5, max: 480, step: 5, label: 'Default Slot Duration', help: 'Length of one bay slot on the calendar.' },
      { key: 'maxReallotments', type: 'number', unit: 'times', min: 0, max: 10, step: 1, label: 'Max Re-allotments', help: 'How often a Slot Overdue vehicle can be re-allotted.' },
      { key: 'autoSlotOverdue', type: 'toggle', label: 'Auto-mark Slot Overdue', help: 'Move vehicles to Slot Overdue when the relaxation time passes.' },
      { key: 'allocationRejectReasonRequired', type: 'toggle', label: 'Reason Required to Reject', help: 'Allocator must pick a reason when rejecting an allocation.' },
    ],
  },
  {
    key: 'parking_tv',
    title: 'Parking Bay TV',
    icon: 'tv',
    pages: ['Parking Bay Display'],
    fields: [
      { key: 'parkingDisplayRefreshSeconds', type: 'number', unit: 'sec', min: 1, max: 60, step: 1, label: 'Data Refresh Interval', help: 'How often the display reloads allotments.' },
      { key: 'parkingDisplayPageSeconds', type: 'number', unit: 'sec', min: 3, max: 120, step: 1, label: 'Page Rotation Interval', help: 'Time each page of vehicles stays on screen.' },
      { key: 'parkingDisplayRowsPerPage', type: 'number', unit: 'rows', min: 3, max: 20, step: 1, label: 'Rows per Page', help: 'Vehicles shown on one page of the display.' },
    ],
  },
  {
    key: 'gate_entry',
    title: 'Gate Entry Operator',
    icon: 'how_to_reg',
    pages: ['Entry Terminal', 'Gate Entry History & Details'],
    fields: [
      { key: 'gateEntryAnprMatch', type: 'toggle', label: 'ANPR Must Match Registration', help: 'Flag a mismatch when the gate camera plate differs from the registration.' },
      { key: 'gateEntryOverrideAllowed', type: 'toggle', label: 'Entry Override Allowed', help: 'Allow entry of a blocked vehicle with a reason and fingerprint.' },
      { key: 'blockSlotOverdueAtEntry', type: 'toggle', label: 'Block Slot Overdue Vehicles', help: 'Stop vehicles whose slot is overdue at the gate.' },
      { key: 'blockUnregisteredAtEntry', type: 'toggle', label: 'Block Unregistered Vehicles', help: 'Stop vehicles without a registration (Visit ID).' },
    ],
  },
  {
    key: 'weighbridge',
    title: 'Weighbridge Operator',
    icon: 'scale',
    pages: ['Weighment Terminal', 'Weighbridge Records & Details'],
    fields: [
      { key: 'weighmentWaitingMinutes', type: 'number', unit: 'min', min: 0, max: 30, step: 0.01, label: 'Weighment Waiting Time', help: 'Wait for the vehicle to settle on the platform (decimals allowed: 0.08 ≈ 5s).' },
      { key: 'weighmentStabilisingMinutes', type: 'number', unit: 'min', min: 0, max: 30, step: 0.01, label: 'Weighment Stabilising Time', help: 'Reading must stay steady this long before capture.' },
      { key: 'invoiceVariancePercent', type: 'number', unit: '%', min: 0, max: 20, step: 0.1, label: 'Invoice Variance Tolerance', help: 'Net weight may differ from the invoice by this percentage.' },
      { key: 'invoiceVarianceMinKg', type: 'number', unit: 'KG', min: 0, max: 5000, step: 10, label: 'Minimum Variance Allowance', help: 'Smallest allowed difference, used when the percentage is lower.' },
      { key: 'tareValidityDays', type: 'number', unit: 'days', min: 0, max: 365, step: 1, label: 'Stored Tare Validity', help: 'How long a stored tare weight can be reused (0 = always weigh).' },
      { key: 'driverOutOfCabinCheck', type: 'toggle', label: 'Driver Out-of-Cabin Check', help: 'Camera check that the driver is off the platform during weighment.' },
    ],
  },
  {
    key: 'bay_qr',
    title: 'Bay QR Scanner',
    icon: 'qr_code_scanner',
    pages: ['Bay QR Terminal'],
    fields: [
      { key: 'bayQrOverrideAllowed', type: 'toggle', label: 'Manual Override Allowed', help: 'Allow bay entry without a QR scan, with a reason.' },
      { key: 'wrongBayAlert', type: 'toggle', label: 'Wrong Bay Alert', help: 'Warn when a vehicle scans at a bay it was not allotted.' },
    ],
  },
  {
    key: 'bay_operator',
    title: 'Bay Operator',
    icon: 'garage',
    pages: ['Bay In Terminal', 'Bay Entry Records', 'Micro-Weighment Records & Details'],
    fields: [
      { key: 'bayDwellThresholdMinutes', type: 'number', unit: 'min', min: 10, max: 600, step: 5, label: 'Bay Dwell Time Threshold', help: 'Flag vehicles that stay at a bay longer than this.' },
      { key: 'materialRejectReasonRequired', type: 'toggle', label: 'Reason Required to Reject Material', help: 'Operator must give a reason for Reject Material.' },
      { key: 'bayInRequiresQr', type: 'toggle', label: 'Bay In Needs QR Scan', help: 'Bay In is allowed only after the bay QR scan.' },
      { key: 'loadingEntriesAllowed', type: 'toggle', label: 'Loading Entries at Bays', help: 'Allow loading operations (not only unloading) at bays.' },
    ],
  },
  {
    key: 'micro_weighment',
    title: 'Microweighment Operator',
    icon: 'monitor_weight',
    pages: ['Weighment Terminal', 'Bay Monitoring'],
    fields: [
      { key: 'microWeighmentEnabled', type: 'toggle', label: 'Micro-Weighment Enabled', help: 'Capture item-by-item weights at micro-weighment bays.' },
      { key: 'anomalyDetectionEnabled', type: 'toggle', label: 'Camera Anomaly Detection', help: 'Detect moved items, interference or a blocked camera during capture.' },
      { key: 'maxAnomalyRuns', type: 'number', unit: 'runs', min: 1, max: 10, step: 1, label: 'Max Anomaly Weighments', help: 'Re-weighs allowed per vehicle before supervisor review.' },
      { key: 'monitoringRefreshSeconds', type: 'number', unit: 'sec', min: 1, max: 60, step: 1, label: 'Monitoring Refresh Interval', help: 'How often the monitoring screen updates.' },
    ],
  },
  {
    key: 'gate_exit',
    title: 'Gate Exit Operator',
    icon: 'departure_board',
    pages: ['Exit Terminal', 'Gate Exit History & Details'],
    fields: [
      { key: 'suspiciousTxnFlagMinutes', type: 'number', unit: 'min', min: 0, max: 1440, step: 5, label: 'Suspicious Transaction Flag Time', help: 'Flag a visit that stays in the plant longer than this.' },
      { key: 'maxReentriesPerVisit', type: 'number', unit: 'times', min: 0, max: 20, step: 1, label: 'Max Re-entries per Visit', help: 'How many re-entries one Visit ID can be approved for.' },
      { key: 'reentryApprovalAtExit', type: 'toggle', label: 'Re-entry Approval at Exit', help: 'Exit operator can approve the vehicle to re-enter.' },
      { key: 'exitOverrideAllowed', type: 'toggle', label: 'Exit Override Allowed', help: 'Allow exit of a held vehicle with a reason and fingerprint.' },
      { key: 'weighmentSlipRequiredAtExit', type: 'toggle', label: 'Weighment Slip Required', help: 'Hold vehicles at exit until the weighment is complete.' },
    ],
  },
];

/** Display value for a field: '15 min', 'ON' / 'OFF'. */
export function fieldDisplay(field, value) {
  if (field.type === 'toggle') return value ? 'ON' : 'OFF';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const label = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
  if (field.unit === 'min' && !Number.isInteger(n)) return `${label} min (${Math.round(n * 60)}s)`;
  return `${label} ${field.unit}`;
}
