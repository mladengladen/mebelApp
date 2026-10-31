import { useState } from 'react'
import { clsx } from 'clsx'

/** 44×44 list thumbnail with soft placeholder when missing or broken. */
export function ThumbCell({
  src,
  alt = '',
  className,
}: {
  src: string | null | undefined
  alt?: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const showImg = Boolean(src) && !failed

  return (
    <span
      className={clsx(
        'inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-surface)] text-[var(--color-text-muted)]',
        className,
      )}
    >
      {showImg ? (
        <img
          src={src!}
          alt={alt}
          width={44}
          height={44}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="8.5" cy="10" r="1.5" />
          <path d="M21 16l-5.5-5.5L9 17" />
        </svg>
      )}
    </span>
  )
}
