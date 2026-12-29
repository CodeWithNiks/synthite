/**
 * Deterministic demo data: bay entries (Bay Entry Records) and their linked weighment
 * records (Weighment Records), joined by visit ID (txnNumber).
 * 52 entries for Bay 01 and 12 for Bay 02, spread over the last 10 days, with normal
 * weights, anomaly weighments, BAY IN / BAY OUT, rejected products and loading entries.
 * No large images are stored (keeps localStorage small); small SVG snapshots only.
 */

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

const STATES = ['KL', 'KL', 'KL', 'TN', 'KA', 'AP'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const DRIVERS = [
  'Rajesh Kumar', 'Suresh Babu', 'Anil Varghese', 'Murugan S', 'Prakash Rao', 'Shibu Thomas',
  'Ramesh Nair', 'Biju Mathew', 'Karthik Raja', 'Vinod Pillai', 'Sajan Joseph', 'Manoj K',
  'Deepak Menon', 'Arun Das', 'Faisal Rahman', 'Gopal Krishnan',
];
const MATERIALS = [
  'Raw Black Pepper', 'Cardamom Grade A', 'Dried Ginger', 'Turmeric Finger', 'Clove Bud Whole',
  'Nutmeg Whole', 'Chilli Powder Bulk', 'Cinnamon Quills', 'Mace Blades', 'Paprika Flakes',
];
const VENDORS = [
  'Malabar Spice Farms', 'Kerala Agro Traders', 'Spice Valley Farms', 'Idukki Growers Co-op',
  'Western Ghats Exports', 'Wayanad Organic Collective', 'Coorg Plantation Supplies',
];
const COMPANIES = ['synthite_ind', 'synthite_spice', 'synthite_bio', 'intergrow'];
const VEHICLE_TYPES = ['20 ft Container', '40 ft Container', '12-Wheeler Truck', 'LCV / Tempo', '10-Wheeler Truck'];
const OPERATORS = ['Vikram Nair', 'Anjali Menon', 'Rahul Iyer'];
const OVERRIDE_REASONS = ['QR code damaged / unreadable', 'Driver lost the QR slip', 'QR scanner offline'];
const ANOMALY_REASONS = [
  'Items on the weighing platform were moved after the weight was captured',
  'Weighment altered — material added or removed during capture',
  'Person interfered with the items on the weighing platform',
  'Camera view blocked or covered during weighment',
  'Camera position changed — scene does not match the weighment',
];
const REJECT_REASONS = [
  'Material rejected at bay by operator',
  'Damaged packaging / leakage found at bay',
  'Moisture level out of spec at bay inspection',
];
const CONTAINERS = [
  { value: 'wooden-crate-std', label: 'Wooden Crate (Standard)', weightKg: 45, dimensions: '120 × 100 × 90 cm' },
  { value: 'hdpe-drum-200', label: 'HDPE Drum (200L)', weightKg: 9.5, dimensions: '58 × 58 × 93 cm' },
  { value: 'jute-bag-50', label: 'Jute Bag (50 KG)', weightKg: 1.2, dimensions: '90 × 60 cm' },
];
const PALLETS = [
  { value: 'euro-pallet-epal', label: 'Euro Wooden Pallet (EPAL)', weightKg: 25, dimensions: '120 × 80 × 14.4 cm' },
  { value: 'hd-plastic-pallet', label: 'Heavy-Duty Plastic Pallet', weightKg: 18, dimensions: '120 × 100 × 15 cm' },
];

const pad = (n, len = 2) => String(n).padStart(len, '0');

function snapshot(plate, weightKg, time, anomaly) {
  const stroke = anomaly ? '#EF4444' : '#22C55E';
  const label = anomaly ? 'ANOMALY DETECTED' : 'MICRO-SCREEN OK';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#0F172A"/><rect x="60" y="36" width="200" height="110" fill="none" stroke="${stroke}" stroke-width="3"/><rect x="60" y="22" width="130" height="16" fill="${stroke}"/><text x="66" y="34" fill="#fff" font-family="monospace" font-size="10" font-weight="bold">${label}</text><text x="160" y="98" fill="#E2E8F0" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">${weightKg.toFixed(2)} KG</text><text x="10" y="170" fill="#94A3B8" font-family="monospace" font-size="10">${plate} · ${time}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function bill(material, invoiceNumber, poNumber, vendor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="160" viewBox="0 0 280 160"><rect width="280" height="160" fill="#fff" stroke="#CBD5E1" stroke-width="2"/><rect width="280" height="28" fill="#0F3D7A"/><text x="12" y="18" fill="#fff" font-family="sans-serif" font-size="11" font-weight="bold">TAX INVOICE</text><text x="12" y="52" fill="#0F172A" font-family="sans-serif" font-size="12" font-weight="bold">${material}</text><text x="12" y="74" fill="#334155" font-family="monospace" font-size="11">${invoiceNumber}</text><text x="12" y="92" fill="#334155" font-family="monospace" font-size="11">${poNumber}</text><text x="12" y="116" fill="#64748B" font-family="sans-serif" font-size="10">${vendor}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildAll() {
  const rand = mulberry32(5501);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
  const now = Date.now();

  const entries = [];
  const weighments = [];
  const plan = [
    ...Array.from({ length: 52 }, () => 1),
    ...Array.from({ length: 12 }, () => 2),
  ];

  plan.forEach((bayNo, i) => {
    const seq = 5001 + i;
    const plate = `${pick(STATES)}${pad(int(1, 60))}${pick(LETTERS)}${pick(LETTERS)}${int(1000, 9999)}`;
    const driverName = pick(DRIVERS);
    const material = pick(MATERIALS);
    const vendor = pick(VENDORS);
    const isLoading = i % 7 === 3;
    const operationType = isLoading ? 'loading' : 'unloading';
    const special = !isLoading && i % 2 === 0;
    const daysAgo = i < 4 ? 0 : Math.floor(i / 6);
    const isBayIn = i < 4 && i !== 3; // a few still at the bay today
    const productRejected = !isBayIn && !isLoading && i % 11 === 5;
    const hasAnomaly = !isLoading && !isBayIn && (special ? i % 4 === 0 || i % 6 === 2 : i % 5 === 1);
    const entryMethod = special && i % 6 === 2 ? 'VEHICLE_NUMBER' : special ? 'QR' : 'VEHICLE_NUMBER';
    const hour = 7 + (i % 9);
    const min = (i * 7) % 60;
    const entered = new Date(now - daysAgo * 86400000);
    entered.setHours(hour, min, 0, 0);
    if (entered.getTime() > now) entered.setTime(now - (i + 1) * 15 * 60000);
    const bayOut = new Date(entered.getTime() + int(35, 140) * 60000);
    const invoiceNumber = `INV-2026-${pad(60000 + seq * 7, 5).slice(-5)}`;
    const poNumber = `PO-2026-${pad(40000 + seq * 11, 5).slice(-5)}`;
    const txnNumber = `SYN-2026-${seq}`;
    const qty = int(8, 60) * 100;
    const bayId = `BAY-0${bayNo}`;
    const bayName = bayNo === 1 ? 'Bay 01 — Spice Unloading' : 'Bay 02 — Bulk Unloading';
    const vehicleTypeLabel = pick(VEHICLE_TYPES);
    const driverPhone = `9${int(400000000, 899999999)}`;
    const driverLicense = `${plate.slice(0, 2)}${pad(int(1, 60))}${int(2010, 2023)}${pad(int(1000, 99999), 7)}`;
    const isLocalDriver = rand() > 0.4;

    const invoice = {
      id: `INV-DEMO-${seq}`,
      invoiceNumber,
      poNumber,
      insideCompany: pick(COMPANIES),
      outsideCompany: vendor,
      materialName: material,
      quantity: String(qty),
      unit: 'KG',
      comment: i % 5 === 0 ? 'Sealed bags, quality certificate attached' : '',
      isManualEdit: i % 9 === 4,
      manualReason: i % 9 === 4 ? 'Faded ink on printed PO number' : '',
      ocrData: i % 9 === 4 ? { poNumber: poNumber.slice(0, -1) + '8' } : undefined,
      billImageDataUrl: bill(material, invoiceNumber, poNumber, vendor),
    };

    entries.push({
      id: `BAYENT-${seq}`,
      txnNumber,
      vehicleNumber: plate,
      vehicleTypeLabel,
      bayId,
      bayName,
      operationType,
      specialMicroWeighment: special,
      entryMethod,
      manualOverrideReason: special && entryMethod === 'VEHICLE_NUMBER' ? pick(OVERRIDE_REASONS) : '',
      bayStatus: isBayIn ? 'BAY IN' : 'BAY OUT',
      productRejected,
      rejectionReason: productRejected ? pick(REJECT_REASONS) : '',
      enteredAt: entered.toISOString(),
      bayOutAt: isBayIn ? '' : bayOut.toISOString(),
      operatorName: pick(OPERATORS),
      driverName,
      driverPhone,
      driverLicense,
      isLocalDriver,
      plantName: 'TastePark Plant',
      registeredAt: new Date(entered.getTime() - int(30, 90) * 60000).toISOString(),
      poNumber,
      invoiceNumber,
      materialName: material,
      invoices: [invoice],
    });

    // ---- Linked weighment record ----
    const mkWeight = (prefix, n, time, anomalyReason = '') => {
      const c = pick(CONTAINERS);
      const p = pick(PALLETS);
      const cCount = c.weightKg < 5 ? int(10, 30) : int(1, 3);
      const containerTare = Math.round(c.weightKg * cCount * 100) / 100;
      const palletTare = p.weightKg;
      const tare = Math.round((containerTare + palletTare) * 100) / 100;
      const gross = Math.round((tare + int(250, 900) + rand()) * 100) / 100;
      return {
        id: `${prefix}-${n}`,
        index: n,
        time,
        grossWeightKg: gross,
        containerTareKg: containerTare,
        palletTareKg: palletTare,
        totalTareKg: tare,
        netWeightKg: Math.round((gross - tare) * 100) / 100,
        microScreeningStatus: anomalyReason ? 'ANOMALY' : 'OK',
        anomalyDetected: Boolean(anomalyReason),
        anomalyReason,
        containers: [{ ...c, count: cCount }],
        pallets: [{ ...p, count: 1 }],
        imageDataUrl: snapshot(plate, gross, time, Boolean(anomalyReason)),
      };
    };
    const timeAt = (offsetMin) => {
      const d = new Date(entered.getTime() + offsetMin * 60000);
      return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const anomalyWeighments = [];
    if (hasAnomaly) {
      const runs = 1 + (i % 3); // 1–3 anomaly weighments per vehicle
      for (let r = 0; r < runs; r += 1) {
        const count = int(2, 3);
        const reason = ANOMALY_REASONS[(i + r) % ANOMALY_REASONS.length];
        anomalyWeighments.push({
          id: `ANOM-DEMO-${seq}-${r + 1}`,
          run: r + 1,
          at: new Date(entered.getTime() + (10 + r * 15) * 60000).toISOString(),
          anomalyIndex: count,
          weights: Array.from({ length: count }, (_, k) =>
            mkWeight(`MW-AN-${seq}-${r + 1}`, k + 1, timeAt(8 + r * 15 + k * 4), k + 1 === count ? reason : '')
          ),
        });
      }
    }

    const weightCount = isLoading || isBayIn ? 0 : int(2, 4);
    const start = hasAnomaly ? 40 : 10;
    const weights = Array.from({ length: weightCount }, (_, k) =>
      mkWeight(`MW-OK-${seq}`, k + 1, timeAt(start + k * 6))
    );
    const sum = (key) => Math.round(weights.reduce((t, w) => t + w[key], 0) * 100) / 100;

    weighments.push({
      id: `BAYOP-DEMO-${seq}`,
      vehicleRecordId: '',
      txnNumber,
      vehicleNumber: plate,
      vehicleTypeLabel,
      transactionType: 'normal',
      allottedBay: `Bay 0${bayNo}`,
      operationType,
      specialMicroWeighment: special,
      status: productRejected ? 'REJECTED' : isBayIn ? 'BAY IN' : 'COMPLETED',
      hasAnomaly,
      anomalySummary: anomalyWeighments.map((g) => `Anomaly Weighment ${g.run}: Weight ${g.anomalyIndex}`).join(' · '),
      rejectionReason: productRejected ? entries[entries.length - 1].rejectionReason : '',
      date: entered.toISOString().slice(0, 10),
      startedAt: `${pad(entered.getHours())}:${pad(entered.getMinutes())}`,
      completedAt: isBayIn ? '' : `${pad(bayOut.getHours())}:${pad(bayOut.getMinutes())}`,
      driverName,
      driverPhone,
      driverLicense,
      isLocalDriver,
      plateImageDataUrl: '',
      plateCroppedDataUrl: '',
      driverPhotoDataUrl: '',
      invoices: [invoice],
      weights,
      anomalyWeighments,
      totalGrossKg: sum('grossWeightKg'),
      totalTareKg: sum('totalTareKg'),
      totalNetKg: sum('netWeightKg'),
    });
  });

  return { entries, weighments };
}

let cache = null;
const getAll = () => {
  if (!cache) cache = buildAll();
  return cache;
};

/** Demo bay entries (Bay Entry Records). */
export const getDemoBayEntries = () => getAll().entries;
/** Demo weighment records linked to the bay entries by txnNumber. */
export const getDemoWeighments = () => getAll().weighments;
