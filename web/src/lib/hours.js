/**
 * hours.js - open-hours helpers. Hours look like {"mon":"09:00-17:00","tue":null,...}.
 * A place with no hours (null) is treated as always open.
 */
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_LABELS = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

/** @returns {boolean} true if the place has hours for today's weekday */
export function isOpenToday(hours, now = new Date()) {
  if (!hours) return true;
  return Boolean(hours[DAYS[now.getDay()]]);
}

/** @returns {boolean} true if open at this exact time */
export function isOpenNow(hours, now = new Date()) {
  if (!hours) return true;
  const range = hours[DAYS[now.getDay()]];
  if (!range) return false;
  const [open, close] = range.split('-');
  const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return t >= open && t < close;
}

/** @returns {string} weekday key (mon..sun) for a YYYY-MM-DD date */
export function dayKey(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()];
}
