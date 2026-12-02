<!-- ==============================================================
     Name:    report/evidence/ContrastSide
     Goal:    Beside the contrast tests: each colour pair of the page's
              text with a sample, its ratio against the WCAG 2.2 AA
              minimum, and how many elements use it. Failing pairs first.
     Exports: default
     Depends: checks/helpers, ui/context, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import StatusIcon from '../../../components/StatusIcon.svelte';
  import { contrastRatio, contrastThreshold, formatRatio } from '../../../lib/checks/helpers';
  import type { ContrastPair } from '../../../lib/model/snapshot';
  import { getReportState } from '../../../lib/ui/context';
  import { formatNumber, plural } from '../../../lib/ui/format';

  interface Row extends ContrastPair {
    ratio: number;
    needs: number;
    pass: boolean;
  }

  const ctx = getReportState();
  const contrast = $derived(ctx.report!.snapshot.contrast);

  const rows: Row[] = $derived(
    contrast.pairs
      .map((p) => {
        const ratio = contrastRatio(p.fg, p.bg);
        const needs = contrastThreshold(p.large);
        return { ...p, ratio, needs, pass: ratio >= needs };
      })
      .sort((a, b) => b.count - a.count),
  );
  const failing = $derived(rows.filter((r) => !r.pass));
  const passing = $derived(rows.filter((r) => r.pass));
</script>

{#snippet pairs(list: Row[])}
  <ul class="card rows pairs">
    {#each list as row (`${row.fg}${row.bg}${row.large}`)}
      <li>
        <span class="sample" style:color={row.fg} style:background={row.bg} class:large={row.large} aria-hidden="true">Aa</span>
        <span class="words">
          <span class="ratio">{formatRatio(row.ratio)}, needs {row.needs}:1</span>
          <span class="colours mono">{row.fg} on {row.bg}</span>
        </span>
        <span class="count">{plural(row.count, 'element')}{row.large ? ', large' : ''}</span>
        <StatusIcon status={row.pass ? 'pass' : 'fail'} size={18} />
      </li>
    {/each}
  </ul>
{/snippet}

{#if failing.length}
  <Section title="Failing colour pairs" note="WCAG 2.2 AA">
    {@render pairs(failing)}
  </Section>
{/if}

{#if passing.length}
  <Section title="Passing colour pairs" note={failing.length ? undefined : 'WCAG 2.2 AA'}>
    {@render pairs(passing)}
  </Section>
{/if}

<Note>
  4.5:1 for body text, 3:1 for large text (24 px, or 19 px bold). {plural(contrast.checked, 'text element')} measured{contrast.skipped
    ? `, ${formatNumber(contrast.skipped)} over an image or a gradient skipped`
    : ''}.
</Note>

<style>
  .pairs {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
  }

  .sample {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 40px;
    border: 1px solid var(--line);
    border-radius: 6px;
    font-size: 15px;
    font-weight: 700;
  }

  .sample.large {
    font-size: 18px;
  }

  .words {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .ratio {
    font-size: 14px;
    font-weight: 700;
  }

  .colours {
    color: var(--ink-2);
    font-size: 12px;
  }

  .count {
    flex: none;
    color: var(--ink-3);
    font-size: 13px;
  }
</style>
