import { useEffect, useRef, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import type { ExplorerFilterField } from '../spec'
import { PlaybackControls } from './PlaybackControls'
import {
  isDateField,
  removeTemporalFilters,
  temporalFilterFor,
  temporalRangeFromFilters,
} from './temporalFilters'

const inputClass =
  'h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-900 focus:outline-none'

export interface TimeRangeControlProps {
  fields: ExplorerFilterField[]
  filters: string[]
  onFiltersChange: (filters: string[]) => void
}

export function TimeRangeControl({
  fields,
  filters,
  onFiltersChange,
}: TimeRangeControlProps) {
  const temporalFields = fields.filter(isDateField)
  const initialRange = temporalRangeFromFilters(filters, temporalFields)
  const [fieldName, setFieldName] = useState(
    initialRange?.field.name ?? temporalFields[0]?.name ?? '',
  )
  const [from, setFrom] = useState(initialRange?.from ?? '')
  const [to, setTo] = useState(initialRange?.to ?? '')
  const [error, setError] = useState<string | null>(null)
  const filtersRef = useRef(filters)
  filtersRef.current = filters
  const onFiltersChangeRef = useRef(onFiltersChange)
  onFiltersChangeRef.current = onFiltersChange

  const field = temporalFields.find((item) => item.name === fieldName) ?? null

  useEffect(() => {
    setError(null)
  }, [fieldName, from, to])

  if (!temporalFields.length) {
    return (
      <p className="text-[11px] text-ink-400">
        La capa origen no tiene campos de fecha para filtrar.
      </p>
    )
  }

  function validate(): boolean {
    if (!field) {
      setError('Selecciona un campo temporal.')
      return false
    }
    if (!from || !to) {
      setError('Ingresa la fecha inicial y final.')
      return false
    }
    if (from > to) {
      setError('La fecha inicial debe ser anterior o igual a la final.')
      return false
    }
    return true
  }

  function applyRange() {
    if (!validate() || !field) return
    const next = [
      ...removeTemporalFilters(filtersRef.current, field.name),
      temporalFilterFor(field, from, to),
    ]
    onFiltersChange(next)
  }

  function clearRange() {
    if (!field) return
    onFiltersChange(removeTemporalFilters(filtersRef.current, field.name))
  }

  function applyWindow(windowFrom: string, windowTo: string) {
    if (!field) return
    const next = [
      ...removeTemporalFilters(filtersRef.current, field.name),
      temporalFilterFor(field, windowFrom, windowTo),
    ]
    onFiltersChangeRef.current(next)
  }

  const hasApplied = filters.some((filter) => {
    const [name] = filter.split(':', 1)
    return field && name === field.name && filter.includes(':between:')
  })

  return (
    <div className="space-y-1.5 border-t border-line-soft pt-2">
      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-600">
        Rango temporal (origen)
      </p>
      <select
        aria-label="Campo temporal"
        className={inputClass}
        value={fieldName}
        onChange={(event) => setFieldName(event.target.value)}
      >
        {temporalFields.map((item) => (
          <option key={item.name} value={item.name}>
            {item.label}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-1.5">
        <label className="text-[10px] text-ink-500">
          Desde
          <input
            aria-label="Desde"
            type="date"
            className={`${inputClass} mt-0.5`}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>
        <label className="text-[10px] text-ink-500">
          Hasta
          <input
            aria-label="Hasta"
            type="date"
            className={`${inputClass} mt-0.5`}
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
      </div>
      {error ? (
        <p className="text-[11px] text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-1.5">
        <Button size="sm" type="button" variant="secondary" onClick={applyRange}>
          Aplicar rango
        </Button>
        {hasApplied ? (
          <Button size="sm" type="button" variant="ghost" onClick={clearRange}>
            Quitar rango
          </Button>
        ) : null}
        {field ? (
          <PlaybackControls
            field={field}
            from={from}
            to={to}
            onWindow={applyWindow}
          />
        ) : null}
      </div>
      {from && to && field ? (
        <p className="text-[10px] text-ink-400">
          La reproducción avanza una ventana de 30 días sobre el rango indicado.
        </p>
      ) : null}
    </div>
  )
}
