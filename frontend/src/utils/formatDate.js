// Shared date formatter: turns an ISO date from the API into MM/DD/YYYY.
// Uses UTC so a date stored as midnight UTC doesn't shift to the day before.
export function formatDate(date) {
  if (!date) return ''
  const isoDate = new Date(date)
  if (isNaN(isoDate)) return ''
  const year = isoDate.getUTCFullYear()
  const month = String(isoDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(isoDate.getUTCDate()).padStart(2, '0')
  return `${month}/${day}/${year}`
}
