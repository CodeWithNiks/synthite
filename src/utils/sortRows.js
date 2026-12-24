/**
 * Shared table sorting for every listing page (used with FilterBar's "Sort by").
 *
 * Option shape: { value, label, get?: (row) => any, dir?: 'asc' | 'desc', compare?: (a, b) => n }
 *  - no `get` / `compare` → keep the original order (e.g. "Default order")
 *  - numbers compare numerically, text compares naturally (A2 < A10); empty values go last
 */
const isEmpty = (v) => v === null || v === undefined || v === '';

function compareValues(a, b) {
  if (isEmpty(a) && isEmpty(b)) return 0;
  if (isEmpty(a)) return 1;
  if (isEmpty(b)) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(b) - Number(a);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

export function sortRows(rows, sortValue, options = []) {
  const opt = options.find((o) => o.value === sortValue) || options[0];
  if (!opt || (!opt.get && !opt.compare) || !Array.isArray(rows)) return rows;
  if (opt.compare) return [...rows].sort(opt.compare);
  const dir = opt.dir === 'desc' ? -1 : 1;
  return [...rows].sort((x, y) => {
    const a = opt.get(x);
    const b = opt.get(y);
    // empty values always last, whatever the direction
    if (isEmpty(a) || isEmpty(b)) return compareValues(a, b);
    return compareValues(a, b) * dir;
  });
}
