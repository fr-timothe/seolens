<!-- ==============================================================
     Name:    components/StatusIcon
     Goal:    The shape and colour of a test result, never colour alone:
              pass a circle with a check, warn a triangle, fail an octagon
              with a cross, lock a lock, info an info circle.
     Exports: default (props: status, size, label)
     Depends: components/Icon, lib/ui/status
     ============================================================== -->
<script lang="ts">
  import type { Status } from '../lib/model/types';
  import { STATUS_COLOUR, STATUS_ICON, STATUS_LABEL } from '../lib/ui/status';
  import Icon from './Icon.svelte';

  interface Props {
    status: Status;
    size?: number;
    /** Read the status to screen readers. Off when a visible label says it already. */
    label?: boolean;
  }

  let { status, size = 16, label = true }: Props = $props();
</script>

<Icon name={STATUS_ICON[status]} {size} colour={STATUS_COLOUR[status]} />
{#if label}<span class="visually-hidden">{STATUS_LABEL[status]}:</span>{/if}
