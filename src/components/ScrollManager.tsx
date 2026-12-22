import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Client-side navigation doesn't scroll by itself: go to the #hash target, or to the top of a new page.
function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  const navigationType = useNavigationType()

  // `key` changes on every click, so clicking the same link again scrolls again.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, hash, key, navigationType])

  return null
}

export default ScrollManager
