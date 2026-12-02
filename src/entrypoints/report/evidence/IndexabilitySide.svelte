<!-- ==============================================================
     Name:    report/evidence/IndexabilitySide
     Goal:    Beside the Indexability tests: the response a crawler gets,
              the tags of the head that decide indexing, and robots.txt.
     Exports: default
     Depends: ui/context, ui/facts, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import CodeBlock from '../../../components/CodeBlock.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { canonicalTarget, isNoindex } from '../../../lib/ui/facts';
  import { formatBytes } from '../../../lib/ui/format';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);
  const raw = $derived(snapshot.raw);
  const robots = $derived(snapshot.robotsTxt);

  const response = $derived.by(() => {
    const lines = [raw.status ? `HTTP ${raw.status}` : `No answer${raw.error ? `: ${raw.error}` : ''}`];
    if (raw.contentType) lines.push(`content-type: ${raw.contentType}`);
    if (raw.xRobotsTag) lines.push(`x-robots-tag: ${raw.xRobotsTag}`);
    if (raw.redirected) lines.push(`redirected to: ${raw.finalUrl}`);
    return lines;
  });

  const head = $derived.by(() => {
    const r = snapshot.rendered;
    const lines: string[] = [r.lang === null ? '<html>' : `<html lang="${r.lang}">`];
    const marks: Record<number, 'pass' | 'fail' | 'warn'> = {};
    for (const m of r.robotsMeta) {
      marks[lines.length] = isNoindex([m.content]) ? 'fail' : 'pass';
      lines.push(`<meta name="${m.name}" content="${m.content}">`);
    }
    const self = canonicalTarget(snapshot) === 'Points to itself';
    for (const href of r.canonicals) {
      marks[lines.length] = self ? 'pass' : 'warn';
      lines.push(`<link rel="canonical" href="${href}">`);
    }
    return { lines, marks };
  });

  const robotsNote = $derived(
    robots.ok
      ? `${robots.status}, ${formatBytes(robots.bytes)}${robots.truncated ? ', cut' : ''}`
      : robots.status
        ? `HTTP ${robots.status}`
        : 'Not read',
  );
</script>

<Section title="Response">
  <CodeBlock lines={response} label="The page's response" />
  {#if !raw.xRobotsTag}<Note>No X-Robots-Tag header.</Note>{/if}
</Section>

<Section title="In the head">
  <CodeBlock lines={head.lines} marks={head.marks} label="Tags of the head that decide indexing" />
  {#if snapshot.rendered.robotsMeta.length === 0}<Note>No robots meta tag: search engines may index the page.</Note>{/if}
</Section>

<Section title="robots.txt" note={robotsNote}>
  {#if robots.ok && robots.text !== null}
    <CodeBlock lines={robots.text.split(/\r?\n/)} numbers label="robots.txt" maxHeight={360} />
  {:else if robots.status >= 400 && robots.status < 500}
    <Note>No robots.txt: crawlers may read every page of the site.</Note>
  {:else}
    <Note>robots.txt could not be read{robots.error ? `: ${robots.error}` : '.'}</Note>
  {/if}
</Section>
