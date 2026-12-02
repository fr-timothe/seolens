<!-- ==============================================================
     Name:    components/LineRow
     Goal:    One fact on one line: an optional status, a label on the
              left, its value in bold on the right.
     Exports: default (props: label, value, status, tone)
     Depends: components/StatusIcon
     ============================================================== -->
<script lang="ts">
  import type { Status } from '../lib/model/types';
  import StatusIcon from './StatusIcon.svelte';

  interface Props {
    label: string;
    value: string;
    status?: Status;
    /** Colour of the value, a token such as "var(--warn)". */
    tone?: string;
  }

  let { label, value, status, tone }: Props = $props();
</script>

<div class="line-row">
  {#if status}<StatusIcon {status} />{/if}
  <span class="label">{label}</span>
  <span class="value" style:color={tone}>{value}</span>
</div>
