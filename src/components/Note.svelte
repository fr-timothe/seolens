<!-- ==============================================================
     Name:    components/Note
     Goal:    A quiet line of context under a block: small icon, small text.
     Exports: default (props: icon, children)
     Depends: components/Icon
     ============================================================== -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import type { IconName } from './icons';

  interface Props {
    icon?: IconName;
    children: Snippet;
  }

  let { icon = 'info', children }: Props = $props();
</script>

<p class="note"><Icon name={icon} size={14} colour="var(--ink-3)" /><span>{@render children()}</span></p>
