/**
 * Small date helpers. Dates are stored as "YYYY-MM-DD" text because SQLite
 * has no dedicated date type and this format sorts and compares correctly.
 */

const pad = (n) => String(n).padStart(2, '0');

/** Today's local date as "YYYY-MM-DD". */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** True only for a real calendar date in "YYYY-MM-DD" format (rejects 2026-02-30). */
export function isValidISODate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  if (y < 1900) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** True if the date is after today. String comparison works for ISO dates. */
export function isFutureDate(text) {
  return text > todayISO();
}

/** "2026-12-07" -> "7 Dec 2026" for nicer display. */
export function formatDisplayDate(text) {
  if (!isValidISODate(text)) return text ?? '';
  const [y, m, d] = text.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1]} ${y}`;
}

/** Builds "S01E05" style labels for episodes. */
export function episodeCode(season, episode) {
  if (!season || !episode) return '';
  return `S${pad(season)}E${pad(episode)}`;
}
