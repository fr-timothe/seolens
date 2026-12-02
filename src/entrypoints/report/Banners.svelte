<!-- ==============================================================
     Name:    report/Banners
     Goal:    What the report must say above its page: an action that
              failed (no access, a page browsers protect, an error), the
              page's tab closed, or the page changed since the report.
     Exports: default
     Depends: ui/context, components/Banner, Button
     ============================================================== -->
<script lang="ts">
  import Banner from '../../components/Banner.svelte';
  import Button from '../../components/Button.svelte';
  import { getReportState } from '../../lib/ui/context';

  const ctx = getReportState();
  const failure = $derived(ctx.failure);
</script>

{#if failure && failure.code === 'no-access'}
  <Banner tone="warn" icon="lock" title="SEOLens can't read this page right now" role="alert">
    {#if ctx.report && !ctx.report.stale}
      Click the SEOLens icon on the page, or press Alt+Shift+S. Or let SEOLens read this site each time you ask.
    {:else}
      The tab may show another site now. Click the SEOLens icon on that page, or press Alt+Shift+S.
    {/if}
    {#snippet actions()}
      <!-- A stale report's site may not be the one the tab shows now: allowing it would not help. -->
      {#if ctx.report && !ctx.report.stale}
        <Button label="Allow on this site" kind="primary" small onclick={() => ctx.allowOnSite()} />
      {/if}
      <Button label="Dismiss" kind="ghost" small onclick={() => (ctx.failure = null)} />
    {/snippet}
  </Banner>
{:else if failure && failure.code === 'restricted-page'}
  <Banner tone="info" icon="info" title="Browsers don't let extensions read this page" role="alert">
    That covers the browser's own pages, its extension store, its PDF viewer and other extensions' pages.
    {#snippet actions()}
      <Button label="Dismiss" kind="ghost" small onclick={() => (ctx.failure = null)} />
    {/snippet}
  </Banner>
{:else if failure && failure.code === 'failed'}
  <Banner tone="fail" icon="octagon-x" title="Something went wrong" role="alert">
    {failure.message}
    {#snippet actions()}
      <Button label="Dismiss" kind="ghost" small onclick={() => (ctx.failure = null)} />
    {/snippet}
  </Banner>
{/if}

{#if ctx.tabClosed}
  <Banner tone="neutral" icon="x" title="The page's tab is closed" role="status">
    You can still read and export this report. To analyse the page again, open it and call SEOLens.
  </Banner>
{:else if ctx.report?.stale}
  <Banner tone="info" icon="rotate-cw" title="This page has changed since the report" role="status">
    The tab went to another page after the analysis, so this report may not match what it shows now.
    {#snippet actions()}
      <Button label="Go to the page" icon="external-link" small onclick={() => ctx.goToPage()} />
    {/snippet}
  </Banner>
{/if}
