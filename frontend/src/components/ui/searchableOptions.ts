export type SearchableOption<V extends number | string = number> = {
  value: V
  /** Macedonian label (always present on the API). */
  labelMk: string
  /** English label; the list falls back to Macedonian when it is empty. */
  labelEn?: string | null
  /** Swatch for color options. */
  hexCode?: string | null
  /** Small secondary text (for example the parent category). */
  hint?: string | null
}

/** The label in the active UI language, falling back to the other one. */
export function optionLabel(option: SearchableOption<number | string>, language: string): string {
  const mk = option.labelMk
  const en = option.labelEn?.trim() || null
  return language.startsWith('mk') ? mk || en || '' : en || mk
}

const norm = (s: string) => s.trim().toLocaleLowerCase()

/** Search matches both the Macedonian and the English label, whatever language the UI is in. */
export function matchesOption(option: SearchableOption<number | string>, query: string): boolean {
  const q = norm(query)
  if (!q) return true
  return norm(option.labelMk).includes(q) || norm(option.labelEn ?? '').includes(q)
}
