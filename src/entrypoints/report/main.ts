// ==============================================================
// Name:    report/main
// Goal:    Mount the full report, the extension page that opens in its
//          own tab (report.html?tab=<id>#/<route>).
// Exports: none (an entrypoint)
// Depends: svelte, report/App, styles
// ==============================================================
import { mount } from 'svelte';
import '../../styles/theme.css';
import '../../styles/base.css';
import '../../styles/kit.css';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('The report page has no #app element');

export default mount(App, { target });
