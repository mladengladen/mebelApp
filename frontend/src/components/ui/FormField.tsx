import { useId, type ReactNode } from 'react'

export type FieldControlProps = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

/**
 * Label, control, hint and error in one place. The control receives the id and the
 * aria-describedby that links it to the hint and the error message.
 */
export function FormField({
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  label: ReactNode
  required?: boolean
  hint?: ReactNode
  error?: string | null
  className?: string
  children: (control: FieldControlProps) => ReactNode
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-[var(--color-accent)]">
            *
          </span>
        ) : null}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint ? (
        <p id={hintId} className="mt-2 text-xs text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
