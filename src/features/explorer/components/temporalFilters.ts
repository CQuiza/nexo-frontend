import type { ExplorerFilterField } from '../spec'

export interface TemporalRange {
  field: ExplorerFilterField
  from: string
  to: string
}

export function temporalFilterFor(
  field: ExplorerFilterField,
  from: string,
  to: string,
): string {
  const start = field.type === 'datetime' ? `${from}T00:00:00+00:00` : from
  const end = field.type === 'datetime' ? `${to}T23:59:59+00:00` : to
  return `${field.name}:between:${start}|${end}`
}

export function temporalRangeFromFilters(
  filters: string[],
  fields: ExplorerFilterField[],
): TemporalRange | null {
  for (const field of fields) {
    const prefix = `${field.name}:between:`
    const found = filters.find((filter) => filter.startsWith(prefix))
    if (!found) continue
    const [fromRaw, toRaw] = found.slice(prefix.length).split('|')
    if (!fromRaw || !toRaw) continue
    return {
      field,
      from: fromRaw.slice(0, 10),
      to: toRaw.slice(0, 10),
    }
  }
  return null
}

export function removeTemporalFilters(
  filters: string[],
  fieldName: string,
): string[] {
  const operators = ['between', 'gt', 'gte', 'lt', 'lte']
  return filters.filter((filter) => {
    const [name, op] = filter.split(':', 2)
    return !(name === fieldName && operators.includes(op))
  })
}

export function isDateField(field: ExplorerFilterField): boolean {
  return field.type === 'date' || field.type === 'datetime'
}
