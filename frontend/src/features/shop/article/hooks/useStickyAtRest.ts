import { useLayoutEffect, useRef } from 'react'

/**
 * Pins a `position: sticky` element at the distance below the sticky header where it naturally
 * renders, so it is locked to the header from the first pixel of scroll instead of drifting up
 * until it reaches a fixed `top` offset.
 * If the element is taller than the space below that spot, it is allowed to rise just enough to
 * fit the viewport (never under the sticky header), so its bottom stays reachable.
 * `top` is written straight to the element, so scrolling and resizing never re-render React.
 */
export function useStickyAtRest<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    const el = ref.current
    // The parent is not sticky, so its document position is where the element rests at scroll 0.
    const anchor = el?.parentElement
    if (!el || !anchor) return

    const measure = () => {
      const rest = anchor.getBoundingClientRect().top + window.scrollY
      // The site header is the first <header>, sticky at top 0 below a bar that scrolls away.
      // Keep the element's gap to the header constant (not its distance from the viewport top),
      // so it rises with the header while the bar scrolls off and both lock at the same moment.
      // The header's next sibling is not sticky, so its top is where the header naturally ends.
      const header = document.querySelector('header')
      const headerHeight = header?.offsetHeight ?? 0
      const after = header?.nextElementSibling
      const headerRestBottom = after ? after.getBoundingClientRect().top + window.scrollY : headerHeight
      const locked = headerHeight + (rest - headerRestBottom)
      const fit = window.innerHeight - el.offsetHeight
      el.style.top = `${Math.max(Math.min(locked, fit), headerHeight)}px`
    }

    measure()
    // Content above (announcement text, fonts, images) can change height after the first paint.
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  return ref
}
