<!-- ==============================================================
     Name:    report/pages/Overview
     Goal:    The report's first page: the four counts, what to fix
              first, the page's main facts and every section's results.
     Exports: default
     Depends: checks/summary, model/types, ui/context, ui/facts,
              ui/format, ui/route, components/*
     ============================================================== -->
<script lang="ts">
  import Button from '../../../components/Button.svelte';
  import Chip from '../../../components/Chip.svelte';
  import Icon from '../../../components/Icon.svelte';
  import LineRow from '../../../components/LineRow.svelte';
  import Note from '../../../components/Note.svelte';
  import PageHead from '../../../components/PageHead.svelte';
  import Section from '../../../components/Section.svelte';
  import SectionTag from '../../../components/SectionTag.svelte';
  import StatTile from '../../../components/StatTile.svelte';
  import StatusIcon from '../../../components/StatusIcon.svelte';
  import { counts, fixFirst, problemCount, sectionStatus } from '../../../lib/checks/summary';
  import { CATEGORIES, SECTION_NAMES, type SectionId, type Status } from '../../../lib/model/types';
  import { getReportState } from '../../../lib/ui/context';
  import { pageFacts } from '../../../lib/ui/facts';
  import { formatNumber, plural } from '../../../lib/ui/format';
  import { routeHref } from '../../../lib/ui/route';
  import { STATUS_ICON, STATUS_LABEL } from '../../../lib/ui/status';

  const ctx = getReportState();
  const results = $derived(ctx.results);
  const n = $derived(counts(results));
  const total = $derived(problemCount(results));
  const first = $derived(fixFirst(results, 6));
  const facts = $derived(ctx.report ? pageFacts(ctx.report.snapshot) : []);
  const sectionCount = $derived(new Set(results.map((r) => r.section)).size);

  const lede = $derived(
    `${plural(results.length, 'test')} in ${plural(sectionCount, 'section')}. ` +
      `${formatNumber(n.fail)} failed and ${formatNumber(n.warn)} can be improved. ` +
      'Fix first starts with what search engines see, then what readers see.',
  );

  /** The table's count columns. Information tests are only counted in the "Passed" tile's caption. */
  const COLUMNS: readonly ('fail' | 'warn' | 'lock' | 'pass')[] = ['fail', 'warn', 'lock', 'pass'];

  function countOf(section: SectionId, status: Status): number {
    return results.filter((r) => r.section === section && r.status === status).length;
  }
</script>

<PageHead title="Overview" {lede} />

<div class="tiles">
  <StatTile status="fail" label="Failed" value={n.fail} caption="Breaks a rule crawlers or readers rely on" />
  <StatTile status="warn" label="To improve" value={n.warn} caption="Works, but could be better" />
  <StatTile status="lock" label="Not checked" value={n.lock} caption="Needs access to another site" />
  <StatTile status="pass" label="Passed" value={n.pass} caption="And {formatNumber(n.info)} for information" />
</div>

<div class="columns">
  <Section title="Fix first">
    {#snippet action()}
      {#if total > 0}
        <Button
          label="See all {plural(total, 'problem')}"
          kind="ghost"
          icon="list-checks"
          small
          href={routeHref({ page: 'audit' })}
        />
      {/if}
    {/snippet}
    {#if first.length}
      <ul class="card rows problems">
        {#each first as test (test.id)}
          <li>
            <a class="problem" href={routeHref({ page: 'section', section: test.section, test: test.id })}>
              <StatusIcon status={test.status} size={18} />
              <span class="problem-title">{test.title}</span>
              <SectionTag section={test.section} />
              <Icon name="chevron-right" size={16} colour="var(--ink-3)" />
            </a>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="card padded empty">
        <StatusIcon status="pass" size={18} label={false} />Nothing to fix: no test failed and none can be improved.
      </p>
    {/if}
  </Section>

  <Section title="This page">
    <div class="card rows">
      {#each facts as fact (fact.label)}
        <LineRow label={fact.label} value={fact.value} />
      {/each}
    </div>
  </Section>
</div>

<Section title="Sections" note="Tests by result">
  <div class="card">
    <table class="table">
      <thead>
        <tr>
          <th scope="col">Section</th>
          {#each COLUMNS as status (status)}<th scope="col" class="right count-col">{STATUS_LABEL[status]}</th>{/each}
        </tr>
      </thead>
      {#each CATEGORIES as category (category.id)}
        <tbody>
          <tr class="category"><th scope="rowgroup" colspan={COLUMNS.length + 1}>{category.name}</th></tr>
          {#each category.sections as section (section)}
            {@const worst = sectionStatus(results, section)}
            <tr>
              <th scope="row" class="section-name">
                <a href={routeHref({ page: 'section', section })}>
                  {#if worst}<StatusIcon status={worst} size={16} />{/if}
                  {SECTION_NAMES[section]}
                </a>
              </th>
              {#each COLUMNS as status (status)}
                {@const value = countOf(section, status)}
                <td class="right">
                  {#if value === 0}
                    <span class="zero">0</span>
                  {:else if status === 'pass'}
                    <span class="passed">{formatNumber(value)}</span>
                  {:else}
                    <Chip label={formatNumber(value)} tone={status} icon={STATUS_ICON[status]} strong />
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
  </div>
  <Note>Page quality tests show how easy the page is to read. Google doesn't use them to rank pages.</Note>
</Section>

<style>
  .tiles {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }

  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 400px;
    gap: 24px;
    align-items: start;
  }

  @media (max-width: 1199px) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .problems {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .problem {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 13px 16px;
    color: var(--ink);
    font-size: 15px;
    font-weight: 500;
    line-height: 21px;
    text-decoration: none;
  }

  .problem:hover {
    background: var(--canvas);
  }

  .problem:focus-visible {
    outline-offset: -3px;
  }

  .problem-title {
    flex: 1;
    min-width: 0;
  }

  .empty {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--ink-2);
  }

  .category th {
    padding: 10px 16px;
    border-top: 1px solid var(--line);
    background: var(--canvas);
    color: var(--ink-3);
    font-size: 12px;
    font-weight: 700;
    line-height: 16px;
    text-align: left;
  }

  .count-col {
    width: 112px;
  }

  @media (max-width: 1199px) {
    .count-col {
      width: 88px;
    }
  }

  .section-name {
    padding: 11px 16px;
    border-top: 1px solid var(--line);
    font-weight: 500;
    text-align: left;
  }

  .section-name a {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
    text-decoration: none;
  }

  .section-name a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .zero {
    color: var(--ink-3);
  }

  .passed {
    color: var(--ink-2);
    font-weight: 500;
  }
</style>
