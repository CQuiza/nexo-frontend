import { lazy, Suspense } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Widget, WidgetResult } from './api'

const MapWidget = lazy(() =>
  import('@/features/explorer/MapWidget').then((module) => ({
    default: module.MapWidget,
  })),
)

const COLORS = ['#D7C465', '#A9803A', '#2A292B', '#B8912F', '#8A898C', '#4B6688', '#9A4B2F']

const AXIS = { fontSize: 10.5, fill: '#6C6B6E' }
const TOOLTIP = {
  border: '1px solid #D2D1CE',
  borderRadius: 0,
  fontSize: 12,
  boxShadow: 'none',
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function formatTick(value: unknown): string {
  const label = String(value ?? '')
  const iso = label.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!iso) return label
  const month = MONTHS[Number(iso[2]) - 1] ?? iso[2]
  return `${month} ${iso[1].slice(2)}`
}

export function WidgetRenderer({
  widget,
  result,
  compact = false,
}: {
  widget?: Widget
  result: WidgetResult
  compact?: boolean
}) {
  if (result.error) {
    return (
      <div className="border border-danger/30 bg-danger/5 p-4 text-[13px] text-danger" role="alert">
        {result.error}
      </div>
    )
  }
  const height = compact ? 160 : 240
  const title = widget?.title ?? result.title
  const data = result.data.filter((item) => item.label !== null && item.label !== undefined)

  if (result.type === 'map') {
    if (!result.map) {
      return (
        <p className="border border-line-soft bg-canvas p-3 text-[12px] text-ink-500">
          Mapa no disponible.
        </p>
      )
    }
    return (
      <Suspense
        fallback={
          <p className="py-8 text-center text-[12px] text-ink-500">Cargando mapa…</p>
        }
      >
        <MapWidget
          payload={result.map}
          title={title}
          description={result.description ?? ''}
          compact={compact}
        />
      </Suspense>
    )
  }

  if (result.type === 'kpi') {
    return (
      <div>
        <p className="font-display text-3xl font-bold text-ink-900">
          {result.value === null || result.value === undefined
            ? '—'
            : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(
                Number(result.value),
              )}
        </p>
        <div aria-hidden="true" className="mt-2 h-1 w-10 bg-sand" />
        {result.cached ? (
          <p className="mt-1 text-[10px] uppercase tracking-wide text-navy-400">cache</p>
        ) : null}
      </div>
    )
  }

  if (result.type === 'table') {
    const columns = result.columns
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-navy-100 text-[11px] uppercase text-navy-400">
            <tr>
              {columns.map((column) => (
                <th key={column} className="py-2 pr-3">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, index) => (
              <tr key={index} className="border-b border-navy-50">
                {columns.map((column) => (
                  <td key={column} className="py-1.5 pr-3 text-navy-600">
                    {row[column] === null || row[column] === undefined
                      ? '—'
                      : String(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {result.rows.length === 0 ? (
          <p className="py-4 text-sm text-navy-400">Sin filas para los filtros actuales.</p>
        ) : null}
        {result.total !== null ? (
          <p className="mt-2 text-[11px] text-navy-400">{result.total} registros en total</p>
        ) : null}
      </div>
    )
  }

  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-navy-400">Sin datos.</p>
  }

  if (result.type === 'pie') {
    return (
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="45%"
              outerRadius="75%"
              aria-label={`Gráfico de pastel de ${title}`}
            >
              {data.map((entry, index) => (
                <Cell
                  key={String(entry.label)}
                  fill={COLORS[index % COLORS.length]}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP} />
          </PieChart>
        </ResponsiveContainer>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-600">
          {data.slice(0, 8).map((entry, index) => (
            <li key={String(entry.label)} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              {String(entry.label)}
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (result.type === 'line') {
    return (
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} aria-label={`Serie de ${title}`}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E3E2DF" />
            <XAxis
              dataKey="label"
              tick={AXIS}
              stroke="#D2D1CE"
              tickFormatter={formatTick}
              minTickGap={18}
            />
            <YAxis tick={AXIS} stroke="#D2D1CE" />
            <Tooltip contentStyle={TOOLTIP} />
            <Line
              type="monotone"
              dataKey="value"
              stroke={COLORS[1]}
              strokeWidth={3}
              dot={{ r: 3, fill: COLORS[0], stroke: COLORS[1], strokeWidth: 1 }}
              activeDot={{ r: 4, fill: COLORS[0], stroke: COLORS[1], strokeWidth: 1.5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} aria-label={`Barras de ${title}`}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E3E2DF" />
          <XAxis
            dataKey="label"
            tick={AXIS}
            stroke="#D2D1CE"
            tickFormatter={formatTick}
            minTickGap={18}
          />
          <YAxis tick={AXIS} stroke="#D2D1CE" />
          <Tooltip contentStyle={TOOLTIP} />
          <Bar
            dataKey="value"
            fill={COLORS[0]}
            stroke={COLORS[1]}
            strokeWidth={1.5}
            radius={0}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
