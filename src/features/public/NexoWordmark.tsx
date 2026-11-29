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
    const done = () => {
      if (!cancelled) setReady(true)
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(done).catch(done)
    } else {
      done()
    }

    return () => {
      cancelled = true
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
