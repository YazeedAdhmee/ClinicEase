// Date and time helpers.
// All clinic times are handled in UTC (see DECISIONS.md), so results are the
// same on every computer and server, whatever its local time zone.
const SLOT_MINUTES = 30; // BR-04
const MAX_DAYS_AHEAD = 30; // BR-03
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// "09:30" -> 570 (minutes after midnight)
function timeToMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// 570 -> "09:30"
function minutesToTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// "2026-12-20" -> Date at 00:00 UTC. Returns null for invalid input
// such as "2026-02-30" or "20-12-2026".
function parseDate(text) {
  if (typeof text !== 'string' || !DATE_PATTERN.test(text)) {
    return null;
  }
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || toDateText(date) !== text) {
    return null;
  }
  return date;
}

// ("2026-12-20", "09:30") -> Date 2026-12-20 09:30 UTC
function combineDateAndTime(dateText, time) {
  return new Date(`${dateText}T${time}:00.000Z`);
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addDays(date, days) {
  return addMinutes(date, days * 24 * 60);
}

// Date -> "2026-12-20"
function toDateText(date) {
  return date.toISOString().slice(0, 10);
}

// Date -> "09:30"
function toTimeText(date) {
  return date.toISOString().slice(11, 16);
}

module.exports = {
  SLOT_MINUTES,
  MAX_DAYS_AHEAD,
  TIME_PATTERN,
  timeToMinutes,
  minutesToTime,
  parseDate,
  combineDateAndTime,
  addMinutes,
  addDays,
  toDateText,
  toTimeText,
};
