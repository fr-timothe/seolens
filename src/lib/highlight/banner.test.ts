// ==============================================================
// Name:    highlight/banner.test
// Goal:    The banner's icon is built as SVG nodes, not parsed markup.
// Depends: bun:test, linkedom, highlight/banner
// ==============================================================
import { expect, test } from 'bun:test';
import { parseHTML } from 'linkedom';
import { renderBanner } from './banner';

test('the banner icon is an SVG element with its two paths', () => {
  const { document } = parseHTML('<html><body></body></html>');
  const root = document.createElement('div') as unknown as ShadowRoot;
  const banner = renderBanner(root, 'Links shown', () => {});
  const svg = banner.querySelector('svg');
  expect(svg?.namespaceURI).toBe('http://www.w3.org/2000/svg');
  expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
  expect(svg?.querySelectorAll('path')).toHaveLength(2);
});
