<!-- ==============================================================
     Name:    report/evidence/StructuredDataSide
     Goal:    Beside the structured data tests: each JSON-LD block of the
              page with its types, whether the server sends it or
              JavaScript adds it, the fields Google's rich result rule
              asks for, and the block itself, pretty-printed.
     Exports: default
     Depends: checks/jsonld, checks/schema-rules, model/snapshot,
              ui/context, ui/schema-view, components/*
     ============================================================== -->
<script lang="ts">
  import Chip from '../../../components/Chip.svelte';
  import CodeBlock from '../../../components/CodeBlock.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import StatusIcon from '../../../components/StatusIcon.svelte';
  import { isTooLarge, itemTypes, jsonLdItems } from '../../../lib/checks/jsonld';
  import { ruleFor } from '../../../lib/checks/schema-rules';
  import type { JsonLdBlock } from '../../../lib/model/snapshot';
  import { getReportState } from '../../../lib/ui/context';
  import { schemaFields, type SchemaField } from '../../../lib/ui/schema-view';

  interface ItemView {
    types: string[];
    /** Null when no rich result rule covers its types. */
    fields: SchemaField[] | null;
  }

  interface BlockView {
    block: JsonLdBlock;
    title: string;
    items: ItemView[];
    lines: string[];
  }

  const ctx = getReportState();
  const views: BlockView[] = $derived(ctx.report!.snapshot.jsonLd.map(viewOf));

  function viewOf(block: JsonLdBlock): BlockView {
    if (block.error) {
      const title = isTooLarge(block) ? 'Too large to check' : 'Invalid JSON';
      return { block, title, items: [], lines: block.source.split('\n') };
    }
    const items = jsonLdItems(block.data).map((item) => {
      const types = itemTypes(item);
      const rule = ruleFor(types);
      return { types, fields: rule ? schemaFields(item, rule) : null };
    });
    const title = items.flatMap((i) => i.types).join(', ') || 'No @type';
    return { block, title, items, lines: JSON.stringify(block.data, null, 2).split('\n') };
  }
</script>

<Section title="Blocks on this page" note="JSON-LD">
  {#each views as view, i (i)}
    <div class="card block">
      <div class="head">
        <Icon name="braces" size={16} colour="var(--ink-2)" />
        <h3>{view.title}</h3>
        <Chip label={view.block.inRaw ? 'In the raw HTML' : 'Added by JavaScript'} size={11} />
      </div>
      {#if view.block.error}
        <p class="error">{view.block.error}</p>
      {/if}
      {#each view.items as item, k (k)}
        {#if view.items.length > 1}<p class="item-type">{item.types.join(', ') || 'No @type'}</p>{/if}
        {#if item.fields}
          <ul class="fields">
            {#each item.fields as field, f (f)}
              <li class="field-{field.status}">
                <StatusIcon status={field.status} />
                <span class="key mono">{field.key}</span>
                <span class="value">{field.value}</span>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="no-rule">No rich result for this type.</p>
        {/if}
      {/each}
      <details open={!!view.block.error}>
        <summary>{view.block.error ? 'The source' : 'The JSON-LD'}</summary>
        <div class="code">
          <CodeBlock lines={view.lines} label="JSON-LD block {i + 1}" maxHeight={320} />
        </div>
      </details>
    </div>
  {:else}
    <Note>This page has no JSON-LD.</Note>
  {/each}
  <Note>Checked against Google's rich result rules. Google's Rich Results Test has the final word.</Note>
</Section>

<style>
  .head {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 16px;
    background: var(--sunken);
  }

  h3 {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    font-weight: 700;
    line-height: 21px;
    overflow-wrap: anywhere;
  }

  .error {
    padding: 10px 16px 0;
    color: var(--fail);
    font-size: 13px;
  }

  .item-type {
    padding: 10px 16px 4px;
    border-top: 1px solid var(--line);
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 700;
  }

  .fields {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .fields li {
    display: grid;
    grid-template-columns: auto 160px minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
  }

  .fields li.field-warn {
    background: var(--warn-bg);
  }

  .fields li.field-fail {
    background: var(--fail-bg);
  }

  .key {
    overflow-wrap: anywhere;
    font-size: 13px;
  }

  .value {
    overflow-wrap: anywhere;
  }

  .field-warn .value,
  .field-fail .value {
    font-weight: 500;
  }

  .field-warn .value {
    color: var(--warn);
  }

  .field-fail .value {
    color: var(--fail);
  }

  .no-rule {
    padding: 10px 16px;
    border-top: 1px solid var(--line);
    color: var(--ink-3);
    font-size: 13px;
  }

  details {
    border-top: 1px solid var(--line);
  }

  summary {
    padding: 10px 16px;
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }

  .code {
    padding: 0 12px 12px;
  }
</style>
