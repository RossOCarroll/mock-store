import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Client-side navigation doesn't scroll by itself: go to the #hash target, or to the top of a new page.
function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const navigationType = useNavigationType()

  const previousPathname = useRef(pathname)

  // `key` changes on every click, so clicking the same #hash link again scrolls again.
  // Changing filters only changes the query string, which shouldn't move the page.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (navigationType !== 'POP' && pathname !== previousPathname.current) window.scrollTo(0, 0)
    previousPathname.current = pathname
  }, [pathname, hash, key, navigationType])

  return null
}

export default ScrollManager
