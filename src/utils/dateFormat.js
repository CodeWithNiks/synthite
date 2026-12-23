/**
 * Shared date / time display format for the whole app.
 *
 *   formatDate('2026-08-23')            → '23-Aug-2026'
 *   formatTime('15:06')                 → '3:06 PM'
 *   formatDateTime('2026-08-23 15:06')  → '23-Aug-2026 3:06 PM'
 *   formatDateTime(isoDate, '15:06')    → date from the first value, time from the second
 *
 * Accepts Date objects, ISO strings, 'YYYY-MM-DD', 'YYYY-MM-DD HH:MM' and 'HH:MM[:SS]'.
 * Plain date / time text is shown as written (no timezone shift); only full timestamps
 * without a separate time are converted to local time. Empty / invalid input → fallback.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const TIME_RE = /^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([AaPp][Mm]))?$/;
const NAIVE_DT_RE = /^\d{4}-\d{2}-\d{2}[ T](\d{1,2}:\d{2}(?::\d{2})?)$/; // no timezone

const pad = (n) => String(n).padStart(2, '0');

function toDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return toDate(new Date(value));
  if (typeof value === 'string' && value.trim()) return toDate(new Date(value.trim()));
  return null;
}

function clock(h, m) {
  const hour = Number(h);
  if (Number.isNaN(hour)) return null;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${pad(m)} ${suffix}`;
}

/** '23-Aug-2026' */
export function formatDate(value, fallback = '—') {
  if (value == null || value === '') return fallback;
  if (typeof value === 'string') {
    const m = DATE_RE.exec(value.trim());
    if (m) return `${m[3]}-${MONTHS[Number(m[2]) - 1]}-${m[1]}`;
  }
  const d = toDate(value);
  return d ? `${pad(d.getDate())}-${MONTHS[d.getMonth()]}-${d.getFullYear()}` : fallback;
}

/** '3:06 PM' */
export function formatTime(value, fallback = '—') {
  if (value == null || value === '') return fallback;
  if (typeof value === 'string') {
    const s = value.trim();
    const t = TIME_RE.exec(s);
    if (t) {
      if (t[3]) return `${Number(t[1]) % 12 || 12}:${t[2]} ${t[3].toUpperCase()}`;
      return clock(t[1], t[2]) || fallback;
    }
    const naive = NAIVE_DT_RE.exec(s);
    if (naive) return formatTime(naive[1], fallback);
  }
  const d = toDate(value);
  return d ? clock(d.getHours(), d.getMinutes()) : fallback;
}

/** '23-Aug-2026 3:06 PM' — pass `time` when the time is stored separately. */
export function formatDateTime(value, time, fallback = '—') {
  if ((value == null || value === '') && !time) return fallback;
  const datePart = formatDate(value, '');
  const timePart = time ? formatTime(time, '') : formatTime(value, '');
  return [datePart, timePart].filter(Boolean).join(' ') || fallback;
}
