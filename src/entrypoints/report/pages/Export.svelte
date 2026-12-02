<!-- ==============================================================
     Name:    report/pages/Export
     Goal:    Save the audit as a file (Markdown, a CSV of the tests, a
              CSV of the links, or JSON) or copy it, with a preview of
              what the file holds. Files are made in the page; nothing is
              sent anywhere.
     Exports: default
     Depends: export, ui/context, ui/files, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Button from '../../../components/Button.svelte';
  import CodeBlock from '../../../components/CodeBlock.svelte';
  import PageHead from '../../../components/PageHead.svelte';
  import Section from '../../../components/Section.svelte';
  import { linksCsv, reportJson, reportMarkdown, testsCsv, type ExportFile } from '../../../lib/export';
  import type { PageSnapshot } from '../../../lib/model/snapshot';
  import type { TestResult } from '../../../lib/model/types';
  import { getReportState } from '../../../lib/ui/context';
  import { copyText, downloadFile } from '../../../lib/ui/files';
  import { plural } from '../../../lib/ui/format';

  interface Format {
    id: 'markdown' | 'tests-csv' | 'links-csv' | 'json';
    label: string;
    hint: string;
    copy: string;
    make: (snapshot: PageSnapshot, results: readonly TestResult[]) => ExportFile;
  }

  const FORMATS: readonly Format[] = [
    { id: 'markdown', label: 'Markdown', hint: 'For notes, tickets and pull requests', copy: 'Copy Markdown', make: reportMarkdown },
    { id: 'tests-csv', label: 'CSV of the tests', hint: 'One row per test, for spreadsheets', copy: 'Copy CSV', make: testsCsv },
    {
      id: 'links-csv',
      label: 'CSV of the links',
      hint: 'One row per link, with where it leads',
      copy: 'Copy CSV',
      make: (snapshot) => linksCsv(snapshot),
    },
    { id: 'json', label: 'JSON', hint: 'Everything, for scripts', copy: 'Copy JSON', make: reportJson },
  ];

  const PREVIEW_LINES = 60;

  const ctx = getReportState();
  let chosen = $state<Format['id']>('markdown');
  let copied = $state(false);

  const format = $derived(FORMATS.find((f) => f.id === chosen) ?? FORMATS[0]!);
  const file = $derived(format.make(ctx.report!.snapshot, ctx.results));
  const extension = $derived(file.name.slice(file.name.lastIndexOf('.')));
  const preview = $derived.by(() => {
    const lines = file.content.split('\n');
    if (lines.length <= PREVIEW_LINES) return lines;
    return [...lines.slice(0, PREVIEW_LINES), `… ${plural(lines.length - PREVIEW_LINES, 'more line')}`];
  });

  function copy(): void {
    void copyText(file.content).then((ok) => {
      if (!ok) return;
      copied = true;
      setTimeout(() => (copied = false), 2000);
    });
  }
</script>

<PageHead
  title="Export"
  lede="Save the audit for a ticket, a spreadsheet or a script. Exports stay on your device."
/>

<div class="layout">
  <Section title="Format">
    <fieldset class="card rows formats">
      <legend class="visually-hidden">Format</legend>
      {#each FORMATS as f (f.id)}
        <label class="format" class:on={f.id === chosen}>
          <input type="radio" name="format" value={f.id} bind:group={chosen} onchange={() => (copied = false)} />
          <span class="radio" aria-hidden="true"></span>
          <span class="words">
            <span class="label">{f.label}</span>
            <span class="hint">{f.hint}</span>
          </span>
        </label>
      {/each}
    </fieldset>
  </Section>

  <Section title="Preview">
    {#snippet action()}
      <div class="actions">
        <Button label="Download {extension}" icon="download" small onclick={() => downloadFile(file)} />
        <Button label={copied ? 'Copied' : format.copy} kind="primary" icon={copied ? 'check' : 'copy'} small onclick={copy} />
        {#if copied}<span class="visually-hidden" role="status">Copied</span>{/if}
      </div>
    {/snippet}
    <CodeBlock lines={preview} label="Preview of {file.name}" maxHeight={640} />
  </Section>
</div>

<style>
  .layout {
    display: grid;
    grid-template-columns: 420px minmax(0, 1fr);
    gap: 24px;
    align-items: start;
  }

  @media (max-width: 1199px) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .formats {
    margin: 0;
    padding: 0;
    border: 0;
  }

  .format {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    cursor: pointer;
  }

  .format.on {
    background: var(--marker-soft);
  }

  .format:has(input:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: -2px;
  }

  .format input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .radio {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 1px;
    border: 1.5px solid var(--ink-2);
    border-radius: 50%;
  }

  .format.on .radio {
    border-color: var(--ink);
    box-shadow: inset 0 0 0 4px var(--marker-soft);
    background: var(--ink);
  }

  .words {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .label {
    font-weight: 500;
  }

  .format.on .label {
    font-weight: 700;
  }

  .hint {
    color: var(--ink-2);
    font-size: 13px;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
</style>
