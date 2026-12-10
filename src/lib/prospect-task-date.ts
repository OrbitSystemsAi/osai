export function prospectTaskDateValue(value: string | null): string {
  return value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] || ''
}

export function formatProspectTaskDate(value: string | null): string {
  const dateValue = prospectTaskDateValue(value)
  if (!dateValue) return '—'
  const date = new Date(`${dateValue}T12:00:00`)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}
