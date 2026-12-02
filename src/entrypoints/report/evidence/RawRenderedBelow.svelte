<!-- ==============================================================
     Name:    report/evidence/RawRenderedBelow
     Goal:    Under the Raw HTML vs rendered tests: what the HTML the
              server sends holds, next to the page after JavaScript.
              Rows that JavaScript changed are tinted.
     Exports: default
     Depends: model/snapshot, ui/context, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Banner from '../../../components/Banner.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Section from '../../../components/Section.svelte';
  import type { DocFacts } from '../../../lib/model/snapshot';
  import { getReportState } from '../../../lib/ui/context';
  import { formatNumber } from '../../../lib/ui/format';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);

  interface Field {
    label: string;
    read: (facts: DocFacts) => string;
    /** Crawlers need it in the HTML the server sends. */
    critical: boolean;
  }

  const none = '–';
  const first = (values: readonly string[]): string =>
    values.length === 0 ? none : values.length === 1 ? values[0]! : `${values[0]} (and ${values.length - 1} more)`;

  const FIELDS: readonly Field[] = [
    { label: 'Title', read: (f) => first(f.titles), critical: true },
    { label: 'Meta description', read: (f) => first(f.metaDescriptions), critical: true },
    { label: 'Canonical', read: (f) => first(f.canonicals), critical: true },
    { label: 'Robots meta', read: (f) => first(f.robotsMeta.map((m) => `${m.name}: ${m.content}`)), critical: true },
    { label: 'H1', read: (f) => first(f.h1), critical: true },
    { label: 'Words', read: (f) => formatNumber(f.wordCount), critical: false },
    {
      label: 'Links',
      read: (f) => `${formatNumber(f.linkCount)}, ${formatNumber(f.internalLinkCount)} internal`,
      critical: false,
    },
    {
      label: 'JSON-LD',
      read: (f) => (f.jsonLdCount ? `${f.jsonLdCount}: ${[...new Set(f.jsonLdTypes)].join(', ')}` : none),
      critical: false,
    },
    { label: 'hreflang tags', read: (f) => (f.hreflangCount ? formatNumber(f.hreflangCount) : none), critical: false },
  ];

  const rows = $derived.by(() => {
    const raw = snapshot.raw.facts;
    if (!raw) return [];
    return FIELDS.map((field) => {
      const before = field.read(raw);
      const after = field.read(snapshot.rendered);
      const changed = before !== after;
      return { label: field.label, before, after, tone: changed ? (field.critical ? 'fail' : 'marker') : null };
    });
  });
</script>

<Section title="Before and after JavaScript" note="Raw HTML fetched again without cookies, like a crawler">
  {#if snapshot.raw.facts}
    <div class="card">
      <table class="table">
        <thead>
          <tr>
            <th scope="col" class="label-col">Tag or count</th>
            <th scope="col">Raw HTML</th>
            <th scope="col">Rendered, after JavaScript</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row (row.label)}
            <tr class={row.tone ? `tint-${row.tone}` : ''}>
              <th scope="row">
                <span class="field">
                  {row.label}
                  {#if row.tone === 'fail'}
                    <Icon name="octagon-x" size={14} colour="var(--fail)" />
                    <span class="visually-hidden">changed by JavaScript</span>
                  {:else if row.tone === 'marker'}
                    <Icon name="info" size={14} colour="var(--ink-3)" />
                    <span class="visually-hidden">changed by JavaScript</span>
                  {/if}
                </span>
              </th>
              <td class="value">{row.before}</td>
              <td class="value">{row.after}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="legend">
      <span><span class="swatch tint-fail"></span>A tag crawlers need, added or changed by JavaScript</span>
      <span><span class="swatch tint-marker"></span>Other content changed by JavaScript</span>
    </div>
  {:else}
    <Banner tone="warn" icon="triangle-alert" title="The raw HTML could not be read">
      {snapshot.raw.error ??
        (snapshot.raw.status ? `The server answered ${snapshot.raw.status} with no HTML.` : 'The request failed.')}
    </Banner>
  {/if}
</Section>

<style>
  /* Before and after side by side, at the same width. */
  table {
    table-layout: fixed;
  }

  .label-col {
    width: 180px;
  }

  tbody th {
    padding: 11px 16px;
    border-top: 1px solid var(--line);
    font-weight: 500;
    text-align: left;
  }

  .field {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .value {
    overflow-wrap: anywhere;
  }

  .tint-fail {
    background: var(--fail-bg);
  }

  .tint-marker {
    background: var(--marker-soft);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .legend > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .swatch {
    width: 14px;
    height: 14px;
    border: 1px solid var(--line);
    border-radius: 3px;
  }
</style>
