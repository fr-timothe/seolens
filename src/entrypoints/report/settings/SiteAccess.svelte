<!-- ==============================================================
     Name:    report/settings/SiteAccess
     Goal:    The Site access card of Settings: the tab you call SEOLens
              on, always, then each site you allowed, with Remove.
              Follows permissions granted or removed elsewhere.
     Exports: default
     Depends: wxt/browser, ui/env, components/*
     ============================================================== -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from 'wxt/browser';
  import Button from '../../../components/Button.svelte';
  import Chip from '../../../components/Chip.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Section from '../../../components/Section.svelte';
  import { isPreview } from '../../../lib/ui/env';

  const PREVIEW_ORIGINS = ['https://de.brewlab.example/*'];

  let origins = $state<string[]>([]);

  /** "https://de.brewlab.example/*" reads "de.brewlab.example"; other schemes keep theirs. */
  function siteOf(pattern: string): string {
    return pattern.replace(/^https:\/\//, '').replace(/\/\*$/, '');
  }

  async function refresh(): Promise<void> {
    const all = await browser.permissions.getAll();
    origins = (all.origins ?? []).filter((o) => /^https?:\/\//.test(o));
  }

  async function remove(origin: string): Promise<void> {
    if (isPreview()) {
      origins = origins.filter((o) => o !== origin);
      return;
    }
    await browser.permissions.remove({ origins: [origin] });
    await refresh();
  }

  onMount(() => {
    if (isPreview()) {
      origins = [...PREVIEW_ORIGINS];
      return;
    }
    void refresh();
    const onChange = (): void => void refresh();
    browser.permissions.onAdded.addListener(onChange);
    browser.permissions.onRemoved.addListener(onChange);
    return () => {
      browser.permissions.onAdded.removeListener(onChange);
      browser.permissions.onRemoved.removeListener(onChange);
    };
  });
</script>

<Section title="Site access" note="Asked only when a test needs it">
  <ul class="card rows">
    <li class="row">
      <Icon name="shield-check" size={18} colour="var(--ink-2)" />
      <span class="words">
        <span class="name">This tab, when you call SEOLens</span>
        <span class="hint">Ends when you leave the page</span>
      </span>
      <Chip label="Always" />
    </li>
    {#each origins as origin (origin)}
      <li class="row">
        <Icon name="globe" size={18} colour="var(--ink-2)" />
        <span class="words">
          <span class="name">{siteOf(origin)}</span>
          <span class="hint">SEOLens may fetch its pages to check links and alternates</span>
        </span>
        <Button label="Remove" kind="ghost" small title="Stop SEOLens reading {siteOf(origin)}" onclick={() => remove(origin)} />
      </li>
    {:else}
      <li class="row empty">No other site yet.</li>
    {/each}
  </ul>
</Section>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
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
    overflow-wrap: anywhere;
  }

  .hint,
  .empty {
    color: var(--ink-2);
    font-size: 13px;
  }
</style>
