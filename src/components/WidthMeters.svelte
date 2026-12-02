<!-- ==============================================================
     Name:    components/WidthMeters
     Goal:    How wide the title and the description are in a desktop
              result, against the room it gives them, with what gets cut.
     Exports: default (props: title, description)
     Depends: components/Meter, StatusIcon, ui/serp-view, ui/format
     ============================================================== -->
<script lang="ts">
  import { formatNumber, plural } from '../lib/ui/format';
  import { fitDescription, fitTitle, type SerpFit } from '../lib/ui/serp-view';
  import Meter from './Meter.svelte';
  import StatusIcon from './StatusIcon.svelte';

  interface Props {
    title: string;
    /** The meta description, or null when the page has none. */
    description: string | null;
  }

  let { title, description }: Props = $props();

  const rows = $derived(
    [
      { label: 'Title', fit: fitTitle(title) },
      ...(description !== null ? [{ label: 'Description', fit: fitDescription(description) }] : []),
    ] as { label: string; fit: SerpFit }[],
  );
</script>

<div class="card widths">
  {#each rows as row (row.label)}
    <div class="row">
      <p class="head">
        <StatusIcon status={row.fit.cut ? 'warn' : 'pass'} />
        <span class="label">{row.label}</span>
        <span class="figure tnum" class:cut={row.fit.cut}>
          {formatNumber(Math.round(row.fit.width))} of {formatNumber(row.fit.limit)} px
        </span>
      </p>
      <Meter value={row.fit.width} limit={row.fit.limit} />
      {#if row.fit.cut}
        <p class="caption">
          About {formatNumber(row.fit.overflowPx)} px, the last {plural(row.fit.overflowChars, 'character')}, will be cut.
        </p>
      {/if}
    </div>
  {/each}
  {#if description === null}
    <p class="head"><StatusIcon status="fail" /><span class="label">No meta description</span></p>
  {/if}
</div>

<style>
  .widths {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  .row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .head {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .label {
    flex: 1;
    font-weight: 500;
  }

  .figure {
    font-size: 13px;
    font-weight: 700;
  }

  .figure.cut,
  .caption {
    color: var(--warn);
  }

  .caption {
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
  }
</style>
