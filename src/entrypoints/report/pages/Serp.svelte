<!-- ==============================================================
     Name:    report/pages/Serp
     Goal:    The SERP preview tool: the page as a desktop search result,
              with its title and description editable to try other
              versions, their widths updated as you type. No score.
     Exports: default
     Depends: ui/context, ui/files, ui/format, ui/serp-view, components/*
     ============================================================== -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Button from '../../../components/Button.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Note from '../../../components/Note.svelte';
  import PageHead from '../../../components/PageHead.svelte';
  import Section from '../../../components/Section.svelte';
  import SerpSnippet from '../../../components/SerpSnippet.svelte';
  import WidthMeters from '../../../components/WidthMeters.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { copyText } from '../../../lib/ui/files';
  import { formatNumber } from '../../../lib/ui/format';
  import { fitDescription, fitTitle, type SerpFit } from '../../../lib/ui/serp-view';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);
  const pageTitle = $derived(snapshot.rendered.titles[0] ?? '');
  const pageDescription = $derived(snapshot.rendered.metaDescriptions[0] ?? '');

  let title = $state(untrack(() => pageTitle));
  let description = $state(untrack(() => pageDescription));
  let copied = $state(false);

  const changed = $derived(title !== pageTitle || description !== pageDescription);

  function meta(text: string, fit: SerpFit): string {
    const size = `${formatNumber([...text].length)} chars, ${formatNumber(Math.round(fit.width))} px`;
    return fit.cut ? `${size}, cut` : size;
  }

  function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function copyBoth(): void {
    const tags = `<title>${escapeHtml(title)}</title>\n<meta name="description" content="${escapeHtml(description)}">`;
    void copyText(tags).then((ok) => {
      if (!ok) return;
      copied = true;
      setTimeout(() => (copied = false), 2000);
    });
  }

  function reset(): void {
    title = pageTitle;
    description = pageDescription;
  }
</script>

<PageHead
  title="SERP preview"
  lede="How the result may look, drawn at real size. Try other titles and descriptions before you change the page."
/>

{#snippet field(label: string, value: string, fit: SerpFit, multiline: boolean, set: (v: string) => void)}
  <label class="field">
    <span class="field-head">
      <span class="field-label">{label}</span>
      <span class="field-meta tnum" class:cut={fit.cut}>{meta(value, fit)}</span>
    </span>
    {#if multiline}
      <textarea rows="3" {value} oninput={(e) => set(e.currentTarget.value)}></textarea>
    {:else}
      <input type="text" {value} oninput={(e) => set(e.currentTarget.value)} />
    {/if}
  </label>
{/snippet}

<div class="columns" style:--side="420px">
  <div class="stack">
    <Section title="Desktop" note="600 px wide, like a results page">
      {#snippet action()}<Icon name="monitor" size={18} colour="var(--ink-3)" />{/snippet}
      <SerpSnippet url={snapshot.url} {title} {description} />
    </Section>
  </div>
  <div class="stack">
    <Section title="Widths">
      <WidthMeters {title} description={description || null} />
    </Section>
    <Section title="Try another version">
      <div class="card try">
        {@render field('Title', title, fitTitle(title), false, (v) => (title = v))}
        {@render field('Description', description, fitDescription(description), true, (v) => (description = v))}
        <div class="actions">
          <Button label={copied ? 'Copied' : 'Copy both'} icon={copied ? 'check' : 'copy'} small onclick={copyBoth} />
          <Button label="Reset" kind="ghost" small disabled={!changed} onclick={reset} />
          {#if copied}<span class="visually-hidden" role="status">Copied</span>{/if}
        </div>
      </div>
    </Section>
    <Note>A preview only. Search engines may rewrite titles and descriptions.</Note>
  </div>
</div>

<style>
  .try {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .field-label {
    flex: 1;
    font-size: 13px;
    font-weight: 500;
  }

  .field-meta {
    color: var(--pass);
    font-size: 12px;
    font-weight: 700;
  }

  .field-meta.cut {
    color: var(--warn);
  }

  input,
  textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    line-height: 20px;
    resize: vertical;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
</style>
