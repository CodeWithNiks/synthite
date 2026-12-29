/**
 * Master Records (admin): every vehicle and every driver that has come to the plant,
 * joined through their visits (Visit IDs). A vehicle can come with several drivers and a
 * driver can drive several vehicles.
 *
 * Demo data: 10 vehicles, 12 drivers and 24 visits. Every visit runs several trips (the first
 * entry plus the re-entries approved at the exit gate), each with its own invoices, gate
 * entry / exit, weighments and bay operations. Visit, vehicle and driver records are all
 * built from the same 24 visits, so the three listings always agree. Nothing is stored —
 * the records are derived on read and cached in memory.
 */
import { createMockDriverPhoto } from './vehicleRegistrationService';
import { plantConfigService } from './plantConfigService';
import { buildJourney } from './visitJourney';

const VEHICLE_TYPES = [
  { label: '20 ft Container', color: '#1D4ED8', len: 'long' },
  { label: '40 ft Container', color: '#0F766E', len: 'long' },
  { label: '10-Wheeler Truck', color: '#B45309', len: 'mid' },
  { label: '12-Wheeler Truck', color: '#7C3AED', len: 'mid' },
  { label: '14-Wheeler Truck', color: '#BE123C', len: 'long' },
  { label: 'LCV / Tempo', color: '#0369A1', len: 'short' },
  { label: 'Pickup Van', color: '#15803D', len: 'short' },
  { label: 'Tanker', color: '#475569', len: 'mid' },
];
const PHOTO_COLORS = ['#1D4ED8', '#0369A1', '#0F766E', '#7C3AED', '#B45309', '#BE123C', '#15803D', '#475569'];

