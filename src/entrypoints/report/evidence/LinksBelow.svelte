<!-- ==============================================================
     Name:    report/evidence/LinksBelow
     Goal:    Under the link tests: every unique URL the page links to,
              with its text, type, rel values and status; filters, a
              search, paging, the page highlight and the CSV export. A
              ?link= route selects that link's row and scrolls to it.
     Exports: default (props: link)
     Depends: export, ui/context, ui/files, ui/format, ui/links-view,
              components/*
     ============================================================== -->
<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import Button from '../../../components/Button.svelte';
  import Chip from '../../../components/Chip.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Note from '../../../components/Note.svelte';
  import RelChip from '../../../components/RelChip.svelte';
  import SearchBox from '../../../components/SearchBox.svelte';
  import Section from '../../../components/Section.svelte';
  import Segmented from '../../../components/Segmented.svelte';
  import { linksCsv } from '../../../lib/export';
  import { stripFragment } from '../../../lib/collect/url';
  import { getReportState } from '../../../lib/ui/context';
  import { downloadFile } from '../../../lib/ui/files';
  import { displayUrl, formatNumber, plural } from '../../../lib/ui/format';
  import { filterRows, linkRows, statusView, type LinkFilter, type LinkRow } from '../../../lib/ui/links-view';

  let { link }: { link?: string } = $props();

  const PAGE_SIZE = 25;

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);
  const rows = $derived(linkRows(snapshot));

  const selected = untrack(() => findRow(rows, link));
  const selectedHref = selected?.href ?? null;
  let filter = $state<LinkFilter>('all');
  let query = $state('');
  let page = $state(selected ? Math.floor(untrack(() => rows.indexOf(selected)) / PAGE_SIZE) : 0);
  let table: HTMLTableElement | undefined = $state();

  const shown = $derived(filterRows(rows, filter, query));
  const pages = $derived(Math.max(1, Math.ceil(shown.length / PAGE_SIZE)));
  const current = $derived(Math.min(page, pages - 1));
  const visible = $derived(shown.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE));

  const filters = $derived(
    (
      [
        ['all', 'All'],
        ['internal', 'Internal'],
        ['external', 'External'],
        ['rel', 'With rel'],
      ] as const
    ).map(([value, label]) => ({ value, label: `${label} ${formatNumber(filterRows(rows, value, '').length)}` })),
  );

  function findRow(all: readonly LinkRow[], href: string | undefined): LinkRow | null {
    if (!href) return null;
    return all.find((r) => r.href === href) ?? all.find((r) => stripFragment(r.href) === stripFragment(href)) ?? null;
  }

  /** "/guides/a" on the page's own origin, "shop.example/jar" elsewhere. */
  function shortUrl(url: string): string {
    try {
      const u = new URL(url);
      if (u.origin === snapshot.origin) return `${u.pathname}${u.search}${u.hash}`;
    } catch {
      return url;
    }
    return displayUrl(url);
  }

  function setQuery(value: string): void {
    query = value;
    page = 0;
  }

  onMount(() => {
    if (!selected) return;
    tick().then(() => {
      const row = table?.querySelector<HTMLTableRowElement>('tr[aria-current="true"]');
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      row?.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
      row?.focus({ preventScroll: true });
    });
  });
</script>

