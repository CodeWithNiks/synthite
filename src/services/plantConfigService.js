const PLANT_CONFIG_KEY = 'synthite_uws_plant_config_v2';

const DEFAULT_CONFIG = {
  plantName: 'TastePark Plant',
  plantCode: 'KAD-01',
  weighbridgeAvailable: true,
  weighbridgeOutsideMainGate: false,
  bayAvailable: true,
  allocatedRelaxationMinutes: 15,
  suspiciousTxnFlagMinutes: 60,
  // Weighbridge weighment timings (minutes; decimals allowed, e.g. 0.08 ≈ 5s)
  weighmentWaitingMinutes: 5 / 60,
  weighmentStabilisingMinutes: 10 / 60,
};

/** Formats a minutes value as "0.08 min (5s)" for display. */
export function formatMinutes(min) {
  const m = Number(min) || 0;
  const label = Number.isInteger(m) ? String(m) : m.toFixed(2).replace(/\.?0+$/, '');
  const secs = Math.round(m * 60);
  return secs < 60 || !Number.isInteger(m) ? `${label} min (${secs}s)` : `${label} min`;
}

export const plantConfigService = {
  getConfig(plantId = 'PLT-KAD-01') {
    try {
      const raw = localStorage.getItem(PLANT_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[plantId]) {
          return { ...DEFAULT_CONFIG, ...parsed[plantId] };
        }
      }
    } catch {
      // ignore parse errors
    }
    return { ...DEFAULT_CONFIG };
  },

  saveConfig(plantId = 'PLT-KAD-01', updates = {}) {
    let all = {};
    try {
      const raw = localStorage.getItem(PLANT_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') all = parsed;
      }
    } catch {
      all = {};
    }

    const next = {
      ...DEFAULT_CONFIG,
      ...(all[plantId] || {}),
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    all[plantId] = next;
    localStorage.setItem(PLANT_CONFIG_KEY, JSON.stringify(all));
    return next;
  },

  resetConfig(plantId = 'PLT-KAD-01') {
    return this.saveConfig(plantId, { ...DEFAULT_CONFIG });
  },
};
