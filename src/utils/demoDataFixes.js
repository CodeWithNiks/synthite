/**
 * One-time fixes for demo data already saved in the browser (localStorage).
 * Seeded records keep old values after the seed source is corrected, so stored
 * copies are patched here once at start-up.
 */
const FIXES_FLAG = 'uws_demo_data_fixes_v1';

// Malformed seeded plate numbers → corrected Indian-format numbers.
const PLATE_FIXES = {
  KL17P91015: 'KL17P9101',
};

export function applyDemoDataFixes() {
  try {
    if (localStorage.getItem(FIXES_FLAG)) return;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      let next = raw;
      for (const [bad, good] of Object.entries(PLATE_FIXES)) next = next.split(bad).join(good);
      if (next !== raw) localStorage.setItem(key, next);
    }
    localStorage.setItem(FIXES_FLAG, '1');
  } catch {
    // storage unavailable — nothing to fix
  }
}