<Section title="Every link on the page" gap={12}>
  <div class="toolbar">
    <Segmented label="Which links" options={filters} bind:value={filter} onchange={() => (page = 0)} />
    <SearchBox label="Filter by URL or anchor text" bind:value={() => query, setQuery} width={280} />
    <span class="spacer"></span>
    <Button
      label="Highlight on page"
      kind="primary"
      icon="highlighter"
      small
      disabled={ctx.tabClosed}
      onclick={() => ctx.showOnPage({ kind: 'links' })}
    />
    <Button label="Export CSV" icon="download" small onclick={() => downloadFile(linksCsv(snapshot))} />
  </div>

  <div class="card">
    <table class="table" bind:this={table}>
      <thead>
        <tr>
          <th scope="col">Anchor text</th>
          <th scope="col">URL</th>
          <th scope="col" class="type">Type</th>
          <th scope="col" class="rel">rel</th>
          <th scope="col" class="status">Status</th>
        </tr>
      </thead>
      <tbody>
        {#each visible as row (row.href)}
          {@const status = statusView(row)}
          {@const isSelected = row.href === selectedHref}
          <tr
            class="tone-row-{status.tone}"
            class:selected={isSelected}
            aria-current={isSelected ? 'true' : undefined}
            tabindex={isSelected ? -1 : undefined}
          >
            <td class="anchor" class:empty={!row.text}>{row.text || 'No text'}</td>
            <td>
              <span class="url">
                <Icon name={row.internal ? 'link' : 'external-link'} size={14} colour="var(--ink-3)" />
                {#if row.web}
                  <a class="url-text" href={row.href} target="_blank" rel="noopener noreferrer">{shortUrl(row.href)}</a>
                {:else}
                  <span class="url-text mono">{row.href}</span>
                {/if}
                {#if row.count > 1}<Chip label="{row.count}×" size={11} strong />{/if}
              </span>
              {#if row.status?.redirected && row.status.finalUrl !== row.href}
                <span class="final">To {shortUrl(row.status.finalUrl)}</span>
              {/if}
            </td>
            <td>{row.internal ? 'Internal' : 'External'}</td>
            <td>
              {#if row.rel.length}
                <span class="rels">{#each row.rel as rel (rel)}<RelChip {rel} />{/each}</span>
              {:else}
                <span class="quiet">follow</span>
              {/if}
            </td>
            <td>
              {#if status.tone === 'lock'}
                <span class="quiet with-icon"><Icon name="lock" size={14} />{status.label}</span>
              {:else if status.tone === 'none'}
                <span class="quiet">{status.label}</span>
              {:else}
                <Chip label={status.label} tone={status.tone} strong />
              {/if}
            </td>
          </tr>
        {:else}
          <tr><td colspan="5" class="quiet">No link matches these filters.</td></tr>
        {/each}
      </tbody>
    </table>
    <div class="foot">
      <p class="quiet">
        {#if shown.length}
          Showing {formatNumber(current * PAGE_SIZE + 1)}–{formatNumber(current * PAGE_SIZE + visible.length)} of
          {plural(shown.length, 'unique link')}
        {:else}
          No links to show
        {/if}
      </p>
      {#if pages > 1}
        <Button label="Previous" kind="ghost" icon="chevron-left" small disabled={current === 0} onclick={() => (page = current - 1)} />
        <Button label="Next" small disabled={current >= pages - 1} onclick={() => (page = current + 1)} />
      {/if}
    </div>
  </div>
  <Note>Same-site links are checked right away. Other sites need your permission.</Note>
</Section>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .spacer {
    flex: 1;
  }

  .table {
    table-layout: fixed;
  }

  .type {
    width: 100px;
  }

  .rel {
    width: 200px;
  }

  .status {
    width: 150px;
  }

  td {
    overflow-wrap: anywhere;
  }

  .anchor {
    font-weight: 500;
  }

  .anchor.empty,
  .quiet {
    color: var(--ink-3);
    font-size: 13px;
    font-weight: 400;
  }

  .url {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .url-text {
    min-width: 0;
    overflow: hidden;
    color: var(--ink-2);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a.url-text {
    text-decoration: none;
  }

  a.url-text:hover {
    text-decoration: underline;
  }

  .final {
    display: block;
    margin: 2px 0 0 20px;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .rels {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .with-icon {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .tone-row-fail {
    background: var(--fail-bg);
  }

  .tone-row-warn {
    background: var(--warn-bg);
  }

  tr.selected {
    background: var(--marker-soft);
    box-shadow: inset 4px 0 0 var(--marker);
  }

  .foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--line);
  }

  .foot p {
    flex: 1;
  }
</style>
