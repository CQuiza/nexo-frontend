import { useEffect, useRef, useState } from 'react'
import { Play, Square } from 'lucide-react'
import { Button } from '@/shared/ui/Button'
import type { ExplorerFilterField } from '../spec'

const DAY_MS = 24 * 60 * 60 * 1000
const WINDOW_DAYS = 30
const STEP_INTERVAL_MS = 1200

function parseDate(value: string): number | null {
  const parsed = new Date(`${value}T00:00:00Z`).getTime()
  return Number.isFinite(parsed) ? parsed : null
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10)
}

export interface PlaybackControlsProps {
  field: ExplorerFilterField
  from: string
  to: string
  onWindow: (from: string, to: string) => void
}

export function PlaybackControls({
  field,
  from,
  to,
  onWindow,
}: PlaybackControlsProps) {
  const [playing, setPlaying] = useState(false)
  const onWindowRef = useRef(onWindow)
  onWindowRef.current = onWindow
  const start = parseDate(from)
  const end = parseDate(to)
  const canPlay =
    start !== null &&
    end !== null &&
    end - start > WINDOW_DAYS * DAY_MS

  useEffect(() => {
    setPlaying(false)
  }, [field.name, from, to])

  useEffect(() => {
    if (!playing || !canPlay || start === null || end === null) return
    let cursor = start
    let timer = 0
    const tick = () => {
      const windowEnd = Math.min(end, cursor + WINDOW_DAYS * DAY_MS)
      onWindowRef.current(formatDate(cursor), formatDate(windowEnd))
      if (windowEnd >= end) {
        setPlaying(false)
        return
      }
      cursor = windowEnd
    }
    tick()
    timer = window.setInterval(tick, STEP_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [playing, canPlay, start, end])

  return (
    <Button
      size="sm"
      type="button"
      variant="secondary"
      disabled={!canPlay}
      title={
        canPlay
          ? 'Reproducir el rango en ventanas de 30 días'
          : 'El rango debe superar 30 días para reproducir'
      }
      onClick={() => setPlaying((current) => !current)}
    >
      {playing ? (
        <Square className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Play className="h-3.5 w-3.5" aria-hidden />
      )}
      {playing ? 'Detener' : 'Reproducir'}
    </Button>
  )
}
