/**
 * Invoice quantities and weights are always shown in KG.
 * Older records saved in MT are converted (× 1000); other legacy units are shown as KG.
 *
 *   formatQuantityKg(12, 'MT') → '12,000 KG'
 *   formatQuantityKg(450)      → '450 KG'
 */
export function toKg(quantity, unit) {
  const n = Number(quantity);
  if (quantity === '' || quantity == null || Number.isNaN(n)) return null;
  return String(unit || '').toUpperCase() === 'MT' ? n * 1000 : n;
}

export function formatQuantityKg(quantity, unit, fallback = '—') {
  const kg = toKg(quantity, unit);
  return kg == null ? fallback : `${kg.toLocaleString()} KG`;
}
