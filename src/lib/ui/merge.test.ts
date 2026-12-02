// ==============================================================
// Name:    ui/merge.test
// Goal:    Which external URLs the report checks once their sites are
//          allowed: allowed origins only, unique, never a cut href.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { blankSnapshot } from '../checks/test-snapshot';
import { MAX_HREF, capHref } from '../collect/links';
import type { LinkFact } from '../model/snapshot';
import { externalUrlsToCheck } from './merge';

const link = (href: string): LinkFact =>
  ({ href, text: 'x', textSource: 'text', rel: [], internal: false, protocol: new URL(href).protocol, selector: 'a', inRaw: true });

describe('externalUrlsToCheck', () => {
  test('keeps unique links on allowed origins and leaves out cut hrefs', () => {
    const long = capHref(`https://a.example/${'x'.repeat(MAX_HREF)}`);
    const s = blankSnapshot();
    s.links = [
      link('https://a.example/one'),
      link('https://a.example/one'),
      link('https://b.example/two'),
      link(long),
    ];
    expect(externalUrlsToCheck(s, ['https://a.example/*'])).toEqual(['https://a.example/one']);
  });
});
