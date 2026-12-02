// ==============================================================
// Name:    entrypoints/perf
// Goal:    Unlisted script injected in the page's MAIN world
//          (scripting.executeScript, world: 'MAIN', files: ['/perf.js']).
//          Its value is the page's PerfFacts.
// Exports: default (the unlisted script)
// Depends: wxt, collect/perf
// ==============================================================
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { measurePerf } from '../lib/collect/perf';
import type { PerfFacts } from '../lib/model/snapshot';

export default defineUnlistedScript((): Promise<PerfFacts> => measurePerf());
