// Date helpers. The clinic works in UTC (same as the backend),
// so dates and times are always shown in UTC.

// Today as "YYYY-MM-DD".
export function todayText() {
  return new Date().toISOString().slice(0, 10)
}

// "2026-12-20" + 3 days -> "2026-12-23"
export function addDaysText(dateText, days) {
  const date = new Date(`${dateText}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

// ("2026-12-20", "09:30") -> "2026-12-20T09:30:00.000Z" (sent to the API)
export function toIsoDateTime(dateText, time) {
  return `${dateText}T${time}:00.000Z`
}

// ISO date-time from the API -> "Sun, 20 Dec 2026, 09:30"
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
