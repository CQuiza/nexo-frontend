import { formatNumber, type ExplorerAnalysis } from '../spec'

export function HistogramPanel({ analysis }: { analysis: ExplorerAnalysis }) {
  const { stats, histogram } = analysis
  const maxBin = histogram ? Math.max(1, ...histogram.bins) : 1
  return (
    <section className="border border-line bg-surface p-4">
      <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-600">
        Distribución y estadísticos
      </h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <dt className="text-ink-400">Registros</dt>
          <dd className="font-semibold text-ink-800">{formatNumber(stats.count)}</dd>
        </div>
        <div>
          <dt className="text-ink-400">Sin dato</dt>
          <dd className="font-semibold text-ink-800">{formatNumber(stats.nulls)}</dd>
        </div>
        {stats.min !== null ? (
          <div>
            <dt className="text-ink-400">Mínimo</dt>
            <dd className="font-semibold text-ink-800">{formatNumber(stats.min)}</dd>
          </div>
        ) : null}
        {stats.max !== null ? (
          <div>
            <dt className="text-ink-400">Máximo</dt>
            <dd className="font-semibold text-ink-800">{formatNumber(stats.max)}</dd>
          </div>
        ) : null}
        {stats.mean !== null ? (
          <div>
            <dt className="text-ink-400">Media</dt>
            <dd className="font-semibold text-ink-800">{formatNumber(stats.mean)}</dd>
          </div>
        ) : null}
        {stats.stddev !== null ? (
          <div>
            <dt className="text-ink-400">Desv. estándar</dt>
            <dd className="font-semibold text-ink-800">
              {formatNumber(stats.stddev)}
            </dd>
          </div>
        ) : null}
      </dl>
      {histogram ? (
        <div className="mt-4">
          <div
            className="flex h-24 items-end gap-[2px] border-b border-line"
            role="img"
            aria-label="Histograma de distribución del campo"
          >
            {histogram.bins.map((count, index) => {
              const span = histogram.max - histogram.min
              const from =
                histogram.min + (span * index) / Math.max(1, histogram.bin_count)
              const to =
                histogram.min +
                (span * (index + 1)) / Math.max(1, histogram.bin_count)
              return (
                <div
                  key={index}
                  className="flex-1 bg-navy-500/70 transition-colors hover:bg-navy-700"
                  style={{
                    height: `${Math.max(count > 0 ? 4 : 0, (count / maxBin) * 100)}%`,
                  }}
                  title={`${formatNumber(from)} – ${formatNumber(to)}: ${formatNumber(count)}`}
                />
              )
            })}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-ink-500">
            <span>{formatNumber(histogram.min)}</span>
            <span>{formatNumber(histogram.max)}</span>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-[11px] text-ink-500">
          Campo categórico: los conteos por categoría están en la leyenda.
        </p>
      )}
    </section>
  )
}
