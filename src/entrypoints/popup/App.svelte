<!-- ==============================================================
     Name:    popup/App
     Goal:    The quick view: analyses the active tab as it opens, then
              shows the page, its counts and what to fix first, or why
              it could not. Each action closes the popup once done.
     Exports: default
     Depends: wxt/browser, messaging/api, ui/env, ui/results, ui/theme,
              ui/format, popup/Summary, popup/FailureView, components/*
     ============================================================== -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from 'wxt/browser';
  import Icon from '../../components/Icon.svelte';
  import Logo from '../../components/Logo.svelte';
  import { analyse, highlight, openReport } from '../../lib/messaging/api';
  import type { ActionResponse, Failure, FailureCode } from '../../lib/messaging/messages';
  import type { TestResult } from '../../lib/model/types';
  import { isPreview } from '../../lib/ui/env';
  import { displayUrl, formatAnalysed } from '../../lib/ui/format';
  import { computeResults, previewReport } from '../../lib/ui/results';
  import { followTheme } from '../../lib/ui/theme';
  import FailureView from './FailureView.svelte';
  import Summary from './Summary.svelte';

  interface Page {
    title: string;
    url: string;
    /** When the snapshot was taken; null until the analysis ends. */
    takenAt: number | null;
  }

  type View =
    | { kind: 'loading' }
    | { kind: 'ready'; results: TestResult[] }
    | { kind: 'failed'; failure: Failure };

  const FAILURE_CODES: readonly FailureCode[] = ['no-access', 'restricted-page', 'closed', 'failed'];

  const preview = isPreview();
  let view = $state<View>({ kind: 'loading' });
  let page = $state<Page | null>(null);
  let tabId: number | null = null;
  /** An action that failed after the analysis; the summary stays. */
  let actionFailure = $state<Failure | null>(null);

  function failed(code: FailureCode, message: string): View {
    return { kind: 'failed', failure: { ok: false, code, message } };
  }

  function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  /** ?failure=<code> in a preview shows that failure, to check its wording. */
  function previewView(): View {
    const code = FAILURE_CODES.find((c) => c === new URLSearchParams(location.search).get('failure'));
    if (code) return failed(code, 'The page did not answer in time.');
    const report = previewReport();
    const { snapshot } = report;
    page = { title: snapshot.title, url: snapshot.url, takenAt: snapshot.takenAt };
    return { kind: 'ready', results: computeResults(report) };
  }

  async function load(): Promise<void> {
    view = { kind: 'loading' };
    actionFailure = null;
    if (preview) {
      view = previewView();
      return;
    }
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (tab?.id === undefined) {
        view = failed('failed', 'There is no tab to analyse.');
        return;
      }
      tabId = tab.id;
      page = { title: tab.title ?? '', url: tab.url ?? '', takenAt: null };
      const response = await analyse(tab.id);
      if (!response.ok) {
        view = { kind: 'failed', failure: response };
        return;
      }
      const { snapshot } = response.report;
      page = { title: snapshot.title, url: snapshot.url, takenAt: snapshot.takenAt };
      view = { kind: 'ready', results: computeResults(response.report) };
    } catch (error) {
      view = failed('failed', messageOf(error));
    }
  }

  /** Runs an action on the page's tab, then closes the popup; on failure, says why and stays open. */
  async function act(run: (tabId: number) => Promise<ActionResponse>): Promise<void> {
    if (preview || tabId === null) return;
    actionFailure = null;
    try {
      const response = await run(tabId);
      if (response.ok) window.close();
      else actionFailure = response;
    } catch (error) {
      actionFailure = { ok: false, code: 'failed', message: messageOf(error) };
    }
  }

  function openSettings(): void {
    if (preview) return;
    if (tabId !== null) {
      void act((id) => openReport(id, 'settings'));
      return;
    }
    void browser.tabs.create({ url: `${browser.runtime.getURL('/report.html')}#/settings` }).then(() => window.close());
  }

  onMount(() => {
    const stopTheme = followTheme();
    void load();
    return stopTheme;
  });
</script>

<header>
  <Logo size={22} wordSize={17} />
  <button type="button" class="icon-button" aria-label="Settings" title="Settings" onclick={openSettings}>
    <Icon name="settings" size={18} />
  </button>
</header>

<main>
  {#if page}
    <div class="page">
      <h1 class="title">{page.title || displayUrl(page.url) || 'This tab'}</h1>
      {#if page.url}<p class="url">{displayUrl(page.url)}</p>{/if}
      {#if page.takenAt !== null}
        <p class="when"><Icon name="clock" size={14} />{formatAnalysed(page.takenAt)}</p>
      {/if}
    </div>
  {:else}
    <h1 class="visually-hidden">SEOLens quick view</h1>
  {/if}

  {#if view.kind === 'loading'}
    <p class="loading" role="status">
      <span class="spinner"><Icon name="rotate-cw" size={16} /></span>
      Analysing the page…
    </p>
  {:else if view.kind === 'failed'}
    <div class="block">
      <FailureView failure={view.failure} onretry={view.failure.code === 'restricted-page' || view.failure.code === 'closed' ? undefined : load} />
    </div>
  {:else}
    <Summary
      results={view.results}
      onopen={(route) => act((id) => openReport(id, route))}
      onhighlight={() => act((id) => highlight(id, { kind: 'links' }))}
    />
    {#if actionFailure}
      <div class="block">
        <FailureView failure={actionFailure} />
      </div>
    {/if}
  {/if}
</main>

<footer>
  <Icon name="shield-check" size={14} />
  <span>Everything ran in this browser. Nothing was sent.</span>
</footer>

<style>
  :global(body) {
    width: 360px;
    background: var(--canvas);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px 8px 14px;
    border-bottom: 1px solid var(--line);
  }

  .icon-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--ink-2);
    cursor: pointer;
  }

  .icon-button:hover {
    background: var(--sunken);
    color: var(--ink);
  }

  .page {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 14px 16px 0;
  }

  .title {
    display: -webkit-box;
    overflow: hidden;
    font-size: 15px;
    font-weight: 700;
    line-height: 20px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow-wrap: anywhere;
  }

  .url {
    overflow: hidden;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .when {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-top: 4px;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .loading {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 24px 16px 8px;
    color: var(--ink-2);
    font-size: 14px;
  }

  .spinner {
    display: inline-flex;
    animation: spin 1s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .block {
    padding: 14px 16px 0;
  }

  footer {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 16px;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  footer :global(svg) {
    flex: none;
    margin-top: 1px;
  }
</style>
