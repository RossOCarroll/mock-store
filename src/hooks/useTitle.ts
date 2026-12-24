import { useEffect } from 'react'

const SITE_NAME = 'Mock Store'

/** Sets the browser tab's title while the page is shown. Leave `title` out while it isn't known yet. */
export function useTitle(title?: string): void {
  useEffect(() => {
    if (!title) return
    document.title = `${title} | ${SITE_NAME}`
    return () => {
      document.title = SITE_NAME
    }
  }, [title])
}
