import { useEffect } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

// Shared modal behavior for the cart drawer and quick view. While `isOpen`:
// moves focus inside, keeps Tab cycling within `panelRef`, closes on Escape,
// locks page scroll, and returns focus to the opener on close.
// `onClose` must be stable (useCallback / a memoized action) or the effect re-runs every render.
export function useDialog({ isOpen, onClose, panelRef, initialFocusRef }) {
  useEffect(() => {
    if (!isOpen) return

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ;(initialFocusRef?.current ?? panelRef.current)?.focus({ preventScroll: true })

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return

      const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      // preventScroll: closing via an in-page link (e.g. #shop) shouldn't jump back to the opener.
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [isOpen, onClose, panelRef, initialFocusRef])
}
