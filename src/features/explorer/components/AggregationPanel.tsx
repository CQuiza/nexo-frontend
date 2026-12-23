import { useEffect, useMemo } from 'react'
import { Button } from '@/shared/ui/Button'
import { useExplorerMetadata } from '../api'
import type {
  ExplorerField,
  SourceOp,
  SourceSpec,
  ThematicSpec,
} from '../spec'
import { TimeRangeControl } from './TimeRangeControl'

const inputClass =
  'h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 focus:border-ink-900 focus:outline-none'

const OP_LABELS: { value: SourceOp; label: string }[] = [
  { value: 'count', label: 'Conteo de puntos' },
  { value: 'sum', label: 'Suma' },
  { value: 'avg', label: 'Promedio' },
  { value: 'min', label: 'Mínimo' },
  { value: 'max', label: 'Máximo' },
]

export interface AggregationPanelProps {
  sourceLayers: { dataset_id: string; name: string }[]
  targetFields: ExplorerField[]
  spec: ThematicSpec
  onChange: (spec: ThematicSpec) => void
}

export function AggregationPanel({
  sourceLayers,
  targetFields,
  spec,
  onChange,
}: AggregationPanelProps) {
  const source = spec.source
  const sourceId = source?.dataset_id ?? ''
  const metadataQuery = useExplorerMetadata(sourceId || null)
  const sourceMetadata =
    metadataQuery.data && metadataQuery.data.dataset.id === sourceId
      ? metadataQuery.data
      : undefined
  const numericFields = useMemo(
    () => sourceMetadata?.fields.filter((field) => field.role === 'numeric') ?? [],
    [sourceMetadata],
  )

  useEffect(() => {
    if (!source || source.op === 'count' || source.field) return
    const first = numericFields[0]?.name
    if (first) {
      onChange({ ...spec, source: { ...source, field: first } })
    }
  }, [numericFields, onChange, source, spec])

  function updateSource(next: SourceSpec | undefined) {
    if (next === undefined) {
      const updated: ThematicSpec = { ...spec }
      delete updated.source
      if (updated.field === undefined) {
        const numeric = targetFields.find((field) => field.role === 'numeric')
        const categorical = targetFields.find((field) => field.role === 'categorical')
        if (numeric) {
          updated.field = numeric.name
        } else if (categorical) {
          updated.kind = 'categorical'
          updated.field = categorical.name
          updated.palette = 'cat:default'
          delete updated.method
          delete updated.classes
          delete updated.breaks
        }
      }
      onChange(updated)
      return
    }
    const nextSpec: ThematicSpec = { ...spec }
    delete nextSpec.field
    nextSpec.source = next
    onChange(nextSpec)
  }

  function enable() {
    const firstSource = sourceLayers[0]
    if (!firstSource) return
    const nextSpec: ThematicSpec = { ...spec }
    delete nextSpec.field
    nextSpec.source = { dataset_id: firstSource.dataset_id, op: 'count' }
    if (nextSpec.method === undefined) nextSpec.method = 'quantile'
    if (nextSpec.classes === undefined && nextSpec.method !== 'continuous') {
      nextSpec.classes = 5
    }
    if (nextSpec.palette === undefined) nextSpec.palette = 'seq:blues'
    onChange(nextSpec)
  }

  function changeOp(op: SourceOp) {
    if (!source) return
    if (op === 'count') {
      const next: SourceSpec = { dataset_id: source.dataset_id, op }
      if (source.filters?.length) next.filters = source.filters
      updateSource(next)
      return
    }
    const field = source.field ?? numericFields[0]?.name
    const next: SourceSpec = { dataset_id: source.dataset_id, op }
    if (field) next.field = field
    if (source.filters?.length) next.filters = source.filters
    updateSource(next)
  }

  function changeSourceFilters(filters: string[]) {
    if (!source) return
    const next: SourceSpec = {
      dataset_id: source.dataset_id,
      op: source.op,
    }
    if (source.op !== 'count' && source.field) next.field = source.field
    if (filters.length) next.filters = filters
    updateSource(next)
  }

  return (
    <section className="space-y-2 border border-line-soft bg-canvas p-2.5">
      <h4 className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
        Agregación espacial
      </h4>
      {!source ? (
        <>
          <p className="text-[11px] text-ink-500">
            Cuenta o resume puntos de otra capa dentro de cada polígono.
          </p>
          <Button
            size="sm"
            type="button"
            variant="secondary"
            disabled={!sourceLayers.length}
            onClick={enable}
          >
            Agregar puntos de otra capa
          </Button>
          {!sourceLayers.length ? (
            <p className="text-[10px] text-ink-400">
              No hay otras capas de puntos disponibles.
            </p>
          ) : null}
        </>
      ) : (
        <>
          <label className="block text-[11px] font-semibold text-ink-600">
            Capa de puntos origen
            <select
              aria-label="Capa de puntos origen"
              className={`${inputClass} mt-1`}
              value={source.dataset_id}
              onChange={(event) =>
                updateSource({ dataset_id: event.target.value, op: 'count' })
              }
            >
              {!sourceLayers.some(
                (layer) => layer.dataset_id === source.dataset_id,
              ) ? (
                <option value={source.dataset_id}>
                  Capa actual ({source.dataset_id.slice(0, 8)})
                </option>
              ) : null}
              {sourceLayers.map((layer) => (
                <option key={layer.dataset_id} value={layer.dataset_id}>
                  {layer.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[11px] font-semibold text-ink-600">
            Operación
            <select
              aria-label="Operación de agregación"
              className={`${inputClass} mt-1`}
              value={source.op}
              onChange={(event) => changeOp(event.target.value as SourceOp)}
            >
              {OP_LABELS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          {source.op !== 'count' ? (
            <label className="block text-[11px] font-semibold text-ink-600">
              Campo a agregar
              <select
                aria-label="Campo a agregar"
                className={`${inputClass} mt-1`}
                value={source.field ?? ''}
                disabled={!numericFields.length}
                onChange={(event) =>
                  updateSource({ ...source, field: event.target.value })
                }
              >
                {!source.field ? <option value="">Selecciona…</option> : null}
                {numericFields.map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {sourceMetadata ? (
            <TimeRangeControl
              key={source.dataset_id}
              fields={sourceMetadata.filter_fields}
              filters={source.filters ?? []}
              onFiltersChange={changeSourceFilters}
            />
          ) : metadataQuery.isError ? (
            <p className="text-[11px] text-danger" role="alert">
              No se pudieron cargar los metadatos de la capa origen.
            </p>
          ) : (
            <p className="text-[10px] text-ink-400">
              Cargando metadatos de la capa origen…
            </p>
          )}

          <p className="text-[10px] text-ink-400">
            Conteo y suma devuelven 0 en polígonos sin puntos; promedio, mínimo y
            máximo quedan sin dato.
          </p>
          <Button
            size="sm"
            type="button"
            variant="ghost"
            onClick={() => updateSource(undefined)}
          >
            Quitar agregación
          </Button>
        </>
      )}
    </section>
  )
}
