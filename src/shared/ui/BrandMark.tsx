type BrandMarkProps = {
  size?: number
  className?: string
}

/**
 * Marca NEXO: las dos "I" de Integración e Información cruzándose en un nodo.
 */
export function BrandMark({ size = 20, className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={3.2}
      strokeLinecap="square"
      aria-hidden="true"
      className={className}
    >
      <g transform="rotate(45 16 16)">
        <path d="M16 7v18M12 7h8M12 25h8" />
      </g>
      <g transform="rotate(-45 16 16)">
        <path d="M16 7v18M12 7h8M12 25h8" />
      </g>
    </svg>
  )
}
