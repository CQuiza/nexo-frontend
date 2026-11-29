import { useEffect, useState } from 'react'
import { cn } from '@/shared/ui/cn'

/**
 * Wordmark animado: NEIIO → las dos I se cruzan → X real en arena.
 * El texto accesible vive en el `h1` que lo contiene.
 */
export function NexoWordmark() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    let timer: number | undefined

    const start = () => {
      if (cancelled) return
      timer = window.setTimeout(() => {
        if (!cancelled) setReady(true)
      }, 450)
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(start).catch(start)
    } else {
      start()
    }

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [])

  return (
    <>
      <span className="sr-only">NEXO</span>
      <span aria-hidden="true" className={cn('nexo-wordmark-visual', ready && 'is-ready')}>
        <span className="nexo-letter">NE</span>
        <span className="nexo-xslot">
          <span className="nexo-x">X</span>
          <span className="nexo-i nexo-i-left">I</span>
          <span className="nexo-i nexo-i-right">I</span>
        </span>
        <span className="nexo-letter">O</span>
      </span>
    </>
  )
}
