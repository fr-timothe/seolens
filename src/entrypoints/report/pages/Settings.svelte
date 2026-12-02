<!-- ==============================================================
     Name:    report/pages/Settings
     Goal:    The settings: how SEOLens is called (shortcut, toolbar
              icon, where the report opens), the theme, the sites it may
              read, what it keeps, and the credits. Saved as soon as they
              change.
     Exports: default
     Depends: wxt/browser, settings, ui/env, ui/theme, report/settings,
              components/*
     ============================================================== -->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { browser } from 'wxt/browser';
  import { version } from '../../../../package.json';
  import Button from '../../../components/Button.svelte';
  import Chip from '../../../components/Chip.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Note from '../../../components/Note.svelte';
  import PageHead from '../../../components/PageHead.svelte';
  import Section from '../../../components/Section.svelte';
  import Segmented from '../../../components/Segmented.svelte';
  import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../../../lib/settings';
  import { isPreview, previewTheme } from '../../../lib/ui/env';
  import { applyTheme } from '../../../lib/ui/theme';
  import SiteAccess from '../settings/SiteAccess.svelte';

  const TOOLBAR = [
    { value: 'quick-view', label: 'Quick view' },
    { value: 'full-report', label: 'Full report' },
  ] as const;
  const POSITION = [
    { value: 'next-to-page', label: 'Next to the page' },
    { value: 'end', label: 'At the end' },
  ] as const;
  const THEME = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ] as const;

  // Every third-party asset bundled in the extension; keep in step with CREDITS.md.
  const CREDITS = [
    {
      name: 'Atkinson Hyperlegible Next',
      author: 'Braille Institute, designed by Applied Design Works and Letters from Sweden',
      license: 'SIL Open Font License 1.1',
      url: 'https://github.com/googlefonts/atkinson-hyperlegible-next',
    },
    {
      name: 'Atkinson Hyperlegible Mono',
      author: 'Braille Institute, designed by Applied Design Works and Letters from Sweden',
      license: 'SIL Open Font License 1.1',
      url: 'https://github.com/googlefonts/atkinson-hyperlegible-next-mono',
    },
    { name: 'Lucide icons', author: 'Lucide Icons and Contributors', license: 'ISC License', url: 'https://github.com/lucide-icons/lucide' },
    {
      name: 'Feather icons, the base of some Lucide icons',
      author: 'Cole Bemis',
      license: 'MIT License',
      url: 'https://github.com/feathericons/feather',
    },
    { name: 'Svelte', author: 'Svelte Contributors', license: 'MIT License', url: 'https://github.com/sveltejs/svelte' },
    { name: 'WXT and @wxt-dev/browser', author: 'Aaron Klinker', license: 'MIT License', url: 'https://github.com/wxt-dev/wxt' },
  ] as const;

  const firefox = import.meta.env.BROWSER === 'firefox';
  const preview = isPreview();

  let settings = $state<Settings>({ ...DEFAULT_SETTINGS, theme: preview ? (previewTheme() ?? 'system') : 'system' });
  let shortcut = $state<string[] | null>(preview ? ['Alt', 'Shift', 'S'] : null);
  let saved = $state(false);

  async function save(patch: Partial<Settings>): Promise<void> {
    if (patch.theme) applyTheme(patch.theme);
    if (preview) return;
    settings = await saveSettings(patch);
    saved = true;
    setTimeout(() => (saved = false), 2000);
  }

  async function loadShortcut(): Promise<void> {
    const commands = await browser.commands.getAll();
    const keys = commands.find((c) => c.name === '_execute_action')?.shortcut ?? '';
    shortcut = keys ? keys.split('+') : [];
  }

  function openShortcuts(): void {
    void browser.tabs.create({ url: 'chrome://extensions/shortcuts' });
  }

  onMount(() => {
    if (preview) return;
    void loadSettings().then((s) => (settings = s));
    void loadShortcut();
  });
</script>

<PageHead
  title="Settings"
  lede="SEOLens reads a page only when you call it, and keeps nothing once the tab closes."
/>

{#snippet row(name: string, hint: string, control: Snippet)}
  <div class="row">
    <span class="words">
      <span class="name">{name}</span>
      <span class="hint">{hint}</span>
    </span>
    <div class="control">{@render control()}</div>
  </div>
{/snippet}

{#snippet keys()}
  {#if shortcut?.length}
    <span class="keys" aria-label="Shortcut: {shortcut.join(' ')}">
      {#each shortcut as key, i (i)}<kbd>{key}</kbd>{/each}
    </span>
  {:else if shortcut}
    <span class="unset">Not set</span>
  {/if}
  {#if !firefox}<Button label="Change" kind="ghost" small icon="external-link" onclick={openShortcuts} />{/if}
{/snippet}

{#snippet menu()}<Chip label="Always on" />{/snippet}

{#snippet toolbar()}
  <Segmented label="Toolbar icon" options={TOOLBAR} bind:value={settings.toolbarAction} onchange={(v) => save({ toolbarAction: v })} />
{/snippet}

{#snippet position()}
  <Segmented label="Full report tab" options={POSITION} bind:value={settings.reportPosition} onchange={(v) => save({ reportPosition: v })} />
{/snippet}

<div class="columns" style:--side="minmax(0, 1fr)">
  <div class="stack">
    <Section title="Calling SEOLens">
      <div class="card rows">
        {@render row(
          'Keyboard shortcut',
          firefox
            ? 'Change it in Firefox: Add-ons and themes, the gear menu, then Manage extension shortcuts.'
            : "Change it in Chrome's shortcut settings.",
          keys,
        )}
        {@render row('Right-click menu', 'Inspect this page, a link or the selected text', menu)}
        {@render row('Toolbar icon', 'Analyses the page, then opens', toolbar)}
        {@render row('Full report tab', 'Where the new tab opens', position)}
      </div>
    </Section>
    <Section title="Appearance">
      <Segmented label="Theme" options={THEME} full bind:value={settings.theme} onchange={(v) => save({ theme: v })} />
    </Section>
  </div>

  <div class="stack">
    <SiteAccess />
    <Section title="Data">
      <p class="card padded text">
        Results stay in this browser's memory, one per tab, and are deleted when the tab closes or the browser quits.
        Your settings sync with your browser account, if you use one.
      </p>
    </Section>
    <Section title="Third-party metrics">
      <div class="card padded plugin">
        <Icon name="puzzle" size={18} colour="var(--ink-2)" />
        <span class="words">
          <span class="name">No plugin installed</span>
          <span class="hint">Semrush, Ahrefs or Moz may come later, each with your own API key and its own permission.</span>
        </span>
      </div>
    </Section>
    <Section title="Credits">
      <ul class="card padded credits">
        {#each CREDITS as credit (credit.name)}
          <li class="words">
            <span class="name">{credit.name}</span>
            <span class="hint">{credit.author}. {credit.license}.</span>
            <a class="hint" href={credit.url} target="_blank" rel="noreferrer">{credit.url.replace('https://', '')}</a>
          </li>
        {/each}
      </ul>
    </Section>
    <Note icon="info">SEOLens {version}. Open source, no account, no telemetry.</Note>
  </div>
</div>

{#if saved}<span class="visually-hidden" role="status">Settings saved</span>{/if}

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 16px;
  }

  .words {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-weight: 500;
  }

  .hint {
    color: var(--ink-2);
    font-size: 13px;
  }

  .control {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
  }

  .keys {
    display: flex;
    gap: 4px;
  }

  kbd {
    min-width: 28px;
    padding: 3px 7px;
    border: 1px solid var(--line);
    border-bottom-width: 2px;
    border-radius: 6px;
    background: var(--surface);
    font: inherit;
    font-size: 12px;
    font-weight: 700;
    text-align: center;
  }

  .unset {
    color: var(--ink-2);
    font-size: 13px;
  }

  .text {
    margin: 0;
    line-height: 22px;
  }

  .credits {
    display: grid;
    gap: 12px;
    margin: 0;
    list-style: none;
  }

  .credits a {
    overflow-wrap: anywhere;
  }

  .plugin {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
</style>
