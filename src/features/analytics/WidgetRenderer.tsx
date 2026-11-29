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

const COLORS = ['#2A292B', '#A9803A', '#1F6F5C', '#4B6688', '#9A4B2F', '#7A7975', '#CDB84F']

const AXIS = { fontSize: 10.5, fill: '#6C6B6E' }
const TOOLTIP = {
  border: '1px solid #D2D1CE',
  borderRadius: 0,
  fontSize: 12,
  boxShadow: 'none',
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
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
        {result.error}
      </div>
    )
  }
  const height = compact ? 160 : 240
  const title = widget?.title ?? result.title
  const data = result.data.filter((item) => item.label !== null && item.label !== undefined)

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
                <Cell key={String(entry.label)} fill={COLORS[index % COLORS.length]} />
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
            <XAxis dataKey="label" tick={AXIS} stroke="#D2D1CE" />
            <YAxis tick={AXIS} stroke="#D2D1CE" />
            <Tooltip contentStyle={TOOLTIP} />
            <Line
              type="monotone"
              dataKey="value"
              stroke={COLORS[0]}
              strokeWidth={2}
              dot={false}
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
          <XAxis dataKey="label" tick={AXIS} stroke="#D2D1CE" />
          <YAxis tick={AXIS} stroke="#D2D1CE" />
          <Tooltip contentStyle={TOOLTIP} />
          <Bar dataKey="value" fill={COLORS[0]} radius={0} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
