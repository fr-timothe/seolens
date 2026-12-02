// ==============================================================
// Name:    wxt.config
// Goal:    Build SEOLens for Chrome and Firefox (Manifest V3) with the
//          smallest permission set: nothing runs until the user calls it.
// Depends: wxt, @wxt-dev/module-svelte
// ==============================================================
import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-svelte'],
  // Firefox too: optional_host_permissions needs Manifest V3 there (Firefox 128+).
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: 'SEOLens',
    description:
      'On-demand SEO inspector. Runs only when you call it, and every check stays in your browser.',
    permissions: ['activeTab', 'scripting', 'storage', 'contextMenus'],
    optional_host_permissions: ['https://*/*', 'http://*/*'],
    action: { default_title: 'SEOLens: inspect this page' },
    commands: {
      _execute_action: {
        suggested_key: { default: 'Alt+Shift+S' },
        description: 'Open the quick view',
      },
      'open-report': { description: 'Open the full report' },
      'toggle-highlight': { description: 'Toggle link highlighting on the page' },
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'seolens@fr-timothe.github.io',
              strict_min_version: '128.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : { minimum_chrome_version: '116' }),
  }),
});
