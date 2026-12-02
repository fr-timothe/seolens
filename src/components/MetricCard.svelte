<!-- ==============================================================
     Name:    components/MetricCard
     Goal:    One Core Web Vital: its name, the value and unit, its rating
              as a chip, a scale with the value on it, a detail line and,
              while it updates, a live line.
     Exports: default (props: abbr, name, value, unit, status, rating,
              zones, pos, labels, detail, live)
     Depends: components/Chip, ScaleBar, ui/status
     ============================================================== -->
<script lang="ts">
  import type { Status } from '../lib/model/types';
  import { STATUS_ICON } from '../lib/ui/status';
  import Chip from './Chip.svelte';
  import ScaleBar from './ScaleBar.svelte';

  interface Props {
    abbr: string;
    name: string;
    /** The figure, formatted, or "–" when not measured. */
    value: string;
    unit?: string;
    status: Status;
    rating: string;
    zones?: readonly number[];
    pos?: number;
    labels?: readonly [string, string];
    detail?: string;
    /** A line marked with a live dot, while the value updates. */
    live?: string;
  }

  let { abbr, name, value, unit, status, rating, zones, pos = 0, labels, detail, live }: Props = $props();
</script>

<article class="card metric" aria-label={name}>
  <div class="top">
    <div class="names">
      <h3 class="abbr">{abbr}</h3>
      <p class="name">{name}</p>
    </div>
    <Chip label={rating} tone={status} icon={STATUS_ICON[status]} />
  </div>
  <p class="value"><span class="tnum">{value}</span>{#if unit}<span class="unit">{unit}</span>{/if}</p>
  {#if zones}<ScaleBar {zones} {pos} {labels} />{/if}
  {#if detail}<p class="detail">{detail}</p>{/if}
  {#if live}<p class="live"><span class="dot" aria-hidden="true"></span>{live}</p>{/if}
</article>

<style>
  .metric {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
  }

  .top {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .names {
    flex: 1;
    min-width: 0;
  }

  .abbr {
    font-size: 14px;
    font-weight: 700;
    line-height: 20px;
  }

  .name {
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .value {
    display: flex;
    align-items: baseline;
    gap: 4px;
  }

  .value .tnum {
    font-size: 32px;
    font-weight: 700;
    line-height: 38px;
    letter-spacing: -0.5px;
  }

  .unit {
    color: var(--ink-2);
    font-size: 14px;
    font-weight: 500;
  }

  .detail {
    color: var(--ink-2);
    font-size: 13px;
    line-height: 18px;
    overflow-wrap: anywhere;
  }

  .live {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .dot {
    flex: none;
    width: 7px;
    height: 7px;
    margin-top: 4.5px;
    border-radius: 50%;
    background: var(--pass);
  }
</style>