const pad = (n, len = 2) => String(n).padStart(len, '0');
const initials = (name) => name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
const normPlate = (p) => String(p || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
const driverKey = (license, phone, name) => normPlate(license) || String(phone || '').replace(/\D/g, '') || String(name || '').trim().toUpperCase();

/** Side-view truck illustration with the number plate, coloured by vehicle type. */
export function createVehiclePhoto(plate, typeLabel) {
  const t = VEHICLE_TYPES.find((v) => v.label === typeLabel) || VEHICLE_TYPES[0];
  const bodyW = t.len === 'long' ? 190 : t.len === 'mid' ? 150 : 105;
  const x0 = 20;
  const cabX = x0 + bodyW + 4;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <rect width="320" height="180" fill="#E2E8F0"/>
    <rect y="138" width="320" height="42" fill="#94A3B8"/>
    <rect y="156" width="320" height="3" fill="#F8FAFC" opacity="0.7"/>
    <rect x="${x0}" y="58" width="${bodyW}" height="72" fill="${t.color}"/>
    <rect x="${x0 + 6}" y="64" width="${bodyW - 12}" height="60" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/>
    <path d="M${cabX} 130 V82 Q${cabX} 74 ${cabX + 8} 74 H${cabX + 38} L${cabX + 58} 100 V130 Z" fill="#0F172A"/>
    <path d="M${cabX + 10} 80 H${cabX + 36} L${cabX + 50} 100 H${cabX + 10} Z" fill="#93C5FD"/>
    <circle cx="${x0 + 30}" cy="134" r="14" fill="#1E293B"/><circle cx="${x0 + 30}" cy="134" r="6" fill="#CBD5E1"/>
    <circle cx="${x0 + bodyW - 26}" cy="134" r="14" fill="#1E293B"/><circle cx="${x0 + bodyW - 26}" cy="134" r="6" fill="#CBD5E1"/>
    <circle cx="${cabX + 32}" cy="134" r="14" fill="#1E293B"/><circle cx="${cabX + 32}" cy="134" r="6" fill="#CBD5E1"/>
    <rect x="${cabX + 2}" y="112" width="54" height="14" fill="#FACC15" stroke="#0F172A" stroke-width="1"/>
    <text x="${cabX + 29}" y="122.5" font-family="monospace" font-size="8.5" font-weight="bold" text-anchor="middle" fill="#0F172A">${plate}</text>
    <text x="12" y="24" font-family="sans-serif" font-size="12" font-weight="bold" fill="#334155">${typeLabel}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const VEHICLES = [
  { plate: 'KL07BZ3301', type: '14-Wheeler Truck', transporter: 'Kerala Roadways', year: 2021 },
  { plate: 'TN38CK4412', type: '40 ft Container', transporter: 'SRS Logistics', year: 2019 },
  { plate: 'KA51MN7720', type: '12-Wheeler Truck', transporter: 'Deccan Movers', year: 2022 },
  { plate: 'KL10AV6616', type: '10-Wheeler Truck', transporter: 'Malabar Carriers', year: 2018 },
  { plate: 'TN52HZ1996', type: '20 ft Container', transporter: 'Southern Freight Co.', year: 2020 },
  { plate: 'KL41RS1052', type: 'Tanker', transporter: 'Coastal Cargo', year: 2017 },
  { plate: 'AP22MP3399', type: '40 ft Container', transporter: 'Spice Route Transport', year: 2023 },
  { plate: 'KL13TA3052', type: 'LCV / Tempo', transporter: 'Nilgiri Transports', year: 2024 },
  { plate: 'TN35FJ6354', type: '14-Wheeler Truck', transporter: 'SRS Logistics', year: 2016 },
  { plate: 'KL58PQ2152', type: 'Pickup Van', transporter: 'Kerala Roadways', year: 2025 },
];

const DRIVERS = [
  { name: 'Rajesh Kumar', phone: '9847012345', license: 'KL0720150004521', city: 'Kochi', local: true },
  { name: 'Senthil Nathan', phone: '9443056789', license: 'TN3820120087345', city: 'Coimbatore', local: false },
  { name: 'Manoj Thomas', phone: '9745001199', license: 'KL1020180031207', city: 'Aluva', local: true },
  { name: 'Suresh Gowda', phone: '9900372310', license: 'KA5120140056628', city: 'Mysuru', local: false },
  { name: 'Joseph Mathew', phone: '9991014430', license: 'KL0720190012876', city: 'Thrissur', local: true },
  { name: 'Ravi Babu', phone: '9553064195', license: 'AP2220130077412', city: 'Chennai', local: false },
  { name: 'Shibu Pillai', phone: '9962255837', license: 'KL4120160045530', city: 'Palakkad', local: true },
  { name: 'Mahesh Iyer', phone: '9992831076', license: 'TN5220170023964', city: 'Salem', local: false },
  { name: 'Vijayan Das', phone: '9432041332', license: 'KL1320110068815', city: 'Kochi', local: true },
  { name: 'Imran Khan', phone: '9895607721', license: 'KL5820200009143', city: 'Kozhikode', local: false },
  { name: 'Karthik Reddy', phone: '9840512276', license: 'TN3520150052281', city: 'Madurai', local: false },
  { name: 'Biju Varghese', phone: '9446138820', license: 'KL0720120039672', city: 'Aluva', local: true },
];

/**
 * The 24 visits: vehicle, driver, days ago / hour it started, transaction type, operation,
 * number of trips and how it ended (exited, rejected at a step or still in the plant at a step).
 */
const VISITS = [
  { v: 0, d: 0, ago: 0, hour: 6, tx: 'normal', op: 'Unloading', trips: 4, outcome: 'IN_PLANT', cut: 'bay' },
  { v: 1, d: 1, ago: 0, hour: 8, tx: 'normal', op: 'Loading', trips: 3, outcome: 'IN_PLANT', cut: 'weigh_in' },
  { v: 2, d: 2, ago: 0, hour: 4, tx: 'no_allocation', op: 'Unloading', trips: 5, outcome: 'IN_PLANT', cut: 'gate_exit' },
  { v: 3, d: 3, ago: 1, hour: 7, tx: 'normal', op: 'Unloading', trips: 6, outcome: 'EXITED' },
  { v: 4, d: 4, ago: 1, hour: 9, tx: 'normal', op: 'Loading', trips: 2, outcome: 'EXITED' },
  { v: 5, d: 5, ago: 2, hour: 10, tx: 'normal', op: 'Unloading', trips: 3, outcome: 'REJECTED', reject: 'bay' },
  { v: 0, d: 6, ago: 3, hour: 6, tx: 'no_allocation', op: 'Unloading', trips: 8, outcome: 'EXITED' },
  { v: 6, d: 7, ago: 4, hour: 8, tx: 'normal', op: 'Unloading', trips: 4, outcome: 'EXITED' },
  { v: 7, d: 8, ago: 5, hour: 11, tx: 'normal', op: 'Unloading', trips: 2, outcome: 'REJECTED', reject: 'gate_entry' },
  { v: 8, d: 9, ago: 6, hour: 7, tx: 'no_weighment', op: 'Unloading', trips: 3, outcome: 'EXITED' },
  { v: 1, d: 0, ago: 7, hour: 9, tx: 'normal', op: 'Loading', trips: 5, outcome: 'EXITED' },
  { v: 9, d: 10, ago: 8, hour: 10, tx: 'courier', op: 'Unloading', trips: 2, outcome: 'EXITED' },
  { v: 2, d: 11, ago: 9, hour: 6, tx: 'normal', op: 'Unloading', trips: 4, outcome: 'REJECTED', reject: 'allocation' },
  // Showcase visit: Trip 1 is fully normal, Trip 2 has every override, the rest mix events.
  {
    v: 3, d: 1, ago: 11, hour: 5, tx: 'normal', op: 'Unloading', trips: 10, outcome: 'EXITED',
    modes: [
      ['microAnomaly', 'realloc'],
      'override',
      ['plate', 'qr', 'microAnomaly'],
      ['gateOverride', 'realloc', 'exitHold'],
      ['weighOverride', 'unstable', 'microAnomaly', 'wrongBay'],
      ['invoiceOcr', 'gateAnpr', 'exitOverride'],
      ['realloc', 'cabin', 'qr', 'microAnomaly'],
      ['plate', 'exitOverride', 'microAnomaly'],
      ['gateOverride', 'weighOverride', 'qr'],
      ['exitHold', 'invoiceOcr', 'microAnomaly'],
    ],
  },
  { v: 4, d: 2, ago: 12, hour: 8, tx: 'no_allocation', op: 'Loading', trips: 3, outcome: 'EXITED' },
  { v: 5, d: 3, ago: 13, hour: 9, tx: 'normal', op: 'Unloading', trips: 2, outcome: 'REJECTED', reject: 'weigh_in' },
  { v: 6, d: 4, ago: 15, hour: 6, tx: 'normal', op: 'Unloading', trips: 7, outcome: 'EXITED' },
  { v: 7, d: 5, ago: 17, hour: 10, tx: 'normal', op: 'Loading', trips: 4, outcome: 'EXITED' },
  { v: 8, d: 6, ago: 19, hour: 7, tx: 'no_allocation', op: 'Unloading', trips: 3, outcome: 'REJECTED', reject: 'gate_exit' },
  { v: 9, d: 7, ago: 21, hour: 8, tx: 'normal', op: 'Unloading', trips: 6, outcome: 'EXITED' },
  { v: 0, d: 8, ago: 23, hour: 5, tx: 'normal', op: 'Unloading', trips: 9, outcome: 'EXITED' },
  { v: 1, d: 9, ago: 25, hour: 9, tx: 'no_weighment', op: 'Loading', trips: 2, outcome: 'EXITED' },
  { v: 2, d: 10, ago: 27, hour: 7, tx: 'normal', op: 'Unloading', trips: 5, outcome: 'EXITED' },
  { v: 3, d: 11, ago: 29, hour: 8, tx: 'normal', op: 'Loading', trips: 3, outcome: 'EXITED' },
];

function demoVisits(now) {
  return VISITS.map((spec, i) => {
    const veh = VEHICLES[spec.v];
    const drv = DRIVERS[spec.d];
    const at = new Date(now);
    at.setDate(at.getDate() - spec.ago);
    at.setHours(spec.hour, (i * 17) % 60, 0, 0);
    return {
      txnNumber: `SYN-2026-${7001 + i}`,
      at: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:${pad(at.getMinutes())}:00`,
      vehicleNumber: veh.plate,
      vehicleTypeLabel: veh.type,
      transporter: veh.transporter,
      vehicleYear: veh.year,
      driverName: drv.name,
      driverPhone: drv.phone,
      driverLicense: drv.license,
      isLocalDriver: drv.local,
      driverCity: drv.city,
      driverPhoto: createMockDriverPhoto(initials(drv.name), PHOTO_COLORS[spec.d % PHOTO_COLORS.length]),
      operation: spec.op,
      forced: {
        transactionType: spec.tx,
        operation: spec.op,
        trips: spec.trips,
        outcome: spec.outcome,
        rejectStage: spec.reject,
        cutStage: spec.cut,
        tripModes: spec.modes,
      },
    };
  });
}

let cache = null;
let cacheKey = '';

function build() {
  // Rebuild when the Plant Configuration rules the journeys use change.
  const cfg = plantConfigService.getConfig();
  const key = `${cfg.bayDwellThresholdMinutes}|${cfg.maxAnomalyRuns}|${cfg.invoiceVariancePercent}|${cfg.invoiceVarianceMinKg}`;
  if (cache && cacheKey === key) return cache;

  const now = Date.now();
  const visits = demoVisits(now)
    .map((v) => {
      // Full step-by-step journey of the visit (Visit Records); its start and status drive the
      // vehicle and driver records too, so all three listings agree.
      const journey = buildJourney(v, { now, forced: v.forced || null, config: cfg });
      const at = new Date(journey.startedAt);
      const { forced, ...rest } = v;
      return {
        ...rest,
        at: journey.startedAt,
        date: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
        time: `${pad(at.getHours())}:${pad(at.getMinutes())}`,
        operation: journey.operation,
        material: journey.invoices[0]?.materialName || rest.material,
        status: journey.status,
        journey,
      };
    })
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const drivers = new Map();
  const vehicles = new Map();

  visits.forEach((v) => {
    const dKey = driverKey(v.driverLicense, v.driverPhone, v.driverName);
    const vKey = normPlate(v.vehicleNumber);
    const driverId = `DRV-${dKey}`;
    const vehicleId = `VEH-${vKey}`;
    v.driverId = driverId;
    v.vehicleId = vehicleId;

    if (!drivers.has(driverId)) {
      drivers.set(driverId, {
        id: driverId,
        name: v.driverName,
        phone: v.driverPhone,
        license: v.driverLicense,
        isLocalDriver: v.isLocalDriver,
        city: v.driverCity,
        photo: v.driverPhoto,
        visits: [],
        vehicleIds: new Set(),
      });
    }
    if (!vehicles.has(vehicleId)) {
      vehicles.set(vehicleId, {
        id: vehicleId,
        plate: vKey,
        type: v.vehicleTypeLabel,
        transporter: v.transporter,
        year: v.vehicleYear,
        photo: createVehiclePhoto(vKey, v.vehicleTypeLabel),
        visits: [],
        driverIds: new Set(),
      });
    }
    drivers.get(driverId).visits.push(v);
    drivers.get(driverId).vehicleIds.add(vehicleId);
    vehicles.get(vehicleId).visits.push(v);
    vehicles.get(vehicleId).driverIds.add(driverId);
  });

  const finish = (rec) => ({
    ...rec,
    visitCount: rec.visits.length,
    lastVisitAt: rec.visits[0]?.at || '',
    lastVisitDate: rec.visits[0]?.date || '',
    firstVisitDate: rec.visits[rec.visits.length - 1]?.date || '',
  });
  const driverList = [...drivers.values()].map((d) => finish({ ...d, vehicleIds: [...d.vehicleIds], vehicleCount: d.vehicleIds.size }));
  const vehicleList = [...vehicles.values()].map((v) => finish({ ...v, driverIds: [...v.driverIds], driverCount: v.driverIds.size }));

  cache = {
    visits,
    visitById: new Map(visits.map((v) => [v.txnNumber, v])),
    drivers: driverList,
    vehicles: vehicleList,
    driverById: new Map(driverList.map((d) => [d.id, d])),
    vehicleById: new Map(vehicleList.map((v) => [v.id, v])),
  };
  cacheKey = key;
  return cache;
}

export const masterRecordsService = {
  getDrivers: () => build().drivers,
  getVehicles: () => build().vehicles,
  getDriverById: (id) => build().driverById.get(id) || null,
  getVehicleById: (id) => build().vehicleById.get(id) || null,
  /** Every visit with its full journey (trips, steps, timings, anomalies, rejection). */
  getVisits: () => build().visits,
  getVisitById: (txnNumber) => build().visitById.get(txnNumber) || null,
};
