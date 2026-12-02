// ==============================================================
// Name:    entrypoints/collector
// Goal:    Unlisted script injected on demand by the background
//          (scripting.executeScript, files: ['/collector.js']). Its value
//          is the page's CollectedPage: executeScript resolves with it.
// Exports: default (the unlisted script)
// Depends: wxt, collect/collect-page
// ==============================================================
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { type CollectedPage, collectPage } from '../lib/collect/collect-page';

export default defineUnlistedScript((): Promise<CollectedPage> => collectPage());
