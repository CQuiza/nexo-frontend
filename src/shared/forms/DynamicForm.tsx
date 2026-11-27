import type { FieldSpec } from '@/features/catalog/api'

interface Props {
  fields: FieldSpec[]
  values: Record<string, unknown>
  onChange?: (name: string, value: unknown) => void
  readOnly?: boolean
  errors?: Record<string, string>
}

const baseInput =
  'w-full rounded-md border border-navy-200 bg-white px-3 py-2 text-sm text-navy-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

export function DynamicForm({ fields, values, onChange, readOnly = false, errors = {} }: Props) {
  if (fields.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-navy-200 p-4 text-sm text-navy-500">
        Agrega campos para ver la vista previa del formulario.
      </p>
    )
  }

  function update(name: string, value: unknown) {
    onChange?.(name, value)
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map((field) => {
        const id = `preview-${field.name}`
        const value = values[field.name]
        const common = {
          id,
          name: field.name,
          disabled: readOnly,
          className: baseInput,
        }
        return (
          <div
            key={field.name}
            className={field.type === 'text' ? 'md:col-span-2' : undefined}
          >
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-navy-700">
              {field.label || field.name}
              {field.required ? <span className="ml-1 text-red-600">*</span> : null}
            </label>
            {field.type === 'text' ? (
              <textarea
                {...common}
                rows={3}
                value={String(value ?? '')}
                onChange={(event) => update(field.name, event.target.value)}
              />
            ) : field.type === 'boolean' ? (
              <input
                id={id}
                name={field.name}
                type="checkbox"
                disabled={readOnly}
                checked={Boolean(value)}
                onChange={(event) => update(field.name, event.target.checked)}
                className="h-4 w-4 rounded border-navy-300"
              />
            ) : field.type === 'integer' || field.type === 'number' ? (
              <input
                {...common}
                type="number"
                step={field.type === 'integer' ? 1 : 'any'}
                value={value === undefined || value === null ? '' : String(value)}
                onChange={(event) =>
                  update(
                    field.name,
                    event.target.value === '' ? null : Number(event.target.value),
                  )
                }
              />
            ) : field.type === 'date' || field.type === 'datetime' ? (
              <input
                {...common}
                type={field.type === 'date' ? 'date' : 'datetime-local'}
                value={String(value ?? '')}
                onChange={(event) => update(field.name, event.target.value)}
              />
            ) : field.type === 'select' ? (
              <select
                {...common}
                value={String(value ?? '')}
                onChange={(event) => update(field.name, event.target.value)}
              >
                <option value="">Selecciona…</option>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label || option.value}
                  </option>
                ))}
              </select>
            ) : field.type === 'multiselect' ? (
              <select
                {...common}
                multiple
                value={Array.isArray(value) ? value.map(String) : []}
                onChange={(event) =>
                  update(
                    field.name,
                    [...event.target.selectedOptions].map((option) => option.value),
                  )
                }
              >
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label || option.value}
                  </option>
                ))}
              </select>
            ) : field.type === 'relation' ? (
              <input
                {...common}
                placeholder={
                  field.relation
                    ? `Referencia a ${field.relation.display_field}`
                    : 'Selecciona un registro relacionado'
                }
                value={String(value ?? '')}
                onChange={(event) => update(field.name, event.target.value)}
              />
            ) : field.type === 'geo' ? (
              <div className="rounded-md border border-navy-200 bg-navy-50 px-3 py-2 text-sm text-navy-500">
                Geometría {field.geo_role ?? ''} (se edita en el visor)
              </div>
            ) : field.type === 'file' ? (
              <input {...common} type="file" disabled />
            ) : (
              <input
                {...common}
                type="text"
                value={String(value ?? '')}
                onChange={(event) => update(field.name, event.target.value)}
              />
            )}
            {errors[field.name] ? (
              <p className="mt-1 text-xs text-red-600">{errors[field.name]}</p>
            ) : field.help ? (
              <p className="mt-1 text-xs text-navy-400">{field.help}</p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
