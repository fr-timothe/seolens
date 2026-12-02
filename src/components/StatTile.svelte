<!-- ==============================================================
     Name:    components/StatTile
     Goal:    A count card of the Overview: a status and its label, the
              number, and a caption saying what it means.
     Exports: default (props: status, label, value, caption)
     Depends: components/StatusIcon, ui/format
     ============================================================== -->
<script lang="ts">
  import type { Status } from '../lib/model/types';
  import { formatNumber } from '../lib/ui/format';
  import StatusIcon from './StatusIcon.svelte';

  interface Props {
    status: Status;
    label: string;
    value: number;
    caption: string;
  }

  let { status, label, value, caption }: Props = $props();
</script>

<div class="card tile">
  <p class="label"><StatusIcon {status} size={16} label={false} />{label}</p>
  <p class="value tnum">{formatNumber(value)}</p>
  <p class="caption">{caption}</p>
</div>

<style>
  .tile {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    background: var(--surface);
  }

  .label {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
  }

  .value {
    font-size: 28px;
    font-weight: 700;
    line-height: 34px;
  }

  .caption {
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }
</style>
