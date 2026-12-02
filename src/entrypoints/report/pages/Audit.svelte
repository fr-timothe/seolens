<!-- ==============================================================
     Name:    report/pages/Audit
     Goal:    Every problem of the page in one list, failed first, with
              how to fix it. Toggles show or hide each result, a search
              box filters the tests, and a card says what is hidden.
     Exports: default
     Depends: checks/summary, model/types, ui/context, ui/format,
              ui/router, ui/status, components/*
     ============================================================== -->
<script lang="ts">
  import Button from '../../../components/Button.svelte';
  import Icon from '../../../components/Icon.svelte';
  import PageHead from '../../../components/PageHead.svelte';
  import Section from '../../../components/Section.svelte';
  import StatusIcon from '../../../components/StatusIcon.svelte';
  import TestRow from '../../../components/TestRow.svelte';
  import { counts } from '../../../lib/checks/summary';
  import { SECTION_NAMES, SECTIONS, type Status, type TestResult } from '../../../lib/model/types';
  import { getReportState } from '../../../lib/ui/context';
  import { formatNumber, plural } from '../../../lib/ui/format';
  import { navigate } from '../../../lib/ui/router.svelte';
  import { GROUPS } from '../../../lib/ui/status';

  const ctx = getReportState();
  const n = $derived(counts(ctx.results));

  /** Which results are shown. Passed and information tests start hidden. */
  const shown = $state<Record<Status, boolean>>({ fail: true, warn: true, lock: true, info: false, pass: false });
  let query = $state('');

  /** Toggle labels; the information toggle is shorter than its group heading. */
  const FILTERS: readonly { status: Status; label: string }[] = GROUPS.map((g) =>
    g.status === 'info' ? { ...g, label: 'Information' } : g,
  );

  function matches(test: TestResult, words: string[]): boolean {
    const text = [test.title, test.measure, test.says, test.found, test.fix, SECTION_NAMES[test.section]]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return words.every((w) => text.includes(w));
  }

  const groups = $derived.by(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const order = (t: TestResult): number => SECTIONS.indexOf(t.section);
    return GROUPS.filter((g) => shown[g.status])
      .map((g) => ({
        ...g,
        tests: ctx.results
          .filter((t) => t.status === g.status && matches(t, words))
          .sort((a, b) => order(a) - order(b)),
      }))
      .filter((g) => g.tests.length);
  });

  const firstFail = $derived(groups.find((g) => g.status === 'fail')?.tests[0]?.id);

  const hidden = $derived.by(() => {
    const parts: string[] = [];
    if (!shown.pass && n.pass) parts.push(`${plural(n.pass, 'passed test')}`);
    if (!shown.info && n.info) parts.push(`${formatNumber(n.info)} for information`);
    return parts.length ? `${parts.join(' and ')} ${n.pass + n.info === 1 ? 'is' : 'are'} hidden.` : '';
  });

  function showAll(): void {
    shown.pass = true;
    shown.info = true;
  }
</script>

<PageHead
  title="Audit"
  lede="Every problem SEOLens found on this page, failed first, with how to fix it. Tests marked Page quality don't affect ranking: they show how easy the page is to read."
>
  {#snippet action()}
    <Button label="Export the audit" icon="download" small onclick={() => navigate({ page: 'export' })} />
  {/snippet}
</PageHead>

<div class="filters">
  <fieldset class="toggles">
    <legend class="visually-hidden">Show tests that</legend>
    {#each FILTERS as filter (filter.status)}
      <label class="toggle" class:on={shown[filter.status]}>
        <input type="checkbox" bind:checked={shown[filter.status]} />
        <span class="box" aria-hidden="true">{#if shown[filter.status]}<Icon name="check" size={14} />{/if}</span>
        <StatusIcon status={filter.status} size={14} label={false} />
        <span class="toggle-label">{filter.label}</span>
        <span class="toggle-count tnum">{formatNumber(n[filter.status])}</span>
      </label>
    {/each}
  </fieldset>
  <label class="search">
    <Icon name="search" size={16} colour="var(--ink-3)" />
    <span class="visually-hidden">Filter tests</span>
    <input type="search" placeholder="Filter tests" bind:value={query} />
  </label>
</div>

{#each groups as group (group.status)}
  <Section title={group.label} note={plural(group.tests.length, 'test')} status={group.status} gap={10}>
    <div class="card rows">
      {#each group.tests as test (test.id)}
        <TestRow {test} variant="audit" showSection open={test.id === firstFail ? true : undefined} />
      {/each}
    </div>
  </Section>
{:else}
  <p class="card padded nothing" role="status">
    {query ? `No test matches "${query}".` : 'No test to show. Turn on a filter above.'}
  </p>
{/each}

{#if hidden}
  <div class="card hidden-card">
    <StatusIcon status="pass" size={18} label={false} />
    <p>{hidden}</p>
    <Button label="Show them" small onclick={showAll} />
  </div>
{/if}

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .toggles {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .toggle {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px 6px 10px;
    border: 1px solid var(--line);
    border-radius: 8px;
    color: var(--ink-2);
    font-size: 13px;
    line-height: 18px;
    cursor: pointer;
  }

  .toggle.on {
    background: var(--surface);
    color: var(--ink);
  }

  .toggle:hover {
    border-color: var(--ink-3);
  }

  .toggle:has(input:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }

  .toggle input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .box {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border: 1.5px solid var(--ink-3);
    border-radius: 4px;
  }

  .on .box {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--surface);
  }

  .toggle-label {
    font-weight: 500;
  }

  .toggle-count {
    font-weight: 700;
  }

  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 240px;
    padding: 8px 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
  }

  .search:has(input:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }

  .search input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    outline: none;
  }

  .search input::placeholder {
    color: var(--ink-3);
  }

  .nothing {
    color: var(--ink-2);
  }

  .hidden-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px;
  }

  .hidden-card p {
    flex: 1;
    color: var(--ink-2);
  }
</style>
