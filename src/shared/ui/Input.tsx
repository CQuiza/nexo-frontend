import { useId, type InputHTMLAttributes } from 'react'
import { cn } from './cn'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
}

export function Input({ className, label, hint, error, id, ...props }: Props) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-500"
        >
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'h-10 w-full border border-line bg-surface px-3 text-[13px] text-ink-900 placeholder:text-ink-300',
          'focus:border-ink-900 focus:outline-none',
          error && 'border-danger focus:border-danger',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} className="text-[11px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-[11px] text-ink-400">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
