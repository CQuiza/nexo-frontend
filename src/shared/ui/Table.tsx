import type { TableHTMLAttributes } from 'react'
import { cn } from './cn'

export function Table({ className, children, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto rounded-lg border border-navy-100">
      <table className={cn('min-w-full divide-y divide-navy-100 text-left text-sm', className)} {...props}>
        {children}
      </table>
    </div>
  )
}
