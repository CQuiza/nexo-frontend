import { X } from 'lucide-react'
import { formatNumber, type ExplorerAnalysis } from '../spec'

export interface SelectedFeature {
  id: string
  properties: Record<string, unknown>
}

function labelFor(analysis: ExplorerAnalysis, key: string): string {
  return analysis.resolved?.find((item) => item.property === key)?.label ?? key
}

function numericValue(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function SelectionPanel({
  selection,
  analysis,
  onClear,
}: {
  selection: SelectedFeature[]
  analysis: ExplorerAnalysis
  onClear: () => void
}) {
  if (!selection.length) return null
  const keys =
    selection.length === 1
      ? Object.keys(selection[0].properties).filter((key) => key !== '__id')
      : Array.from(
          new Set(
            selection.flatMap((feature) =>
              Object.keys(feature.properties).filter((key) => key !== '__id'),
            ),
          ),
        )
  const summaries = keys
    .map((key) => {
      const values = selection
        .map((feature) => numericValue(feature.properties[key]))
        .filter((value): value is number => value !== null)
      if (!values.length) return null
      const sum = values.reduce((total, value) => total + value, 0)
      return {
        key,
        count: values.length,
        sum,
        average: sum / values.length,
      }
    })
    .filter(
      (
        item,
      ): item is { key: string; count: number; sum: number; average: number } =>
        item !== null,
    )

  return (
    <section className="border border-line bg-surface p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
          Selección ({selection.length}) · Shift+clic para sumar
        </h3>
        <button
          type="button"
          aria-label="Limpiar selección"
          className="text-ink-400 hover:text-ink-900"
          onClick={onClear}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {selection.length === 1 ? (
        <table className="w-full text-left text-[11px]">
          <tbody>
            {keys.map((key) => (
              <tr key={key} className="border-b border-line-soft">
                <th className="py-1 pr-3 font-semibold text-ink-600">
                  {labelFor(analysis, key)}
                </th>
                <td className="break-all py-1 text-ink-800">
                  {String(selection[0].properties[key] ?? '—')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="space-y-2">
          {summaries.length ? (
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase text-ink-400">
                  <th className="py-1 font-semibold">Campo</th>
                  <th className="py-1 text-right font-semibold">n</th>
                  <th className="py-1 text-right font-semibold">Suma</th>
                  <th className="py-1 text-right font-semibold">Promedio</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((item) => (
                  <tr key={item.key} className="border-b border-line-soft">
                    <td className="py-1 pr-2 text-ink-600">
                      {labelFor(analysis, item.key)}
                    </td>
                    <td className="py-1 text-right text-ink-700">{item.count}</td>
                    <td className="py-1 text-right text-ink-800">
                      {formatNumber(item.sum)}
                    </td>
                    <td className="py-1 text-right text-ink-800">
                      {formatNumber(item.average)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-[11px] text-ink-500">
              Los elementos seleccionados no tienen campos numéricos para resumir.
            </p>
          )}
          <p className="text-[10px] text-ink-400">
            Elementos: {selection.map((item) => item.id.slice(0, 8)).join(', ')}
          </p>
        </div>
      )}
    </section>
  )
}
