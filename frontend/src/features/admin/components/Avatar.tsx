import { clsx } from 'clsx'

const EARTH = [
  '#6B5344',
  '#8A4B2A',
  '#5C6B4A',
  '#7A5C3A',
  '#4A5E6B',
  '#6B4A5C',
  '#5A4A3A',
  '#3F5D4A',
] as const

function hashName(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0
  return Math.abs(h)
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

/** Circle avatar with initials; earth-tone background hashed from the display name. */
export function Avatar({
  name,
  className,
  size = 40,
}: {
  name: string
  className?: string
  size?: number
}) {
  const label = name.trim() || '?'
  const bg = EARTH[hashName(label) % EARTH.length]
  const initials = initialsFrom(label)

  return (
    <span
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white',
        className,
      )}
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        fontSize: Math.max(11, Math.round(size * 0.32)),
      }}
      aria-hidden={true}
    >
      {initials}
    </span>
  )
}
