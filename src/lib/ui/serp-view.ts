// ==============================================================
// Name:    ui/serp-view
// Goal:    What the SERP snippet and width meters draw: how a title or
//          description fits a desktop result, the site's name and the
//          breadcrumb URL a results page shows.
// Exports: SerpFit, fitTitle, fitDescription, siteName, breadcrumbUrl
// Depends: serp, measure
// ==============================================================
import { measureText } from '../measure';
import { SERP, fitToWidth, type Fit } from '../serp';

export interface SerpFit extends Fit {
  limit: number;
  /** Pixels past the limit, 0 when it fits. */
  overflowPx: number;
}

function fit(text: string, spec: { font: string; limit: number }): SerpFit {
  const result = fitToWidth(text, spec.font, spec.limit, measureText);
  return { ...result, limit: spec.limit, overflowPx: Math.max(Math.round(result.width - spec.limit), 0) };
}

/** How `title` fits a desktop result. Needs a canvas: call it in a page, not in a worker. */
export function fitTitle(title: string): SerpFit {
  return fit(title, SERP.title);
}

/** How `description` fits a desktop result. Needs a canvas: call it in a page, not in a worker. */
export function fitDescription(description: string): SerpFit {
  return fit(description, SERP.description);
}

/** The name a result shows above its URL: the host without "www.". Returns the input when it is no URL. */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** "https://www.example.com › guides › cold-brew", as results pages show URLs. Returns the input when it is no URL. */
export function breadcrumbUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean).map((p) => decodeURIComponent(p));
    return [`${u.protocol}//${u.host}`, ...parts].join(' › ');
  } catch {
    return url;
  }
}
