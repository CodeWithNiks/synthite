const BAY_MASTER_STORAGE_KEY = 'synthite_uws_admin_bay_master_v1';

const BAY_ZONES = [
  'Spice Unloading Dock',
  'Oleoresin Dispatch Bay',
  'Bulk Bag Loading Bay',
  'Cold Storage Intake',
  'Micro-Weighment Dock',
  'Container Unloading Bay',
  'Raw Material Receiving',
  'Export Dispatch Dock',
];

const MATERIAL_GROUPS = [
  ['Raw Black Pepper', 'White Pepper'],
  ['Dried Turmeric Fingers', 'Turmeric Powder'],
  ['Chilli Powder Bulk', 'Crushed Chilli'],
  ['Dried Ginger', 'Ginger Oleoresin'],
  ['Cardamom Grade A', 'Nutmeg Whole'],
  ['Marigold Petals', 'Lutein Extract'],
  ['Oleoresin Capsicum Drum', 'Paprika Extract'],
  ['Coriander Seed', 'Cumin Whole'],
];

function buildSeedBays() {
  const list = [];
  for (let i = 1; i <= 200; i += 1) {
    const padded = String(i).padStart(3, '0');
    const zone = BAY_ZONES[(i - 1) % BAY_ZONES.length];
    const materials = MATERIAL_GROUPS[(i - 1) % MATERIAL_GROUPS.length];
    const isActive = i % 7 !== 0; // ~172 active, ~28 inactive
    const isSpecialMicro = i % 3 === 0 || i <= 10; // ~70 special micro-weighment enabled
    const relaxationBeforeMin = [15, 20, 30, 30, 45][i % 5];
    const relaxationAfterMin = [15, 30, 30, 45, 60][i % 5];

    list.push({
      id: `BAY-${padded}`,
      bayId: `BAY-${padded}`,
      bayName: `Bay ${padded} — ${zone}`,
      materials,
      active: isActive,
      specialMicroWeighment: isSpecialMicro,
      relaxationBeforeMin,
      relaxationAfterMin,
    });
  }
  return list;
}

export const bayMasterService = {
  getAll() {
    try {
      const raw = localStorage.getItem(BAY_MASTER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((b, idx) => ({
            ...b,
            relaxationBeforeMin: b.relaxationBeforeMin ?? [15, 20, 30, 30, 45][(idx + 1) % 5],
            relaxationAfterMin: b.relaxationAfterMin ?? [15, 30, 30, 45, 60][(idx + 1) % 5],
          }));
        }
      }
    } catch {
      // ignore parse errors
    }
    const seed = buildSeedBays();
    localStorage.setItem(BAY_MASTER_STORAGE_KEY, JSON.stringify(seed));
    return seed;
  },

  updateBay(bayId, updates) {
    const all = this.getAll();
    const updated = all.map((b) => (b.bayId === bayId ? { ...b, ...updates } : b));
    localStorage.setItem(BAY_MASTER_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  },
};
