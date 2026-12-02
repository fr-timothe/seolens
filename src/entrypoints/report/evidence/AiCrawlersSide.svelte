<!-- ==============================================================
     Name:    report/evidence/AiCrawlersSide
     Goal:    Beside the AI crawler tests: robots.txt with the lines that
              decide for AI crawlers marked, then llms.txt and
              llms-full.txt.
     Exports: default
     Depends: checks/helpers, model/snapshot, ui/context, ui/format,
              components/*
     ============================================================== -->
<script lang="ts">
  import CodeBlock from '../../../components/CodeBlock.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import { aiCrawlerTable } from '../../../lib/checks/helpers';
  import type { FetchedText } from '../../../lib/model/snapshot';
  import { getReportState } from '../../../lib/ui/context';
  import { formatBytes } from '../../../lib/ui/format';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);

  /** Lines (from 0) named by a crawler's deciding rule: "Line 5: Disallow: /". */
  const marks = $derived.by(() => {
    const out: Record<number, 'marker'> = {};
    for (const row of aiCrawlerTable(snapshot)) {
      const line = /line (\d+)/i.exec(row.rule)?.[1];
      if (line) out[Number(line) - 1] = 'marker';
    }
    return out;
  });

  function noteOf(file: FetchedText): string {
    if (file.ok) return `${file.status}, ${formatBytes(file.bytes)}${file.truncated ? ', cut' : ''}`;
    return file.status ? `HTTP ${file.status}` : 'Not read';
  }

  const lines = (file: FetchedText): string[] => (file.text ?? '').split(/\r?\n/);
</script>

<Section title="robots.txt" note={noteOf(snapshot.robotsTxt)}>
  {#if snapshot.robotsTxt.ok}
    <CodeBlock lines={lines(snapshot.robotsTxt)} {marks} numbers label="robots.txt" maxHeight={360} />
    <Note>Marked: the lines that decide for an AI crawler.</Note>
  {:else}
    <Note>No robots.txt, so every crawler may read the site.</Note>
  {/if}
</Section>

<Section title="llms.txt" note={noteOf(snapshot.llmsTxt)}>
  {#if snapshot.llmsTxt.ok}
    <CodeBlock lines={lines(snapshot.llmsTxt)} numbers label="llms.txt" maxHeight={280} />
  {/if}
  <Note>
    {snapshot.llmsFullTxt.ok
      ? `llms-full.txt found: ${formatBytes(snapshot.llmsFullTxt.bytes)}.`
      : 'No llms-full.txt.'}
    llms.txt is a community proposal (llmstxt.org), not a web standard.
  </Note>
</Section>
