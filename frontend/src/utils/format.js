/**
 * Format a number like ₹1,234.56
 * @param {number|null|undefined} value
 */
export function formatINR(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value));
}

/**
 * Format percentage with sign.
 * @param {number|null|undefined} value
 */
export function formatPct(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

/**
 * Compact large numbers (volume).
 * @param {number|null|undefined} value
 */
export function formatCompactNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(Number(value));
}
