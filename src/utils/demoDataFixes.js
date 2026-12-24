/**
 * One-time fixes for demo data already saved in the browser (localStorage).
 * Seeded records keep old values after the seed source is corrected, so stored
 * copies are patched here once at start-up.
 */
const FIXES_FLAG = 'uws_demo_data_fixes_v3';

// Stored demo values → corrected values (malformed plates, renamed labels).
const PLATE_FIXES = {
  KL17P91015: 'KL17P9101',
  // company category labels
  '"Inside Company"': '"Serving Company"',
  '"Vendor / Outside"': '"Vendor Company"',
  // gate operator role names
  '"Main Exit Gate Operator"': '"Gate Exit Operator"',
  '"Main Entry Gate Operator"': '"Gate Entry Operator"',
  '"Main Exit Gate Clearance"': '"Gate Exit Clearance"',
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
