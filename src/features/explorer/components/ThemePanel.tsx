import { useEffect, useState } from 'react'
import { ArrowUpDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/shared/ui/Button'
import {
  formatNumber,
  type ExplorerAnalysis,
  type ExplorerCatalog,
  type ExplorerField,
  type ExplorerKind,
  type ExplorerMetadata,
  type SteppedClass,
  type ThematicSpec,
  type ValueRef,
} from '../spec'
import { AggregationPanel } from './AggregationPanel'
import { ValueRefEditor } from './ValueRefEditor'

const inputClass =
  'h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-900 focus:outline-none'

const FILTER_OPS: { value: string; label: string }[] = [
  { value: 'eq', label: 'igual' },
  { value: 'neq', label: 'distinto' },
  { value: 'contains', label: 'contiene' },
  { value: 'gt', label: '>' },
  { value: 'gte', label: '≥' },
  { value: 'lt', label: '<' },
  { value: 'lte', label: '≤' },
  { value: 'between', label: 'entre' },
  { value: 'is_null', label: 'es nulo' },
]

function equalSuggestions(
  minimum: number | null | undefined,
  maximum: number | null | undefined,
  classes: number,
): number[] {
  if (classes <= 1) return []
  if (minimum !== null && minimum !== undefined && maximum !== null && maximum !== undefined) {
    if (maximum > minimum) {
      return Array.from(
        { length: classes - 1 },
        (_item, index) => minimum + ((index + 1) * (maximum - minimum)) / classes,
      )
    }
  }
  return Array.from({ length: classes - 1 }, (_item, index) => index + 1)
}

function suggestedBreaks(
  spec: ThematicSpec,
  analysis: ExplorerAnalysis | null,
): number[] {
  if (spec.breaks?.length) return spec.breaks
  const classes = spec.classes ?? 5
  if (analysis?.classification.type === 'stepped') {
    const uppers = analysis.classification.classes
      .slice(0, -1)
      .map((item) => item.upper)
      .filter((item): item is number => item !== null)
    if (uppers.length === classes - 1) return uppers
  }
  return equalSuggestions(
    analysis?.stats.min,
    analysis?.stats.max,
    classes,
  )
}

function suggestAxis(
  explicit: number[] | undefined,
  classesFromAnalysis: SteppedClass[] | undefined,
  minimum: number | null | undefined,
  maximum: number | null | undefined,
  classes: number,
): number[] {
  if (explicit?.length === classes - 1) return explicit
  if (classesFromAnalysis && classesFromAnalysis.length === classes) {
    const uppers = classesFromAnalysis
      .slice(0, -1)
      .map((item) => item.upper)
      .filter((item): item is number => item !== null)
    if (uppers.length === classes - 1) return uppers
  }
  return equalSuggestions(minimum, maximum, classes)
}

function formatBreaks(values: number[]): string {
  return values.map((value) => String(Number(value.toFixed(4)))).join(', ')
}

function parseBreaksText(text: string): number[] {
  return text
    .split(/[,;\s]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map(Number)
}

function clampPx(value: number): number {
  if (!Number.isFinite(value)) return 4
  return Math.min(40, Math.max(1, Math.round(value)))
}

export interface ThemePanelProps {
  metadata: ExplorerMetadata
  catalog: ExplorerCatalog
  spec: ThematicSpec
  analysis: ExplorerAnalysis | null
  onChange: (spec: ThematicSpec) => void
  sourceLayers?: { dataset_id: string; name: string }[]
}

export function ThemePanel({
  metadata,
  catalog,
  spec,
  analysis,
  onChange,
  sourceLayers = [],
}: ThemePanelProps) {
  const [manualText, setManualText] = useState('')
  const [manualError, setManualError] = useState<string | null>(null)
  const [manualXText, setManualXText] = useState('')
  const [manualYText, setManualYText] = useState('')
  const [manualXYError, setManualXYError] = useState<string | null>(null)
  const [filterField, setFilterField] = useState('')
  const [filterOp, setFilterOp] = useState('eq')
  const [filterValue, setFilterValue] = useState('')
  const [filterValue2, setFilterValue2] = useState('')
  const [filterError, setFilterError] = useState<string | null>(null)

  const classes = spec.classes ?? 5
  const filters = spec.filters ?? []
  const opacity = spec.opacity ?? 0.8
  const numericFields = metadata.fields.filter((field) => field.role === 'numeric')
  const categoricalFields = metadata.fields.filter((field) => field.role === 'categorical')
  const geometryRole = metadata.dataset.geometry_role
  const kindOptions = catalog.kinds.filter(
    (kind) => !kind.geometry || kind.geometry.includes(geometryRole),
  )
  const kindDef = catalog.kinds.find((item) => item.id === spec.kind)
  const allowedPaletteTypes = kindDef?.palette_types ?? []
  const paletteOptions = catalog.palettes.filter((item) =>
    allowedPaletteTypes.includes(item.type),
  )
  const bivariatePalettes = catalog.palettes.filter((item) => item.type === 'bivariate')
  const bivariateSizes = Array.from(
    new Set(bivariatePalettes.map((item) => item.size ?? 3)),
  ).sort((left, right) => left - right)
  const methodOptions = catalog.methods.filter((method) =>
    spec.kind === 'bivariate' ? method.id !== 'continuous' : true,
  )
  const sizeMin = spec.size?.min_px ?? 4
  const sizeMax = spec.size?.max_px ?? 18

  useEffect(() => {
    if (
      (spec.kind !== 'graduated' && spec.kind !== 'color_size') ||
      spec.method !== 'manual'
    ) {
      return
    }
    setManualText(formatBreaks(suggestedBreaks(spec, analysis)))
    setManualError(null)
  }, [spec, analysis])

  useEffect(() => {
    if (spec.kind !== 'bivariate' || spec.method !== 'manual') return
    const axisClasses = spec.classes ?? 3
    const classification = analysis?.classification
    const xClasses =
      classification?.type === 'bivariate' ? classification.x.classes : undefined
    const yClasses =
      classification?.type === 'bivariate' ? classification.y.classes : undefined
    setManualXText(
      formatBreaks(
        suggestAxis(
          spec.breaks_x,
          xClasses,
          analysis?.stats.min,
          analysis?.stats.max,
          axisClasses,
        ),
      ),
    )
    setManualYText(
      formatBreaks(
        suggestAxis(
          spec.breaks_y,
          yClasses,
          analysis?.stats_y?.min,
          analysis?.stats_y?.max,
          axisClasses,
        ),
      ),
    )
    setManualXYError(null)
  }, [spec, analysis])

  function canUseKind(kind: ExplorerKind): boolean {
    if (kind === 'categorical') return categoricalFields.length > 0
    if (kind === 'graduated' || kind === 'proportional') return numericFields.length > 0
    if (kind === 'bivariate' || kind === 'color_size') return numericFields.length >= 2
    return true
  }

  function changeKind(nextKind: ExplorerKind) {
    if (!canUseKind(nextKind)) return
    const base = { v: 1 as const, opacity, filters }
    const first = numericFields[0]?.name
    const second = numericFields[1]?.name
    if (nextKind === 'categorical') {
      const categorical = categoricalFields[0]?.name
      if (!categorical) return
      onChange({ ...base, kind: 'categorical', field: categorical, palette: 'cat:default' })
      return
    }
    if (nextKind === 'heatmap') {
      onChange({ ...base, kind: 'heatmap', palette: 'heat:default' })
      return
    }
    if (!first) return
    if (nextKind === 'proportional') {
      onChange({
        ...base,
        kind: 'proportional',
        field: first,
        palette: 'seq:blues',
        size: { min_px: 4, max_px: 18 },
      })
      return
    }
    if ((nextKind === 'bivariate' || nextKind === 'color_size') && !second) return
    if (nextKind === 'bivariate') {
      onChange({
        ...base,
        kind: 'bivariate',
        field_x: first,
        field_y: second,
        method: 'quantile',
        classes: 3,
        palette: 'biv:blue_red',
      })
      return
    }
    if (nextKind === 'color_size') {
      onChange({
        ...base,
        kind: 'color_size',
        field: first,
        size_field: second,
        method: 'quantile',
        classes: 5,
        palette: 'seq:blues',
        size: { min_px: 4, max_px: 18 },
      })
      return
    }
    onChange({
      ...base,
      kind: 'graduated',
      field: first,
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
    })
  }

  function changeField(name: string) {
    const nextField = metadata.fields.find((item) => item.name === name)
    if (!nextField) return
    if (nextField.role === 'categorical') {
      onChange({
        v: 1,
        kind: 'categorical',
        field: name,
        palette: 'cat:default',
        opacity,
        filters,
      })
      return
    }
    onChange({
      v: 1,
      kind: 'graduated',
      field: name,
      method: 'quantile',
      classes: 5,
      palette: 'seq:blues',
      opacity,
      filters,
    })
  }

  function changeMethod(method: ThematicSpec['method']) {
    if (!method) return
    const next: ThematicSpec = { ...spec, method }
    if (method === 'continuous') {
      delete next.classes
      delete next.breaks
    } else if (method === 'manual') {
      next.classes = spec.classes ?? 5
    } else {
      next.classes = spec.classes ?? 5
      delete next.breaks
    }
    onChange(next)
  }

  function applyManualBreaks() {
    const parts = parseBreaksText(manualText)
    if (parts.length !== classes - 1) {
      setManualError(`Ingresa exactamente ${classes - 1} cortes para ${classes} clases.`)
      return
    }
    if (parts.some((item) => !Number.isFinite(item))) {
      setManualError('Todos los cortes deben ser números finitos.')
      return
    }
    if (parts.some((item, index) => index > 0 && item <= parts[index - 1])) {
      setManualError('Los cortes deben ser estrictamente crecientes.')
      return
    }
    const { min, max } = analysis?.stats ?? { min: null, max: null }
    if (min !== null && max !== null) {
      if (parts.some((item) => item < min || item > max)) {
        setManualError(`Los cortes deben estar entre ${formatNumber(min)} y ${formatNumber(max)}.`)
        return
      }
    }
    setManualError(null)
    onChange({ ...spec, method: 'manual', classes, breaks: parts })
  }

  function applyBivariateManual() {
    const axisClasses = spec.classes ?? 3
    const xs = parseBreaksText(manualXText)
    const ys = parseBreaksText(manualYText)
    if (xs.length !== axisClasses - 1 || ys.length !== axisClasses - 1) {
      setManualXYError(`Ingresa exactamente ${axisClasses - 1} cortes por eje.`)
      return
    }
    if ([...xs, ...ys].some((item) => !Number.isFinite(item))) {
      setManualXYError('Todos los cortes deben ser números finitos.')
      return
    }
    if (
      xs.some((item, index) => index > 0 && item <= xs[index - 1]) ||
      ys.some((item, index) => index > 0 && item <= ys[index - 1])
    ) {
      setManualXYError('Los cortes deben ser estrictamente crecientes en cada eje.')
      return
    }
    const xMin = analysis?.stats.min
    const xMax = analysis?.stats.max
    const yMin = analysis?.stats_y?.min
    const yMax = analysis?.stats_y?.max
    if (
      xMin !== null &&
      xMin !== undefined &&
      xMax !== null &&
      xMax !== undefined &&
      xs.some((item) => item < xMin || item > xMax)
    ) {
      setManualXYError('Los cortes X están fuera del rango de datos.')
      return
    }
    if (
      yMin !== null &&
      yMin !== undefined &&
      yMax !== null &&
      yMax !== undefined &&
      ys.some((item) => item < yMin || item > yMax)
    ) {
      setManualXYError('Los cortes Y están fuera del rango de datos.')
      return
    }
    setManualXYError(null)
    onChange({ ...spec, method: 'manual', breaks_x: xs, breaks_y: ys })
  }

  function addFilter() {
    setFilterError(null)
    if (!filterField) {
      setFilterError('Selecciona un campo para el filtro.')
      return
    }
    if (filters.length >= catalog.limits.max_filters) {
      setFilterError(`Máximo ${catalog.limits.max_filters} filtros.`)
      return
    }
    let value = 'true'
    if (filterOp === 'between') {
      if (!filterValue || !filterValue2) {
        setFilterError('El filtro entre requiere dos valores.')
        return
      }
      value = `${filterValue}|${filterValue2}`
    } else if (filterOp !== 'is_null') {
      if (!filterValue) {
        setFilterError('Ingresa un valor para el filtro.')
        return
      }
      value = filterValue
    }
    const next = `${filterField}:${filterOp}:${value}`
    if (!filters.includes(next)) {
      onChange({ ...spec, filters: [...filters, next] })
    }
    setFilterValue('')
    setFilterValue2('')
  }

  function removeFilter(filter: string) {
    onChange({ ...spec, filters: filters.filter((item) => item !== filter) })
  }

  const fieldValue: ValueRef | undefined = spec.field
  const showClassification =
    spec.kind === 'graduated' || spec.kind === 'color_size'
  const canInvertGradient =
    spec.kind === 'graduated' ||
    spec.kind === 'proportional' ||
    spec.kind === 'color_size' ||
    spec.kind === 'heatmap'

  return (
    <section className="space-y-4 border border-line bg-surface p-4">
      <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
        <SlidersHorizontal className="h-4 w-4 text-gold" aria-hidden />
        Tema
      </h3>

      <label className="block text-[11px] font-semibold text-ink-600">
        Tipo de mapa
        <select
          aria-label="Tipo de mapa"
          className={`${inputClass} mt-1`}
          value={spec.kind}
          onChange={(event) => changeKind(event.target.value as ExplorerKind)}
        >
          {kindOptions.map((kind) => (
            <option key={kind.id} value={kind.id} disabled={!canUseKind(kind.id)}>
              {kind.label}
            </option>
          ))}
        </select>
      </label>

      {spec.kind === 'categorical' ? (
        <label className="block text-[11px] font-semibold text-ink-600">
          Campo
          <select
            aria-label="Campo temático"
            className={`${inputClass} mt-1`}
            value={typeof fieldValue === 'string' ? fieldValue : ''}
            onChange={(event) => changeField(event.target.value)}
          >
            {categoricalFields.map((field) => (
              <option key={field.name} value={field.name}>
                {field.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {spec.kind === 'graduated' && !spec.source ? (
        <ValueRefEditor
          label="Campo temático"
          fields={metadata.fields}
          value={fieldValue}
          onChange={(value) => {
            if (value === undefined) return
            if (
              typeof value === 'string' &&
              metadata.fields.find((field) => field.name === value)?.role === 'categorical'
            ) {
              changeField(value)
              return
            }
            onChange({ ...spec, field: value })
          }}
          categoricalFields={categoricalFields}
          onSelectCategorical={changeField}
        />
      ) : null}

      {spec.kind === 'graduated' && metadata.dataset.geometry_role === 'polygon' ? (
        <AggregationPanel
          sourceLayers={sourceLayers}
          targetFields={metadata.fields}
          spec={spec}
          onChange={onChange}
        />
      ) : null}

      {spec.kind === 'proportional' ? (
        <ValueRefEditor
          label="Campo temático"
          fields={metadata.fields}
          value={fieldValue}
          onChange={(value) => {
            if (value !== undefined) onChange({ ...spec, field: value })
          }}
        />
      ) : null}

      {spec.kind === 'color_size' ? (
        <>
          <ValueRefEditor
            label="Campo temático"
            fields={metadata.fields}
            value={spec.field}
            onChange={(value) => {
              if (value !== undefined) onChange({ ...spec, field: value })
            }}
          />
          <ValueRefEditor
            label="Campo de tamaño"
            fields={metadata.fields}
            value={spec.size_field}
            onChange={(value) => {
              if (value !== undefined) onChange({ ...spec, size_field: value })
            }}
          />
        </>
      ) : null}

      {spec.kind === 'bivariate' ? (
        <>
          <ValueRefEditor
            label="Variable X"
            fields={metadata.fields}
            value={spec.field_x}
            onChange={(value) => {
              if (value !== undefined) onChange({ ...spec, field_x: value })
            }}
          />
          <ValueRefEditor
            label="Variable Y"
            fields={metadata.fields}
            value={spec.field_y}
            onChange={(value) => {
              if (value !== undefined) onChange({ ...spec, field_y: value })
            }}
          />
        </>
      ) : null}

      {spec.kind === 'heatmap' ? (
        <ValueRefEditor
          label="Campo de peso (opcional)"
          fields={metadata.fields}
          value={fieldValue}
          allowEmpty
          emptyLabel="Sin peso (densidad simple)"
          onChange={(value) => {
            const next = { ...spec }
            if (value === undefined) delete next.field
            else next.field = value
            onChange(next)
          }}
        />
      ) : null}

      {showClassification || spec.kind === 'bivariate' ? (
        <label className="block text-[11px] font-semibold text-ink-600">
          Método de clasificación
          <select
            aria-label="Método de clasificación"
            className={`${inputClass} mt-1`}
            value={spec.method ?? 'quantile'}
            onChange={(event) =>
              changeMethod(event.target.value as ThematicSpec['method'])
            }
          >
            {methodOptions.map((method) => (
              <option key={method.id} value={method.id}>
                {method.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {spec.kind === 'bivariate' ? (
        <label className="block text-[11px] font-semibold text-ink-600">
          Clases por eje
          <select
            aria-label="Número de clases"
            className={`${inputClass} mt-1`}
            value={spec.classes ?? bivariateSizes[0] ?? 3}
            onChange={(event) => {
              const nextClasses = Number(event.target.value)
              const nextPalette =
                bivariatePalettes.find((item) => (item.size ?? 3) === nextClasses)?.id ??
                spec.palette
              const next: ThematicSpec = {
                ...spec,
                classes: nextClasses,
                palette: nextPalette,
              }
              delete next.breaks_x
              delete next.breaks_y
              onChange(next)
            }}
          >
            {bivariateSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {showClassification && spec.method !== 'continuous' ? (
        <label className="block text-[11px] font-semibold text-ink-600">
          Clases
          <select
            aria-label="Número de clases"
            className={`${inputClass} mt-1`}
            value={classes}
            onChange={(event) => {
              const next: ThematicSpec = {
                ...spec,
                classes: Number(event.target.value),
              }
              if (spec.method === 'manual') delete next.breaks
              onChange(next)
            }}
          >
            {Array.from(
              {
                length: catalog.limits.max_classes - catalog.limits.min_classes + 1,
              },
              (_item, index) => catalog.limits.min_classes + index,
            ).map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {spec.kind === 'graduated' || spec.kind === 'color_size' ? (
        spec.method === 'manual' ? (
          <div className="space-y-2 border border-line-soft bg-canvas p-2.5">
            <label className="block text-[11px] font-semibold text-ink-600">
              Cortes manuales ({classes - 1})
              <input
                aria-label="Cortes manuales"
                className={`${inputClass} mt-1`}
                value={manualText}
                onChange={(event) => setManualText(event.target.value)}
                placeholder="p. ej. 100, 250, 500"
              />
            </label>
            {manualError ? (
              <p className="text-[11px] text-danger" role="alert">
                {manualError}
              </p>
            ) : null}
            <Button size="sm" type="button" onClick={applyManualBreaks}>
              Aplicar cortes
            </Button>
          </div>
        ) : null
      ) : null}

      {spec.kind === 'bivariate' && spec.method === 'manual' ? (
        <div className="space-y-2 border border-line-soft bg-canvas p-2.5">
          <label className="block text-[11px] font-semibold text-ink-600">
            Cortes X ({(spec.classes ?? 3) - 1})
            <input
              aria-label="Cortes X"
              className={`${inputClass} mt-1`}
              value={manualXText}
              onChange={(event) => setManualXText(event.target.value)}
            />
          </label>
          <label className="block text-[11px] font-semibold text-ink-600">
            Cortes Y ({(spec.classes ?? 3) - 1})
            <input
              aria-label="Cortes Y"
              className={`${inputClass} mt-1`}
              value={manualYText}
              onChange={(event) => setManualYText(event.target.value)}
            />
          </label>
          {manualXYError ? (
            <p className="text-[11px] text-danger" role="alert">
              {manualXYError}
            </p>
          ) : null}
          <Button size="sm" type="button" onClick={applyBivariateManual}>
            Aplicar cortes
          </Button>
        </div>
      ) : null}

      <label className="block text-[11px] font-semibold text-ink-600">
        Paleta
        <select
          aria-label="Paleta de color"
          className={`${inputClass} mt-1`}
          value={spec.palette ?? paletteOptions[0]?.id ?? ''}
          onChange={(event) => {
            const paletteId = event.target.value
            if (spec.kind === 'bivariate') {
              const palette = catalog.palettes.find((item) => item.id === paletteId)
              const next: ThematicSpec = {
                ...spec,
                palette: paletteId,
                classes: palette?.size ?? spec.classes ?? 3,
              }
              delete next.breaks_x
              delete next.breaks_y
              onChange(next)
              return
            }
            onChange({ ...spec, palette: paletteId })
          }}
        >
          {paletteOptions.map((palette) => (
            <option key={palette.id} value={palette.id}>
              {palette.label}
            </option>
          ))}
        </select>
      </label>

      {canInvertGradient ? (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            type="button"
            variant={spec.invert ? 'primary' : 'secondary'}
            aria-pressed={Boolean(spec.invert)}
            onClick={() => onChange({ ...spec, invert: !spec.invert })}
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden />
            Invertir gradiente
          </Button>
          {spec.invert ? (
            <span className="text-[10px] font-semibold text-ink-500">
              Gradiente invertido
            </span>
          ) : null}
        </div>
      ) : null}

      {spec.kind === 'proportional' || spec.kind === 'color_size' ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[11px] font-semibold text-ink-600">
            Tamaño mínimo (px)
            <input
              aria-label="Tamaño mínimo (px)"
              type="number"
              min={1}
              max={40}
              className={`${inputClass} mt-1`}
              value={sizeMin}
              onChange={(event) =>
                onChange({
                  ...spec,
                  size: {
                    min_px: clampPx(Number(event.target.value)),
                    max_px: sizeMax,
                  },
                })
              }
            />
          </label>
          <label className="block text-[11px] font-semibold text-ink-600">
            Tamaño máximo (px)
            <input
              aria-label="Tamaño máximo (px)"
              type="number"
              min={1}
              max={40}
              className={`${inputClass} mt-1`}
              value={sizeMax}
              onChange={(event) =>
                onChange({
                  ...spec,
                  size: {
                    min_px: sizeMin,
                    max_px: clampPx(Number(event.target.value)),
                  },
                })
              }
            />
          </label>
        </div>
      ) : null}

      <label className="block text-[11px] font-semibold text-ink-600">
        Opacidad {Math.round(opacity * 100)}%
        <input
          aria-label="Opacidad"
          className="mt-1 w-full"
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={opacity}
          onChange={(event) =>
            onChange({ ...spec, opacity: Number(event.target.value) })
          }
        />
      </label>

      <div className="border-t border-line-soft pt-3">
        <h4 className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
          Filtros ({filters.length}/{catalog.limits.max_filters})
        </h4>
        {filters.length ? (
          <ul className="mt-2 space-y-1">
            {filters.map((filter) => (
              <li
                key={filter}
                className="flex items-center justify-between gap-2 border border-line-soft bg-canvas px-2 py-1 text-[11px] text-ink-700"
              >
                <code className="break-all">{filter}</code>
                <button
                  type="button"
                  aria-label={`Quitar filtro ${filter}`}
                  className="text-ink-400 hover:text-danger"
                  onClick={() => removeFilter(filter)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-2 space-y-1.5">
          <select
            aria-label="Campo del filtro"
            className={inputClass}
            value={filterField}
            onChange={(event) => setFilterField(event.target.value)}
          >
            <option value="">Campo del filtro…</option>
            {metadata.filter_fields.map((item) => (
              <option key={item.name} value={item.name}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Operador del filtro"
              className={inputClass}
              value={filterOp}
              onChange={(event) => setFilterOp(event.target.value)}
            >
              {FILTER_OPS.map((operator) => (
                <option key={operator.value} value={operator.value}>
                  {operator.label}
                </option>
              ))}
            </select>
            {filterOp === 'is_null' ? (
              <span className="self-center text-[11px] text-ink-400">sin valor</span>
            ) : filterOp === 'between' ? (
              <div className="grid grid-cols-2 gap-1">
                <input
                  aria-label="Valor mínimo del filtro"
                  className={inputClass}
                  value={filterValue}
                  onChange={(event) => setFilterValue(event.target.value)}
                  placeholder="desde"
                />
                <input
                  aria-label="Valor máximo del filtro"
                  className={inputClass}
                  value={filterValue2}
                  onChange={(event) => setFilterValue2(event.target.value)}
                  placeholder="hasta"
                />
              </div>
            ) : (
              <input
                aria-label="Valor del filtro"
                className={inputClass}
                value={filterValue}
                onChange={(event) => setFilterValue(event.target.value)}
                placeholder="valor"
              />
            )}
          </div>
          {filterError ? (
            <p className="text-[11px] text-danger" role="alert">
              {filterError}
            </p>
          ) : null}
          <Button size="sm" type="button" variant="secondary" onClick={addFilter}>
            Agregar filtro
          </Button>
        </div>
      </div>

      <Button
        size="sm"
        type="button"
        variant="ghost"
        onClick={() => {
          const numeric: ExplorerField | undefined = numericFields[0]
          const categorical: ExplorerField | undefined = categoricalFields[0]
          onChange(
            numeric
              ? {
                  v: 1,
                  kind: 'graduated',
                  field: numeric.name,
                  method: 'quantile',
                  classes: 5,
                  palette: 'seq:blues',
                  opacity: 0.8,
                  filters: [],
                }
              : {
                  v: 1,
                  kind: 'categorical',
                  field: categorical?.name ?? '',
                  palette: 'cat:default',
                  opacity: 0.8,
                  filters: [],
                },
          )
        }}
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        Restablecer tema
      </Button>
    </section>
  )
}
