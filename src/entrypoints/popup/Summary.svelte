<!-- ==============================================================
     Name:    popup/Summary
     Goal:    The quick view of an analysed page: the counts, the three
              problems to fix first, and the actions (full report,
              highlight links, export).
     Exports: default (props: results, onopen, onhighlight)
     Depends: checks/summary, model/types, ui/format, ui/route,
              components/*
     ============================================================== -->
<script lang="ts">
  import Button from '../../components/Button.svelte';
  import StatusIcon from '../../components/StatusIcon.svelte';
  import { counts, fixFirst, problems } from '../../lib/checks/summary';
  import { SECTION_NAMES, type Status, type TestResult } from '../../lib/model/types';
  import { formatNumber, plural } from '../../lib/ui/format';
  import { routeHref } from '../../lib/ui/route';

  interface Props {
    results: readonly TestResult[];
    /** Opens the full report, on `page` (a route such as "export") when given. */
    onopen: (page?: string) => void;
    onhighlight: () => void;
  }

  let { results, onopen, onhighlight }: Props = $props();

  const COUNTS: readonly { status: Status; label: string }[] = [
    { status: 'fail', label: 'Failed' },
    { status: 'warn', label: 'To improve' },
    { status: 'pass', label: 'Passed' },
    { status: 'lock', label: 'Not checked' },
  ];

  const n = $derived(counts(results));
  const shown = $derived(COUNTS.filter((c) => c.status !== 'lock' || n.lock > 0));
  const first = $derived(fixFirst(results, 3));
  const total = $derived(problems(results).length);

  function testPage(result: TestResult): string {
    return routeHref({ page: 'section', section: result.section, test: result.id }).slice(2);
  }
</script>

<div class="counts" class:four={shown.length === 4}>
  {#each shown as c (c.status)}
    <div class="card count">
      <span class="value"><StatusIcon status={c.status} size={16} label={false} /><span class="tnum">{formatNumber(n[c.status])}</span></span>
      <span class="label">{c.label}</span>
    </div>
  {/each}
</div>

<section class="fix" aria-labelledby="fix-first">
  <div class="fix-head">
    <h2 id="fix-first">Fix first</h2>
    {#if total > 0}<span class="total">{plural(total, 'problem')} in all</span>{/if}
  </div>
  {#if first.length}
    <ul class="card rows">
      {#each first as result (result.id)}
        <li>
          <button type="button" class="problem" onclick={() => onopen(testPage(result))}>
            <StatusIcon status={result.status} size={16} />
            <span class="words">
              <span class="title">{result.title}</span>
              <span class="section">{SECTION_NAMES[result.section]}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="card none"><StatusIcon status="pass" size={16} label={false} />Nothing to fix on this page.</p>
  {/if}
</section>

<div class="actions">
  <Button label="Open full report" kind="primary" icon="external-link" full onclick={() => onopen()} />
  <div class="pair">
    <Button label="Highlight links" icon="highlighter" small full onclick={onhighlight} />
    <Button label="Export" icon="download" small full onclick={() => onopen('export')} />
  </div>
</div>

<style>
  .counts {
    display: flex;
    gap: 8px;
    padding: 14px 16px 0;
  }

  .count {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 10px 12px;
  }

  /* Four labels do not fit in equal thirds: let "Not checked" take the room it needs. */
  .four .count {
    flex: 1 1 auto;
    padding: 10px;
  }

  .value {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 22px;
    font-weight: 700;
    line-height: 28px;
  }

  .label {
    color: var(--ink-2);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    white-space: nowrap;
  }

  .fix {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 16px 16px 0;
  }

  .fix-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }

  h2 {
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 700;
    line-height: 18px;
  }

  .total {
    color: var(--ink-3);
    font-size: 12px;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .problem {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    width: 100%;
    padding: 11px 12px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .problem:hover {
    background: var(--sunken);
  }

  .problem:focus-visible {
    outline-offset: -2px;
  }

  .problem :global(svg) {
    flex: none;
    margin-top: 2px;
  }

  .words {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .title {
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
  }

  .section {
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .none {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 12px;
    font-size: 14px;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 16px 16px 0;
  }

  .pair {
    display: flex;
    gap: 8px;
  }
</style>
