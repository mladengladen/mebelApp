export type DimensionValues = { width: number | null; height: number | null; depth: number | null }

const number = (value: number) => (Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10))

/** `120 × 80 × 75 cm` (width × height × depth); missing values are skipped. Empty when there are none. */
export function formatDimensions(d: DimensionValues): string {
  const parts = [d.width, d.height, d.depth].filter((x): x is number => x != null).map(number)
  return parts.length ? `${parts.join(' × ')} cm` : ''
}

export const formatCm = (value: number) => `${number(value)} cm`
