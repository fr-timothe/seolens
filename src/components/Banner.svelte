<!-- ==============================================================
     Name:    components/Banner
     Goal:    A tinted message with an icon, an optional title and
              actions: page changed, tab closed, an action that failed.
     Exports: default (props: tone, icon, title, children, actions)
     Depends: components/Icon
     ============================================================== -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import type { IconName } from './icons';

  interface Props {
    tone: 'fail' | 'warn' | 'info' | 'pass' | 'neutral';
    icon: IconName;
    title?: string;
    /** "alert" announces it to screen readers as soon as it appears. */
    role?: 'alert' | 'status';
    children: Snippet;
    actions?: Snippet;
  }

  let { tone, icon, title, role, children, actions }: Props = $props();

  const COLOUR = { fail: 'var(--fail)', warn: 'var(--warn)', info: 'var(--info)', pass: 'var(--pass)', neutral: 'var(--ink-2)' };
</script>

<div class="banner tone-{tone}" {role}>
  <Icon name={icon} size={18} colour={COLOUR[tone]} />
  <div class="banner-text">
    {#if title}<p class="banner-title">{title}</p>{/if}
    <p>{@render children()}</p>
    {#if actions}<div class="banner-actions">{@render actions()}</div>{/if}
  </div>
</div>
