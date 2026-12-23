import type { DerivedKind, ExplorerField, ValueRef } from '../spec'

const DERIVED_OPTIONS: { k: DerivedKind; label: string; binary: boolean }[] = [
  { k: 'ratio', label: 'Razón (a / b)', binary: true },
  { k: 'per_capita', label: 'Per cápita (a / b)', binary: true },
  { k: 'diff', label: 'Diferencia (a − b)', binary: true },
  { k: 'per_area', label: 'Densidad (a / m²)', binary: false },
]

const inputClass =
  'h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 focus:border-ink-900 focus:outline-none'

export interface ValueRefEditorProps {
  label: string
  fields: ExplorerField[]
  value: ValueRef | undefined
  onChange: (value: ValueRef | undefined) => void
  allowEmpty?: boolean
  emptyLabel?: string
  categoricalFields?: ExplorerField[]
  onSelectCategorical?: (name: string) => void
}

export function ValueRefEditor({
  label,
  fields,
  value,
  onChange,
  allowEmpty = false,
  emptyLabel = 'Sin campo',
  categoricalFields = [],
  onSelectCategorical,
}: ValueRefEditorProps) {
  const numericFields = fields.filter((field) => field.role === 'numeric')
  const canDerive = numericFields.length >= 1
  const canBinary = numericFields.length >= 2
  const firstNumeric = numericFields[0]?.name ?? ''
  const secondNumeric =
    numericFields.find((field) => field.name !== firstNumeric)?.name ?? firstNumeric
  const selected =
    value === undefined
      ? ''
      : typeof value === 'string'
        ? value
        : `__derived_${value.k}`

  function handleSelect(raw: string) {
    if (!raw) {
      onChange(undefined)
      return
    }
    if (raw.startsWith('__derived_')) {
      const k = raw.slice('__derived_'.length) as DerivedKind
      if (!firstNumeric) return
      if (k === 'per_area') {
        onChange({ k, a: firstNumeric })
      } else if (canBinary) {
        onChange({ k, a: firstNumeric, b: secondNumeric })
      }
      return
    }
    if (
      onSelectCategorical &&
      categoricalFields.some((field) => field.name === raw)
    ) {
      onSelectCategorical(raw)
      return
    }
    onChange(raw)
  }

  const derived = typeof value === 'object' ? value : null

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold text-ink-600">
        {label}
        <select
          aria-label={label}
          className={`${inputClass} mt-1`}
          value={selected}
          onChange={(event) => handleSelect(event.target.value)}
        >
          {allowEmpty ? <option value="">{emptyLabel}</option> : null}
          {!allowEmpty && !selected ? <option value="">Selecciona…</option> : null}
          {numericFields.length ? (
            <optgroup label="Campos numéricos">
              {numericFields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.label}
                </option>
              ))}
            </optgroup>
          ) : null}
          {categoricalFields.length && onSelectCategorical ? (
            <optgroup label="Campos categóricos">
              {categoricalFields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.label}
                </option>
              ))}
            </optgroup>
          ) : null}
          {canDerive ? (
            <optgroup label="Indicadores derivados">
              {DERIVED_OPTIONS.map((option) => (
                <option
                  key={option.k}
                  value={`__derived_${option.k}`}
                  disabled={option.binary && !canBinary}
                >
                  {option.label}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </label>
      {derived ? (
        <div className="grid grid-cols-2 gap-1.5">
          <select
            aria-label={`${label} A`}
            className={inputClass}
            value={derived.a}
            onChange={(event) => {
              const nextA = event.target.value
              if (derived.k === 'per_area') {
                onChange({ k: derived.k, a: nextA })
                return
              }
              const nextB =
                derived.b === nextA
                  ? (numericFields.find((field) => field.name !== nextA)?.name ?? nextA)
                  : (derived.b ?? nextA)
              onChange({ k: derived.k, a: nextA, b: nextB })
            }}
          >
            {numericFields.map((field) => (
              <option key={field.name} value={field.name}>
                {field.label}
              </option>
            ))}
          </select>
          {derived.k !== 'per_area' ? (
            <select
              aria-label={`${label} B`}
              className={inputClass}
              value={derived.b ?? ''}
              onChange={(event) =>
                onChange({ k: derived.k, a: derived.a, b: event.target.value })
              }
            >
              {numericFields
                .filter((field) => field.name !== derived.a)
                .map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.label}
                  </option>
                ))}
            </select>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
