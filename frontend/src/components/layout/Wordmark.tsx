import { clsx } from 'clsx'

/** Typographic brand mark. The text stays "Mebel" so its accessible name reads naturally. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        // Letter-spacing also trails the last letter; the negative margin cancels it so the
        // word is centered in the header and flush-left in the footer.
        'font-display font-medium uppercase leading-none tracking-[var(--tracking-wordmark)] [font-synthesis:none]',
        '-mr-[var(--tracking-wordmark)]',
        className,
      )}
    >
      Mebel
    </span>
  )
}
