interface Props {
  label?: string
}

export function Spinner({ label = 'Cargando' }: Props) {
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-2 text-[13px] text-ink-500">
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-ink-300 border-t-transparent"
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}
