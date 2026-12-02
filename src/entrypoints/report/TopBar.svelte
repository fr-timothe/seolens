<!-- ==============================================================
     Name:    report/TopBar
     Goal:    The report's top bar: the brand, the analysed page (title,
              URL, when it was analysed) and the page actions: go to the
              page, analyse again, export.
     Exports: default
     Depends: ui/context, ui/format, ui/router, components/Logo, Button,
              Icon
     ============================================================== -->
<script lang="ts">
  import Button from '../../components/Button.svelte';
  import Icon from '../../components/Icon.svelte';
  import Logo from '../../components/Logo.svelte';
  import { getReportState } from '../../lib/ui/context';
  import { displayUrl, formatAnalysed } from '../../lib/ui/format';
  import { navigate } from '../../lib/ui/router.svelte';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report?.snapshot);
  const canAct = $derived(!ctx.tabClosed && (ctx.preview || ctx.tabId !== null));
</script>

<header class="top-bar">
  <Logo size={26} />
  {#if snapshot}
    <span class="divider" aria-hidden="true"></span>
    <div class="page">
      <span class="tile" aria-hidden="true"><Icon name="globe" size={16} /></span>
      <div class="text">
        <p class="title">{snapshot.title || displayUrl(snapshot.url)}</p>
        <p class="meta">
          <span class="url">{displayUrl(snapshot.url)}</span>
          <span class="when"><Icon name="clock" size={12} />{formatAnalysed(snapshot.takenAt)}</span>
        </p>
      </div>
    </div>
    <div class="actions">
      <Button label="Go to the page" kind="ghost" icon="external-link" small disabled={!canAct} onclick={() => ctx.goToPage()} />
      <Button
        label={ctx.analysing ? 'Analysing…' : 'Analyse again'}
        icon="rotate-cw"
        small
        disabled={!canAct || ctx.analysing}
        title={ctx.tabClosed ? 'The page’s tab is closed' : undefined}
        onclick={() => ctx.analyseAgain()}
      />
      <Button label="Export" icon="download" small onclick={() => navigate({ page: 'export' })} />
    </div>
  {/if}
</header>

<style>
  .top-bar {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 24px 12px 20px;
    border-bottom: 1px solid var(--line);
    background: var(--surface);
  }

  .divider {
    flex: none;
    width: 1px;
    height: 32px;
    background: var(--line);
  }

  .page {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .tile {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: var(--sunken);
    color: var(--ink-2);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .title {
    overflow: hidden;
    font-size: 15px;
    font-weight: 700;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta {
    display: flex;
    gap: 12px;
    min-width: 0;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .url {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .when {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
  }

  .actions {
    display: flex;
    flex: none;
    gap: 8px;
  }
</style>
