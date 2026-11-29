import type { TableHTMLAttributes } from 'react'
import { cn } from './cn'

export function Table({ className, children, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto border border-line border-t-2 border-t-ink-900 bg-surface">
      <table
        className={cn('min-w-full divide-y divide-line-soft text-left text-[13px]', className)}
        {...props}
      >
        {children}
      </table>
    </div>
  )
}
