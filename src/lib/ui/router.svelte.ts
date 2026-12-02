// ==============================================================
// Name:    ui/router
// Goal:    The current report route as reactive state, following the
//          URL hash (back and forward buttons included).
// Exports: router, navigate
// Depends: ui/route
// ==============================================================
import { parseRoute, routeHref, type Route } from './route';

let current = $state<Route>(parseRoute(location.hash));

window.addEventListener('hashchange', () => {
  current = parseRoute(location.hash);
});

/** Reactive: read `router.route` in a component or a $derived. */
export const router = {
  get route(): Route {
    return current;
  },
};

/** Goes to `route`; the hashchange event updates `router.route`. */
export function navigate(route: Route): void {
  location.hash = routeHref(route).slice(1);
}
