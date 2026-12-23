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
        const width = result.width ?? widget?.width ?? 6
        const span =
          result.type === 'map' || width >= 12
            ? 'md:col-span-2 xl:col-span-3'
            : width >= 8
              ? 'xl:col-span-2'
              : ''
        return (
          <section
            key={result.widget_id ?? result.title}
            className={`border border-line border-t-2 border-t-sand bg-surface p-5 ${span}`}
          >
            <div className="mb-3 flex items-start justify-between gap-2 border-b border-line-soft pb-2.5">
              <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-700">
                {result.title}
              </h3>
              {result.cached ? (
                <span className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink-400">
                  cache
                </span>
              ) : null}
            </div>
            <WidgetRenderer widget={widget} result={result} compact={compact} />
          </section>
        )
      })}
    </div>
  )
}
