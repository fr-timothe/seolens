// ==============================================================
// Name:    popup/main
// Goal:    Mount the quick view, the popup of the toolbar icon.
// Exports: none (an entrypoint)
// Depends: svelte, popup/App, styles
// ==============================================================
import { mount } from 'svelte';
import '../../styles/theme.css';
import '../../styles/base.css';
import '../../styles/kit.css';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('The quick view has no #app element');

export default mount(App, { target });
