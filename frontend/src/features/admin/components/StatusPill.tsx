import type { ReactNode } from 'react'
import { clsx } from 'clsx'

const tones = {
  green: 'bg-[#E4EEE2] text-[#2F5D3A]',
  amber: 'bg-[#F6E8CF] text-[#7A4B08]',
  blue: 'bg-[#E3E9F2] text-[#2D4A73]',
  red: 'bg-[#F5E1DC] text-[#8E2F1F]',
  grey: 'bg-[#ECE7E1] text-[#5E574E]',
  ink: 'bg-[#1C1A17] text-white',
} as const

export type AdminStatusTone = keyof typeof tones

/** Filled admin status pill (role, order/payment status). */
export function StatusPill({
  tone = 'grey',
  children,
  className,
}: {
  tone?: AdminStatusTone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={clsx(
        'inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold tracking-wide',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
