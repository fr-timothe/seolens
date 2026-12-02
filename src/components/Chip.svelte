<!-- ==============================================================
     Name:    components/Chip
     Goal:    A small rounded label: a count, a measure, a tag. Its tone
              says the status; an icon or the text says it too.
     Exports: default (props: label, tone, icon, size, strong)
     Depends: components/Icon
     ============================================================== -->
<script lang="ts">
  import Icon from './Icon.svelte';
  import type { IconName } from './icons';

  interface Props {
    label: string;
    tone?: 'neutral' | 'fail' | 'warn' | 'pass' | 'info' | 'lock' | 'marker';
    icon?: IconName;
    size?: 11 | 12 | 13;
    strong?: boolean;
  }

  let { label, tone = 'neutral', icon, size = 12, strong = false }: Props = $props();
</script>

<span class="chip tone-{tone}" class:has-icon={icon} class:strong class:size-11={size === 11} class:size-13={size === 13}>
  {#if icon}<Icon name={icon} size={12} />{/if}
  {label}
</span>
