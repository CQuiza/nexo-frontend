import { WidgetRenderer } from './WidgetRenderer'
import type { DashboardData, Widget } from './api'

export function DashboardGrid({
  data,
  widgets,
  compact = false,
}: {
  data: DashboardData
  widgets?: Widget[]
  compact?: boolean
}) {
  const widgetById = new Map((widgets ?? []).map((widget) => [widget.id, widget]))
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {data.widgets.map((result) => {
        const widget = result.widget_id ? widgetById.get(result.widget_id) : undefined
        const width = widget?.width ?? 6
        const span = width >= 12 ? 'xl:col-span-3' : width >= 8 ? 'xl:col-span-2' : ''
        return (
          <section
            key={result.widget_id ?? result.title}
            className={`rounded-xl bg-white p-5 shadow-card ${span}`}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-navy-900">{result.title}</h3>
              {result.cached ? (
                <span className="text-[10px] uppercase tracking-wide text-navy-400">cache</span>
              ) : null}
            </div>
            <WidgetRenderer widget={widget} result={result} compact={compact} />
          </section>
        )
      })}
    </div>
  )
}
