import { INSIDE_COMPANIES, VEHICLE_TYPES } from '../models/vehicleRegistrationModel';

const MASTER_DATA_KEY = 'synthite_uws_admin_master_data_v1';

const SEED_VEHICLE_TYPES = VEHICLE_TYPES.map((vt, idx) => ({
  id: `VT-${String(idx + 1).padStart(3, '0')}`,
  code: vt.value.toUpperCase(),
  name: vt.label,
  axleConfig:
    vt.value === '20ft_container' || vt.value === '40ft_container'
      ? 'Multi-Axle Container'
      : vt.value === '12_wheeler'
        ? '12-Wheeler Heavy'
        : vt.value === '10_wheeler'
          ? '10-Wheeler Heavy'
          : vt.value === '6_wheeler'
            ? '6-Wheeler Medium'
            : 'Light Commercial',
  maxCapacityKg:
    vt.value === '40ft_container'
      ? 30000
      : vt.value === '20ft_container'
        ? 22000
        : vt.value === '12_wheeler'
          ? 25000
          : vt.value === '10_wheeler'
            ? 18000
            : vt.value === '6_wheeler'
              ? 10000
              : 3500,
  active: true,
}));

const SEED_COMPANIES = [
  ...INSIDE_COMPANIES.map((c, idx) => ({
    id: `CMP-${String(idx + 1).padStart(3, '0')}`,
    code: c.value.toUpperCase(),
    name: c.label,
    category: 'Inside Company',
    location: 'Kadayiruppu, Kerala',
    active: true,
  })),
  {
    id: 'CMP-004',
    code: 'MALABAR_SPICE',
    name: 'Malabar Spice Farms',
    category: 'Vendor / Outside',
    location: 'Kozhikode, Kerala',
    active: true,
  },
  {
    id: 'CMP-005',
    code: 'ERODE_AGRO',
    name: 'Erode Agro Traders',
    category: 'Vendor / Outside',
    location: 'Erode, Tamil Nadu',
    active: true,
  },
  {
    id: 'CMP-006',
    code: 'GUNTUR_CHILLI',
    name: 'Guntur Chilli Exports',
    category: 'Vendor / Outside',
    location: 'Guntur, Andhra Pradesh',
    active: true,
  },
  {
    id: 'CMP-007',
    code: 'IDUKKI_CARDAMOM',
    name: 'Idukki Cardamom Co-op',
    category: 'Vendor / Outside',
    location: 'Idukki, Kerala',
    active: false,
  },
];

