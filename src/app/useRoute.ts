/** useRoute — The route named by the URL hash, followed as the user navigates. */
import { useEffect, useState } from 'react';

import { parseRoute, type Route } from './routes';

/**
 * Route named by the URL hash. Navigation is a plain link (`<a href="#chat">`): the back button,
 * a reload and a shared link all land on the same screen; a new screen starts at its top.
 *
 * @returns The current route.
 */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
}
