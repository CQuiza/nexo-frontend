import type { HTMLAttributes } from 'react'
import { cn } from './cn'

interface Props extends HTMLAttributes<HTMLDivElement> {
  /** Sombra editorial reservada a piezas destacadas del portal público. */
  plate?: boolean
}

export function Card({ className, plate = false, children, ...props }: Props) {
  return (
    <div
      className={cn('border border-line bg-surface', plate && 'shadow-plate', className)}
      {...props}
    >
      {children}
    </div>
  )
}
