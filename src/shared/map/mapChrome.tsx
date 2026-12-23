import type { ReactNode } from 'react'
import type { MapChromeState } from './mapChromeConfig'
import {
  GRID_MAX_M,
  GRID_MIN_M,
} from './mapChromeConfig'
import type { MetricGridResult } from './metricGrid'
import type { ScaleBarData } from './scale'

export function MetricGridLabels({ grid }: { grid: MetricGridResult | null }) {
  if (!grid || (!grid.labels.x.length && !grid.labels.y.length)) return null
  return (
    <div
      aria-label="Etiquetas de grilla métrica"
      data-testid="metric-grid-labels"
      data-grid-spacing={grid.effectiveSpacingM}
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
    >
      {grid.labels.x.map((item) => (
        <span
          key={`x-${item.value}`}
          data-grid-axis="x"
          className="absolute top-1 -translate-x-1/2 whitespace-nowrap bg-surface/85 px-1 text-[9px] leading-[12px] text-ink-600"
          style={{ left: `${item.positionPx}px` }}
        >
          {item.label}
        </span>
      ))}
      {grid.labels.y.map((item) => (
        <span
          key={`y-${item.value}`}
          data-grid-axis="y"
          className="absolute left-1 -translate-y-1/2 whitespace-nowrap bg-surface/85 px-1 text-[9px] leading-[12px] text-ink-600"
          style={{ top: `${item.positionPx}px` }}
        >
          {item.label}
        </span>
      ))}
    </div>
  )
}

export function NorthArrow({ bearing }: { bearing: number }) {
  const rotation = Number.isFinite(bearing) ? -bearing : 0
  return (
    <div
      role="img"
      aria-label="Norte"
      title="Norte"
      data-testid="map-north"
      className="pointer-events-none absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface/90 shadow-sm"
    >
      <svg
        viewBox="0 0 32 32"
        className="h-7 w-7"
        style={{ transform: `rotate(${rotation}deg)` }}
        aria-hidden
      >
        <path d="M16 4 L21 25 L16 21 L11 25 Z" fill="#2a292b" />
        <path d="M16 4 L16 21 L11 25 Z" fill="#b8912f" />
      </svg>
      <span className="absolute -bottom-3.5 text-[9px] font-bold leading-none text-ink-700">
        N
      </span>
    </div>
  )
}

export function ScaleBar({ scale }: { scale: ScaleBarData | null }) {
  const width = scale?.widthPx ? Math.max(18, Math.round(scale.widthPx)) : 60
  return (
    <div
      role="img"
      aria-label="Escala métrica"
      data-testid="map-scale"
      className="pointer-events-none absolute bottom-2 left-3 z-10"
    >
      <span className="block text-[9px] font-semibold leading-tight text-ink-700 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
        {scale?.label || '—'}
      </span>
      <div
        className="mt-0.5 h-1.5 border border-ink-800 bg-surface/90"
        style={{
          width: `${width}px`,
          borderTopWidth: 2,
          borderBottomWidth: 1,
        }}
      />
    </div>
  )
}

export function MapChromeOverlay({
  state,
  children,
}: {
  state: MapChromeState
  children?: ReactNode
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10" data-testid="map-chrome">
      <MetricGridLabels grid={state.grid} />
      <NorthArrow bearing={state.bearing} />
      <ScaleBar scale={state.scale} />
      {children}
    </div>
  )
}

export function GridSpacingControl({
  value,
  onChange,
  compact = false,
}: {
  value: number
  onChange: (value: number) => void
  compact?: boolean
}) {
  return (
    <label
      className={
        compact
          ? 'flex items-center gap-2 text-[10px] font-semibold text-ink-600'
          : 'block text-[11px] font-semibold text-ink-600'
      }
    >
      <span className={compact ? 'whitespace-nowrap' : ''}>Grilla (m)</span>
      <input
        aria-label="Distancia de grilla (m)"
        type="number"
        min={GRID_MIN_M}
        max={GRID_MAX_M}
        step={50}
        className={
          compact
            ? 'h-8 w-24 border border-line bg-surface px-1.5 text-[12px] text-ink-900 focus:border-ink-900 focus:outline-none'
            : 'mt-1 h-9 w-full border border-line bg-surface px-2 text-[13px] text-ink-900 focus:border-ink-900 focus:outline-none'
        }
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value)
          if (Number.isFinite(next) && next >= GRID_MIN_M && next <= GRID_MAX_M) {
            onChange(next)
          }
        }}
      />
    </label>
  )
}