const SEED_MATERIALS = [
  { id: 'MAT-001', code: 'RAW_BLK_PEPPER', name: 'Raw Black Pepper', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-002', code: 'WHT_PEPPER', name: 'White Pepper', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-003', code: 'TURM_FINGERS', name: 'Dried Turmeric Fingers', category: 'Rhizome', uom: 'KG', active: true },
  { id: 'MAT-004', code: 'TURM_POWDER', name: 'Turmeric Powder', category: 'Ground Spice', uom: 'KG', active: true },
  { id: 'MAT-005', code: 'CHILLI_BULK', name: 'Chilli Powder Bulk', category: 'Ground Spice', uom: 'KG', active: true },
  { id: 'MAT-006', code: 'CRUSHED_CHILLI', name: 'Crushed Chilli', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-007', code: 'DRIED_GINGER', name: 'Dried Ginger', category: 'Rhizome', uom: 'KG', active: true },
  { id: 'MAT-008', code: 'GINGER_OLEO', name: 'Ginger Oleoresin', category: 'Extract / Oleoresin', uom: 'KG', active: true },
  { id: 'MAT-009', code: 'CARDAMOM_A', name: 'Cardamom Grade A', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-010', code: 'NUTMEG_WHOLE', name: 'Nutmeg Whole', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-011', code: 'MARIGOLD_PETAL', name: 'Marigold Petals', category: 'Botanical', uom: 'KG', active: true },
  { id: 'MAT-012', code: 'LUTEIN_EXT', name: 'Lutein Extract', category: 'Extract / Oleoresin', uom: 'KG', active: true },
  { id: 'MAT-013', code: 'OLEO_CAPSICUM', name: 'Oleoresin Capsicum Drum', category: 'Extract / Oleoresin', uom: 'KG', active: true },
  { id: 'MAT-014', code: 'PAPRIKA_EXT', name: 'Paprika Extract', category: 'Extract / Oleoresin', uom: 'KG', active: true },
  { id: 'MAT-015', code: 'CORIANDER_SEED', name: 'Coriander Seed', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-016', code: 'CUMIN_WHOLE', name: 'Cumin Whole', category: 'Whole Spice', uom: 'KG', active: true },
  { id: 'MAT-017', code: 'CURCUMIN_PWD', name: 'Curcumin Powder', category: 'Extract / Oleoresin', uom: 'KG', active: true },
  { id: 'MAT-018', code: 'FG_SOLVENT', name: 'Food Grade Solvent', category: 'Consumable', uom: 'KL', active: false },
];

const SEED_CONTAINERS = [
  { id: 'CNT-001', code: 'WOODEN_CRATE_STD', name: 'Wooden Crate (Standard)', tareWeightKg: 45, dimensions: '120 × 100 × 90 cm', active: true },
  { id: 'CNT-002', code: 'HDPE_DRUM_200', name: 'HDPE Drum (200L)', tareWeightKg: 9.5, dimensions: '58 × 58 × 93 cm', active: true },
  { id: 'CNT-003', code: 'STEEL_DRUM_210', name: 'Steel Drum (210L)', tareWeightKg: 18, dimensions: '58 × 58 × 88 cm', active: true },
  { id: 'CNT-004', code: 'IBC_TOTE_1000', name: 'IBC Tote Tank (1000L)', tareWeightKg: 58, dimensions: '120 × 100 × 116 cm', active: true },
  { id: 'CNT-005', code: 'CORRUGATED_BOX', name: 'Corrugated Carton Box', tareWeightKg: 1.8, dimensions: '60 × 40 × 40 cm', active: true },
  { id: 'CNT-006', code: 'JUMBO_FIBC_1T', name: 'Jumbo FIBC Bag (1T)', tareWeightKg: 2.5, dimensions: '90 × 90 × 110 cm', active: true },
];

const SEED_PALLETS = [
  { id: 'PLT-001', code: 'EURO_PALLET_EPAL', name: 'Euro Wooden Pallet (EPAL)', tareWeightKg: 25, dimensions: '120 × 80 × 14.4 cm', active: true },
  { id: 'PLT-002', code: 'STD_BLOCK_PALLET', name: 'Standard Block Pallet', tareWeightKg: 28, dimensions: '120 × 100 × 14.5 cm', active: true },
  { id: 'PLT-003', code: 'HD_PLASTIC_PALLET', name: 'Heavy-Duty Plastic Pallet', tareWeightKg: 18, dimensions: '120 × 100 × 15 cm', active: true },
  { id: 'PLT-004', code: 'EXPORT_2WAY_PALLET', name: 'Two-Way Export Pallet', tareWeightKg: 20, dimensions: '110 × 110 × 13 cm', active: true },
];

const SEED_WEIGHBRIDGES = [
  { id: 'WB-001', code: 'WB-01', name: 'Main Gate Weighbridge 01', location: 'Inside Plant — Entry Gate', capacityKg: 80000, active: true },
  { id: 'WB-002', code: 'WB-02', name: 'North Yard Weighbridge 02', location: 'Inside Plant — North Yard', capacityKg: 60000, active: true },
  { id: 'WB-003', code: 'WB-03', name: 'Dispatch Weighbridge 03', location: 'Inside Plant — Dispatch Gate', capacityKg: 80000, active: true },
  { id: 'WB-004', code: 'WB-04', name: 'Bay Area Weighbridge 04', location: 'Inside Plant — Bay Complex', capacityKg: 100000, active: true },
  { id: 'WB-005', code: 'WB-05', name: 'Outside Gate Weighbridge 05', location: 'Outside Main Gate', capacityKg: 80000, active: true },
  { id: 'WB-006', code: 'WB-06', name: 'Auxiliary Weighbridge 06', location: 'Inside Plant — South Yard', capacityKg: 60000, active: false },
];

const SEED_MICRO_WEIGHBRIDGES = [
  { id: 'MWB-001', code: 'MWB-01', name: 'Micro-Weighbridge 01 — Bay 001', bayId: 'BAY-001', capacityKg: 3000, active: true },
  { id: 'MWB-002', code: 'MWB-02', name: 'Micro-Weighbridge 02 — Bay 002', bayId: 'BAY-002', capacityKg: 3000, active: true },
  { id: 'MWB-003', code: 'MWB-03', name: 'Micro-Weighbridge 03 — Bay 003', bayId: 'BAY-003', capacityKg: 5000, active: true },
  { id: 'MWB-004', code: 'MWB-04', name: 'Micro-Weighbridge 04 — Bay 004', bayId: 'BAY-004', capacityKg: 3000, active: true },
  { id: 'MWB-005', code: 'MWB-05', name: 'Micro-Weighbridge 05 — Bay 005', bayId: 'BAY-005', capacityKg: 5000, active: true },
  { id: 'MWB-006', code: 'MWB-06', name: 'Micro-Weighbridge 06 — Bay 006', bayId: 'BAY-006', capacityKg: 3000, active: true },
  { id: 'MWB-007', code: 'MWB-07', name: 'Micro-Weighbridge 07 — Bay 007', bayId: 'BAY-007', capacityKg: 2000, active: true },
  { id: 'MWB-008', code: 'MWB-08', name: 'Micro-Weighbridge 08 — Bay 008', bayId: 'BAY-008', capacityKg: 5000, active: true },
  { id: 'MWB-009', code: 'MWB-09', name: 'Micro-Weighbridge 09 — Bay 009', bayId: 'BAY-009', capacityKg: 3000, active: true },
  { id: 'MWB-010', code: 'MWB-10', name: 'Micro-Weighbridge 10 — Bay 010', bayId: 'BAY-010', capacityKg: 5000, active: true },
  { id: 'MWB-011', code: 'MWB-11', name: 'Micro-Weighbridge 11 — Bay 012', bayId: 'BAY-012', capacityKg: 3000, active: false },
];

function loadStore() {
  try {
    const raw = localStorage.getItem(MASTER_DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.vehicleTypes) && Array.isArray(parsed.companies)) {
        let changed = false;
        if (!Array.isArray(parsed.materials)) {
          parsed.materials = SEED_MATERIALS;
          changed = true;
        }
        if (!Array.isArray(parsed.containers)) {
          parsed.containers = SEED_CONTAINERS;
          changed = true;
        }
        if (!Array.isArray(parsed.pallets)) {
          parsed.pallets = SEED_PALLETS;
          changed = true;
        }
        if (!Array.isArray(parsed.weighbridges)) {
          parsed.weighbridges = SEED_WEIGHBRIDGES;
          changed = true;
        }
        if (!Array.isArray(parsed.microWeighbridges)) {
          parsed.microWeighbridges = SEED_MICRO_WEIGHBRIDGES;
          changed = true;
        }
        if (changed) {
          localStorage.setItem(MASTER_DATA_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
    }
  } catch {
    // ignore parse errors
  }
  const seed = {
    vehicleTypes: SEED_VEHICLE_TYPES,
    companies: SEED_COMPANIES,
    materials: SEED_MATERIALS,
    containers: SEED_CONTAINERS,
    pallets: SEED_PALLETS,
    weighbridges: SEED_WEIGHBRIDGES,
    microWeighbridges: SEED_MICRO_WEIGHBRIDGES,
  };
  localStorage.setItem(MASTER_DATA_KEY, JSON.stringify(seed));
  return seed;
}

function saveStore(store) {
  localStorage.setItem(MASTER_DATA_KEY, JSON.stringify(store));
  return store;
}

export const adminMasterDataService = {
  getVehicleTypes() {
    return loadStore().vehicleTypes;
  },

  addVehicleType(item) {
    const store = loadStore();
    const next = {
      id: `VT-${String(store.vehicleTypes.length + 1).padStart(3, '0')}`,
      code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      axleConfig: item.axleConfig.trim() || 'Standard',
      maxCapacityKg: Number(item.maxCapacityKg) || 10000,
      active: true,
    };
    store.vehicleTypes = [next, ...store.vehicleTypes];
    return saveStore(store).vehicleTypes;
  },

  toggleVehicleTypeActive(id, active) {
    const store = loadStore();
    store.vehicleTypes = store.vehicleTypes.map((vt) =>
      vt.id === id ? { ...vt, active } : vt
    );
    return saveStore(store).vehicleTypes;
  },

  getCompanies() {
    return loadStore().companies;
  },

  addCompany(item) {
    const store = loadStore();
    const next = {
      id: `CMP-${String(store.companies.length + 1).padStart(3, '0')}`,
      code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      category: item.category || 'Vendor / Outside',
      location: item.location.trim() || '—',
      active: true,
    };
    store.companies = [next, ...store.companies];
    return saveStore(store).companies;
  },

  toggleCompanyActive(id, active) {
    const store = loadStore();
    store.companies = store.companies.map((c) => (c.id === id ? { ...c, active } : c));
    return saveStore(store).companies;
  },

  getMaterials() {
    return loadStore().materials;
  },

  toggleMaterialActive(id, active) {
    const store = loadStore();
    store.materials = store.materials.map((m) => (m.id === id ? { ...m, active } : m));
    return saveStore(store).materials;
  },

  getContainers() {
    return loadStore().containers;
  },

  toggleContainerActive(id, active) {
    const store = loadStore();
    store.containers = store.containers.map((c) => (c.id === id ? { ...c, active } : c));
    return saveStore(store).containers;
  },

  getPallets() {
    return loadStore().pallets;
  },

  togglePalletActive(id, active) {
    const store = loadStore();
    store.pallets = store.pallets.map((p) => (p.id === id ? { ...p, active } : p));
    return saveStore(store).pallets;
  },

  getWeighbridges() {
    return loadStore().weighbridges;
  },

  toggleWeighbridgeActive(id, active) {
    const store = loadStore();
    store.weighbridges = store.weighbridges.map((wb) =>
      wb.id === id ? { ...wb, active } : wb
    );
    return saveStore(store).weighbridges;
  },

  getMicroWeighbridges() {
    return loadStore().microWeighbridges;
  },

  toggleMicroWeighbridgeActive(id, active) {
    const store = loadStore();
    store.microWeighbridges = store.microWeighbridges.map((mwb) =>
      mwb.id === id ? { ...mwb, active } : mwb
    );
    return saveStore(store).microWeighbridges;
  },
};
