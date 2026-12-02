<!-- ==============================================================
     Name:    report/evidence/ReadabilitySide
     Goal:    Beside the readability tests: the reading ease and figures of
              the user's selection when they checked one, then of the page.
     Exports: default
     Depends: checks/helpers, ui/context, report/evidence/ReadingStats,
              components/Section
     ============================================================== -->
<script lang="ts">
  import Section from '../../../components/Section.svelte';
  import { readabilityStats } from '../../../lib/checks/helpers';
  import { getReportState } from '../../../lib/ui/context';
  import ReadingStats from './ReadingStats.svelte';

  const ctx = getReportState();
  const report = $derived(ctx.report!);
  const lang = $derived(report.snapshot.text.lang);
  const page = $derived(readabilityStats(report.snapshot.text.text, lang));
  const selection = $derived(report.selection ? readabilityStats(report.selection, lang) : null);
</script>

{#if selection}
  <Section title="Your selection" note="The text you selected on the page">
    <ReadingStats stats={selection} {lang} />
  </Section>
{/if}

<Section title={selection ? 'The whole page' : 'Reading ease'}>
  <ReadingStats stats={page} {lang} />
</Section>
