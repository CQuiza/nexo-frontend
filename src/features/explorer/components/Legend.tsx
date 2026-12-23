import { formatNumber, type ExplorerAnalysis } from '../spec'

function GradientBar({
  stops,
  min,
  max,
}: {
  stops: { offset: number; color: string }[]
  min: number
  max: number
}) {
  return (
    <div>
      <div
        aria-label="Gradiente continuo"
        className="h-2.5 w-40 border border-ink-900/10"
        style={{
          background: `linear-gradient(90deg, ${stops
            .map((stop) => `${stop.color} ${Math.round(stop.offset * 100)}%`)
            .join(', ')})`,
        }}
      />
      <div className="mt-1 flex justify-between text-[10px] text-ink-500">
        <span>{formatNumber(min)}</span>
        <span>{formatNumber(max)}</span>
      </div>
    </div>
  )
}

export function Legend({ analysis }: { analysis: ExplorerAnalysis }) {
  const label = analysis.fields[0]?.label ?? analysis.spec.field ?? ''
  const classification = analysis.classification
  const resolved = analysis.resolved ?? []
  const xLabel = resolved.find((item) => item.slot === 'field_x')?.label ?? 'X'
  const yLabel = resolved.find((item) => item.slot === 'field_y')?.label ?? 'Y'
  const sizeNote = analysis.size
    ? `Tamaño: ${formatNumber(analysis.size.min)} – ${formatNumber(analysis.size.max)}`
    : null

  return (
    <div className="border border-line bg-surface/95 p-3 text-[11px] shadow-sm">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-700">
        {label}
      </p>
      {classification.type === 'stepped' ? (
        <ul className="space-y-0.5">
          {classification.classes.map((item) => {
            const singleClass = item.lower === null && item.upper === null
            const range = singleClass
              ? analysis.stats.min !== null && analysis.stats.max !== null
                ? analysis.stats.min === analysis.stats.max
                  ? formatNumber(analysis.stats.min)
                  : `${formatNumber(analysis.stats.min)} – ${formatNumber(analysis.stats.max)}`
                : 'Todos los valores'
              : item.lower === null
                ? `< ${formatNumber(item.upper ?? 0)}`
                : item.upper === null
                  ? `≥ ${formatNumber(item.lower)}`
                  : `${formatNumber(item.lower)} – ${formatNumber(item.upper)}`
            return (
              <li key={item.index} className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 border border-ink-900/10"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-ink-700">{range}</span>
                <span className="ml-auto text-ink-400">({formatNumber(item.count)})</span>
              </li>
            )
          })}
        </ul>
      ) : null}
      {classification.type === 'continuous' ? (
        <GradientBar
          stops={classification.stops}
          min={classification.min}
          max={classification.max}
        />
      ) : null}
      {classification.type === 'proportional' ? (
        <div className="space-y-1">
          <GradientBar
            stops={classification.stops}
            min={classification.min}
            max={classification.max}
          />
          {sizeNote ? <p className="text-[10px] text-ink-500">{sizeNote}</p> : null}
        </div>
      ) : null}
      {classification.type === 'heatmap' ? (
        <div>
          <GradientBar stops={classification.stops} min={0} max={1} />
          <p className="text-[10px] text-ink-500">Densidad relativa</p>
        </div>
      ) : null}
      {classification.type === 'bivariate' ? (
        <div className="space-y-1">
          <div
            className="grid w-max gap-[1px] border border-ink-900/10 p-[1px]"
            style={{
              gridTemplateColumns: `repeat(${classification.x.classes.length}, 14px)`,
            }}
            aria-label="Matriz bivariada"
          >
            {[...classification.y.classes]
              .map((_item, index) => index)
              .reverse()
              .flatMap((iy) =>
                classification.x.classes.map((_x, ix) => {
                  const cell = classification.matrix.find(
                    (item) => item.ix === ix && item.iy === iy,
                  )
                  return (
                    <span
                      key={`${ix}-${iy}`}
                      className="inline-block h-3.5 w-3.5"
                      style={{ backgroundColor: cell?.color ?? '#9ca3af' }}
                      title={`${xLabel} ${ix + 1} · ${yLabel} ${iy + 1}: ${formatNumber(
                        cell?.count ?? 0,
                      )}`}
                    />
                  )
                }),
              )}
          </div>
          <p className="text-[10px] leading-snug text-ink-500">
            {xLabel} → · {yLabel} ↑
          </p>
          <p className="text-[10px] text-ink-400">
            Celdas: {classification.matrix.length} · Total{' '}
            {formatNumber(
              classification.matrix.reduce((total, cell) => total + cell.count, 0),
            )}
          </p>
        </div>
      ) : null}
      {classification.type === 'categorical' ? (
        <ul className="max-h-40 space-y-0.5 overflow-auto">
          {classification.categories.map((item) => (
            <li key={item.value} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 border border-ink-900/10"
                style={{ backgroundColor: item.color }}
              />
              <span className="break-all text-ink-700">{item.label}</span>
              <span className="ml-auto text-ink-400">
                ({formatNumber(item.count)})
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {sizeNote && classification.type !== 'proportional' && classification.type !== 'bivariate' ? (
        <p className="mt-1 text-[10px] text-ink-500">{sizeNote}</p>
      ) : null}
      {classification.type !== 'bivariate' ? (
        <p className="mt-1.5 flex items-center gap-1.5 border-t border-line-soft pt-1 text-[10px] text-ink-500">
          <span
            className="inline-block h-2.5 w-2.5 border border-ink-900/10"
            style={{ backgroundColor: analysis.no_data.color }}
          />
          Sin dato ({formatNumber(analysis.no_data.count)})
        </p>
      ) : (
        <p className="mt-1.5 border-t border-line-soft pt-1 text-[10px] text-ink-500">
          Sin dato ({formatNumber(analysis.no_data.count)})
        </p>
      )}
      {classification.sampled ? (
        <p className="mt-1 text-[10px] text-ink-400">
          Cortes calculados sobre una muestra determinista.
        </p>
      ) : null}
      <p className="mt-1 text-[9px] text-ink-400">{analysis.dataset.attribution}</p>
    </div>
  )
}
