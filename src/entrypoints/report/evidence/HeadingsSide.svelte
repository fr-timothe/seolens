<!-- ==============================================================
     Name:    report/evidence/HeadingsSide
     Goal:    Beside the heading tests: the page's outline as a tree, with
              skipped levels marked, and how many headings of each level.
     Exports: default
     Depends: ui/context, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Chip from '../../../components/Chip.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { plural } from '../../../lib/ui/format';

  const ctx = getReportState();
  const headings = $derived(ctx.report!.snapshot.headings);

  /** Each heading, with the level it skips to when it goes deeper by more than one. */
  const rows = $derived(
    headings.map((h, i) => {
      const previous = i > 0 ? headings[i - 1]!.level : null;
      const skipped = previous !== null && h.level > previous + 1 ? previous + 1 : null;
      return { ...h, skipped };
    }),
  );

  const perLevel = $derived(
    ([1, 2, 3, 4, 5, 6] as const)
      .map((level) => ({ level, n: headings.filter((h) => h.level === level).length }))
      .filter((l) => l.n > 0)
      .map((l) => `${l.n} H${l.level}`)
      .join(', '),
  );
</script>

<Section title="Outline" note={plural(headings.length, 'heading')}>
  {#if rows.length}
    <ol class="card rows outline">
      {#each rows as row, i (i)}
        <li class:skipped={row.skipped} style:padding-left="{14 + (row.level - 1) * 16}px">
          <Chip label="H{row.level}" tone={row.skipped ? 'warn' : 'neutral'} size={11} strong />
          <span class="text" class:empty={!row.text}>{row.text || '(empty)'}</span>
          {#if row.skipped}<span class="skip">Skips H{row.skipped}</span>{/if}
        </li>
      {/each}
    </ol>
    <Note>{perLevel}. Screen readers use this outline to move around the page.</Note>
  {:else}
    <Note>This page has no headings.</Note>
  {/if}
</Section>

<style>
  .outline {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-top: 9px;
    padding-right: 14px;
    padding-bottom: 9px;
  }

  li.skipped {
    background: var(--warn-bg);
  }

  .text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .text.empty {
    color: var(--ink-3);
  }

  .skip {
    flex: none;
    color: var(--warn);
    font-size: 12px;
    font-weight: 700;
    line-height: 16px;
  }
</style>
