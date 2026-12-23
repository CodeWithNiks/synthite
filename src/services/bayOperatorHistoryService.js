import {
  createCroppedPlateDataUrl,
  createMockDriverPhoto,
  createPlateCanvasDataUrl,
  vehicleRegistrationService,
} from './vehicleRegistrationService';

const BAY_OP_HISTORY_KEY = 'synthite_uws_bay_op_history_v4';

function makeMicroSnapshot(plate, weightKg, timestamp, anomaly = false) {
  const safeWeight = Number(weightKg || 0).toFixed(2);
  const stroke = anomaly ? '#EF4444' : '#22C55E';
  const badgeBg = anomaly ? '#EF4444' : '#22C55E';
  const badgeText = anomaly ? '#FFFFFF' : '#052E16';
  const label = anomaly ? 'ANOMALY DETECTED' : 'MICRO-SCREEN OK';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="#0F172A"/>
    <rect x="20" y="20" width="600" height="320" fill="#1E293B" stroke="#334155" stroke-width="2"/>
    <rect x="170" y="130" width="300" height="145" fill="#334155" stroke="${stroke}" stroke-width="3"/>
    <rect x="210" y="155" width="90" height="100" fill="#0F3D7A" stroke="#60A5FA" stroke-width="2"/>
    <rect x="315" y="175" width="115" height="80" fill="#B45309" stroke="#FACC15" stroke-width="2"/>
    <rect x="170" y="275" width="300" height="16" fill="#475569"/>
    <text x="36" y="48" fill="#60A5FA" font-family="monospace" font-size="14" font-weight="bold">CAM-BAY-02 • ${plate}</text>
    <text x="604" y="48" fill="#94A3B8" font-family="monospace" font-size="13" text-anchor="end">${timestamp}</text>
    <rect x="170" y="96" width="185" height="28" fill="${badgeBg}"/>
    <text x="180" y="115" fill="${badgeText}" font-family="monospace" font-size="12" font-weight="bold">${label}</text>
    <text x="320" y="320" fill="#CBD5E1" font-family="monospace" font-size="12" text-anchor="middle">WEIGHT: ${safeWeight} KG</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeBillSvg(material, invoiceNumber) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <rect width="320" height="180" fill="#F8FAFC" stroke="#0F3D7A" stroke-width="2"/>
    <rect width="320" height="32" fill="#0F3D7A"/>
    <text x="12" y="21" fill="#FFFFFF" font-family="sans-serif" font-size="12" font-weight="bold">TAX INVOICE · ${invoiceNumber}</text>
    <text x="14" y="64" fill="#0F172A" font-family="sans-serif" font-size="14" font-weight="bold">${material}</text>
    <rect x="14" y="82" width="200" height="8" fill="#CBD5E1"/>
    <rect x="14" y="100" width="260" height="8" fill="#CBD5E1"/>
    <rect x="14" y="118" width="160" height="8" fill="#CBD5E1"/>
    <text x="14" y="158" fill="#0F3D7A" font-family="monospace" font-size="11" font-weight="bold">VERIFIED • SYNTHITE UWS</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildSeedHistory() {
  const baseVehicles = vehicleRegistrationService.getAll().slice(0, 12);
  const anomalies = [
    'Container count mismatch detected by AI camera',
    'Unlisted pallet object found on weighing platform',
    'Foreign object / partial load detected during screening',
    'Weight fluctuation exceeded tolerance threshold',
  ];
  const rejections = [
    'Quality check failed',
    'Damaged packaging / leakage',
    'Moisture / temperature out of spec',
  ];

  const today = new Date().toISOString().slice(0, 10);

  return baseVehicles.flatMap((v, idx) => {
    const isRejected = idx === 3 || idx === 9;
    const isBayIn = idx === 2 || idx === 6 || idx === 10;
    const isUnloading = isRejected ? true : idx % 3 !== 0;
    const operationType = isUnloading ? 'unloading' : 'loading';
    const specialMicroWeighment = isUnloading && (isBayIn ? idx % 2 === 0 : idx % 2 === 0 || idx === 1);
    const status = isRejected ? 'REJECTED' : isBayIn ? 'BAY IN' : 'COMPLETED';
    const hasAnomaly = isUnloading && !isBayIn && !isRejected && (idx === 1 || idx === 5 || idx === 8);

    const weights =
      !isUnloading || isBayIn || isRejected
        ? []
        : [
            {
              id: `MW-SEED-${idx}-1`,
              index: 1,
              time: `09:${10 + (idx % 40)}`,
              grossWeightKg: 420 + idx * 35,
              containerTareKg: 45,
              palletTareKg: 25,
              totalTareKg: 70,
              netWeightKg: 350 + idx * 35,
              microScreeningStatus: hasAnomaly ? 'ANOMALY' : 'OK',
              anomalyDetected: hasAnomaly,
              anomalyReason: hasAnomaly ? anomalies[idx % anomalies.length] : '',
              containers: [
                {
                  value: 'wooden-crate-std',
                  label: 'Wooden Crate (Standard)',
                  weightKg: 45,
                  dimensions: '120 × 100 × 90 cm',
                  count: 1,
                },
              ],
              pallets: [
                {
                  value: 'euro-pallet-epal',
                  label: 'Euro Wooden Pallet (EPAL)',
                  weightKg: 25,
                  dimensions: '120 × 80 × 14.4 cm',
                  count: 1,
                },
              ],
              imageDataUrl: makeMicroSnapshot(
                v.vehicleNumber,
                420 + idx * 35,
                `09:${10 + (idx % 40)}:18`,
                hasAnomaly
              ),
            },
            ...(idx % 2 === 0
              ? [
                  {
                    id: `MW-SEED-${idx}-2`,
                    index: 2,
                    time: `09:${25 + (idx % 30)}`,
                    grossWeightKg: 318 + idx * 20,
                    containerTareKg: 19,
                    palletTareKg: 18,
                    totalTareKg: 37,
                    netWeightKg: 281 + idx * 20,
                    microScreeningStatus: 'OK',
                    anomalyDetected: false,
                    anomalyReason: '',
                    containers: [
                      {
                        value: 'hdpe-drum-200',
                        label: 'HDPE Drum (200L)',
                        weightKg: 9.5,
                        dimensions: '58 × 58 × 93 cm',
                        count: 2,
                      },
                    ],
                    pallets: [
                      {
                        value: 'hd-plastic-pallet',
                        label: 'Heavy-Duty Plastic Pallet',
                        weightKg: 18,
                        dimensions: '120 × 100 × 15 cm',
                        count: 1,
                      },
                    ],
                    imageDataUrl: makeMicroSnapshot(
                      v.vehicleNumber,
                      318 + idx * 20,
                      `09:${25 + (idx % 30)}:42`,
                      false
                    ),
                  },
                ]
              : []),
          ];

    const totalGrossKg = weights.reduce((s, w) => s + w.grossWeightKg, 0);
    const totalTareKg = weights.reduce((s, w) => s + w.totalTareKg, 0);
    const totalNetKg = weights.reduce((s, w) => s + w.netWeightKg, 0);

    const rawInvoices =
      (v.invoices || []).length > 0
        ? v.invoices.map((inv, invIdx) => ({
            ...inv,
            billImageDataUrl:
              inv.billImageDataUrl ||
              makeBillSvg(
                inv.materialName || 'Spice Extract',
                inv.invoiceNumber || `INV-2026-${idx}${invIdx}`
              ),
          }))
        : [
            {
              id: `INV-SEED-${idx}`,
              invoiceNumber: `INV-2026-${8100 + idx}`,
              insideCompany: 'Synthite Industries Pvt Ltd',
              outsideCompany: 'Kerala Agro Traders',
              materialName: 'Raw Black Pepper',
              quantity: '2500',
              unit: 'KG',
              billImageDataUrl: makeBillSvg('Raw Black Pepper', `INV-2026-${8100 + idx}`),
            },
          ];

    // Ensure at least two TXNs have multiple per-invoice listing rows
    if ((idx === 0 || idx === 4) && rawInvoices.length === 1) {
      rawInvoices.push({
        id: `INV-SEED-${idx}-B`,
        invoiceNumber: `INV-2026-${8200 + idx}`,
        insideCompany: rawInvoices[0].insideCompany || 'Synthite Industries Pvt Ltd',
        outsideCompany: rawInvoices[0].outsideCompany || 'Spice Valley Farms',
        materialName: idx === 0 ? 'Dried Turmeric Finger' : 'Cardamom Grade A',
        quantity: '1400',
        unit: 'KG',
        billImageDataUrl: makeBillSvg(
          idx === 0 ? 'Dried Turmeric Finger' : 'Cardamom Grade A',
          `INV-2026-${8200 + idx}`
        ),
      });
    }

    return rawInvoices.map((singleInv, invIdx) => ({
      id: `BAYOP-REC-${idx + 1}-${invIdx + 1}`,
      vehicleRecordId: v.id,
      txnNumber: v.txnNumber || `SYN-2026-${2000 + idx}`,
      vehicleNumber: v.vehicleNumber || `KL07CX${4800 + idx}`,
      vehicleTypeLabel: v.vehicleTypeLabel || '20 ft Container',
      transactionType: v.transactionType || 'normal',
      allottedBay: v.allotment?.bayId || `Bay 0${(idx % 5) + 1}`,
      operationType,
      specialMicroWeighment,
      status,
      hasAnomaly,
      anomalySummary: hasAnomaly ? anomalies[idx % anomalies.length] : '',
      rejectionReason: isRejected ? rejections[idx % rejections.length] : '',
      date: today,
      startedAt: `09:${String((idx + invIdx * 12) % 50).padStart(2, '0')}`,
      completedAt: isBayIn ? '' : `10:${String((idx + 10 + invIdx * 12) % 55).padStart(2, '0')}`,
      driverName: v.driverName || 'Rajesh Kumar',
      driverPhone: v.driverPhone || '9847011223',
      driverLicense: v.driverLicense || 'KL0720190012345',
      isLocalDriver: Boolean(v.isLocalDriver),
      plateImageDataUrl: v.plateImageDataUrl || createPlateCanvasDataUrl(v.vehicleNumber || 'KL07CX4821'),
      plateCroppedDataUrl: v.plateCroppedDataUrl || createCroppedPlateDataUrl(v.vehicleNumber || 'KL07CX4821'),
      driverPhotoDataUrl: v.driverPhotoDataUrl || createMockDriverPhoto(v.driverName || 'RK'),
      invoices: [singleInv],
      weights,
      totalGrossKg,
      totalTareKg,
      totalNetKg,
    }));
  });
}

export const bayOperatorHistoryService = {
  getAll() {
    try {
      const raw = localStorage.getItem(BAY_OP_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore parse errors
    }
    const seed = buildSeedHistory();
    localStorage.setItem(BAY_OP_HISTORY_KEY, JSON.stringify(seed));
    return seed;
  },

  getById(id) {
    return this.getAll().find((item) => item.id === id) || null;
  },

  saveRecord(entry) {
    const existing = this.getAll();
    const weights = Array.isArray(entry.weights) ? entry.weights : [];
    const totalGrossKg = weights.reduce((s, w) => s + (Number(w.grossWeightKg) || 0), 0);
    const totalTareKg = weights.reduce((s, w) => s + (Number(w.totalTareKg) || 0), 0);
    const totalNetKg = weights.reduce((s, w) => s + (Number(w.netWeightKg) || 0), 0);
    const hasAnomaly = weights.some((w) => w.anomalyDetected) || Boolean(entry.hasAnomaly);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const today = new Date().toISOString().slice(0, 10);

    const next = {
      id: `BAYOP-REC-${Date.now()}`,
      vehicleRecordId: entry.vehicleRecordId || '',
      txnNumber: entry.txnNumber || '—',
      vehicleNumber: entry.vehicleNumber || '—',
      vehicleTypeLabel: entry.vehicleTypeLabel || '—',
      transactionType: entry.transactionType || 'normal',
      allottedBay: entry.allottedBay || 'Not Allotted',
      operationType: entry.operationType || 'unloading',
      specialMicroWeighment:
        entry.operationType !== 'loading' && Boolean(entry.specialMicroWeighment),
      status: entry.status || 'COMPLETED',
      hasAnomaly,
      anomalySummary:
        entry.anomalySummary ||
        weights.find((w) => w.anomalyDetected)?.anomalyReason ||
        '',
      rejectionReason: entry.rejectionReason || '',
      date: entry.date || today,
      startedAt: entry.startedAt || nowTime,
      completedAt: entry.status === 'BAY IN' ? '' : entry.completedAt || nowTime,
      driverName: entry.driverName || '—',
      driverPhone: entry.driverPhone || '—',
      driverLicense: entry.driverLicense || '—',
      isLocalDriver: Boolean(entry.isLocalDriver),
      plateImageDataUrl: entry.plateImageDataUrl || '',
      plateCroppedDataUrl: entry.plateCroppedDataUrl || '',
      driverPhotoDataUrl: entry.driverPhotoDataUrl || '',
      invoices: Array.isArray(entry.invoices) ? entry.invoices.slice(0, 1) : [],
      weights,
      totalGrossKg,
      totalTareKg,
      totalNetKg,
    };

    const updated = [next, ...existing];
    localStorage.setItem(BAY_OP_HISTORY_KEY, JSON.stringify(updated));
    return next;
  },
};
