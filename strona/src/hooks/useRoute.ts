import { useEffect, useState } from 'react'
import { parseRoute, type Route } from '../lib/routes'

/** The current subpage, from the URL hash; the back button works as usual. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))

  useEffect(() => {
    function onHashChange() {
      setRoute(parseRoute(window.location.hash))
    }

    window.addEventListener('hashchange', onHashChange)

    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return route
}
