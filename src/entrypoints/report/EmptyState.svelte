<!-- ==============================================================
     Name:    report/EmptyState
     Goal:    What the report shows when it has no report to show: it was
              opened without a page, or the page's report was cleared.
     Exports: default
     Depends: ui/context, components/PageHead, Button
     ============================================================== -->
<script lang="ts">
  import Button from '../../components/Button.svelte';
  import PageHead from '../../components/PageHead.svelte';
  import { getReportState } from '../../lib/ui/context';

  const ctx = getReportState();
</script>

{#if ctx.tabId === null}
  <PageHead
    title="No page to report on"
    lede="Open SEOLens from a page: click the SEOLens icon in the toolbar, or press Alt+Shift+S."
  />
{:else}
  <PageHead
    title="No report for this page yet"
    lede="Reports are cleared when their page closes or the browser restarts. Click the SEOLens icon on the page, or press Alt+Shift+S."
  >
    {#snippet action()}
      {#if !ctx.tabClosed}
        <Button
          label={ctx.analysing ? 'Analysing…' : 'Analyse the page'}
          kind="primary"
          icon="rotate-cw"
          disabled={ctx.analysing}
          onclick={() => ctx.analyseAgain()}
        />
      {/if}
    {/snippet}
  </PageHead>
{/if}
