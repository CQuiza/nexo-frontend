/**
 * Wordmark animado: NEIIO → las dos I se cruzan → X real en arena.
 * El texto accesible vive en el `h1` que lo contiene.
 *
 * La animación es deliberadamente solo CSS para que se ejecute incluso si
 * el sistema tiene activado "Reducir movimiento"; el resto de la página sí
 * respeta esa preferencia.
 */
export function NexoWordmark() {
  return (
    <>
      <span className="sr-only">NEXO</span>
      <span aria-hidden="true" className="nexo-wordmark-visual">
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
