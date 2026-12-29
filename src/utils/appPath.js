// Base path the app is served from ("/" locally, "/uws_synthite_fc" on the server).
export const ROUTER_BASENAME = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/';

// Turns a link's href (which includes the base path) back into an in-app route for navigate().
export function toAppPath(href) {
  if (!href || ROUTER_BASENAME === '/') return href;
  if (href === ROUTER_BASENAME) return '/';
  return href.startsWith(`${ROUTER_BASENAME}/`) ? href.slice(ROUTER_BASENAME.length) : href;
}

// Full browser URL for an in-app route, for raw <a href> links (e.g. "open in new tab").
export function toHref(path) {
  return ROUTER_BASENAME === '/' ? path : `${ROUTER_BASENAME}${path}`;
}
