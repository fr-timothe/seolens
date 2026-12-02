// ==============================================================
// Name:    checks/cross-origin
// Goal:    Tell a request that redirected to another site, which SEOLens
//          refuses to follow without permission, from a failed one.
// Exports: leftOrigin
// Depends: collect/net
// ==============================================================
import { CROSS_ORIGIN_REDIRECT } from '../collect/net';

/**
 * True when the request stopped at a redirect to another origin: the
 * target answered, with a redirect, but where it leads was not asked.
 */
export function leftOrigin(r: { status: number; redirected: boolean; error?: string }): boolean {
  return r.status === 0 && r.redirected && r.error === CROSS_ORIGIN_REDIRECT;
}
