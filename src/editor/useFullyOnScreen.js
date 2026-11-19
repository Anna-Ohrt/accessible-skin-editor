import { useEffect, useState } from 'react'

// Whether all of the element is in the window. Without IntersectionObserver there's no telling, so it says no.
// The ratio is compared with 0.99, since a fractional position can read as 0.999 when it all shows.
export function useFullyOnScreen(ref) {
  const [onScreen, setOnScreen] = useState(false)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => setOnScreen(entries.at(-1).intersectionRatio >= 0.99), {
      threshold: 0.99,
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])

  return onScreen
}
