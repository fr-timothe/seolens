// ==============================================================
// Name:    checks/sections/title-description.test
// Goal:    Missing, repeated, short and cut titles and descriptions,
//          measured with the fake text measure.
// ==============================================================
import { describe, expect, test } from 'bun:test';
import { titleDescriptionChecks } from './title-description';
import { blankSnapshot, byId, fakeCtx, ids } from '../test-snapshot';

describe('titleDescriptionChecks', () => {
  test('a good title and description pass', () => {
    expect(ids(titleDescriptionChecks(blankSnapshot(), fakeCtx))).toEqual([
      'title-description.title-count:pass',
      'title-description.title-width:pass',
      'title-description.description-count:pass',
      'title-description.description-width:pass',
    ]);
  });

  test('no title fails, no description warns', () => {
    const s = blankSnapshot();
    s.rendered.titles = [];
    s.rendered.metaDescriptions = [];
    const r = titleDescriptionChecks(s, fakeCtx);
    expect(ids(r)).toEqual(['title-description.title-count:fail', 'title-description.description-count:warn']);
  });

  test('a cut description warns with its width and opens the SERP preview', () => {
    const s = blankSnapshot();
    s.rendered.metaDescriptions = ['word '.repeat(60).trim()];
    const cut = byId(titleDescriptionChecks(s, fakeCtx), 'title-description.description-width');
    expect(cut).toMatchObject({ status: 'warn', title: 'Meta description gets cut', measure: '1,884 of 920 px' });
    expect(cut.actions).toEqual([{ kind: 'open-page', label: 'Open SERP preview', page: 'serp' }]);
  });

  test('a short title warns, several titles warn', () => {
    const s = blankSnapshot();
    s.rendered.titles = ['Home', 'Home again'];
    const r = titleDescriptionChecks(s, fakeCtx);
    expect(byId(r, 'title-description.title-width')).toMatchObject({ status: 'warn', title: 'Title is short' });
    expect(byId(r, 'title-description.title-count')).toMatchObject({ status: 'warn', title: 'Several title tags' });
  });
});
