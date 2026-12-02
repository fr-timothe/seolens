<!-- ==============================================================
     Name:    components/Button
     Goal:    The three buttons of the design: primary (highlighter yellow),
              secondary (outlined) and ghost, normal or small, as a
              <button> or, with href, a link.
     Exports: default (props: kind, small, full, icon, href, disabled,
              onclick, label, title)
     Depends: components/Icon
     ============================================================== -->
<script lang="ts">
  import Icon from './Icon.svelte';
  import type { IconName } from './icons';

  interface Props {
    label: string;
    kind?: 'primary' | 'secondary' | 'ghost';
    small?: boolean;
    full?: boolean;
    icon?: IconName;
    /** Renders a link instead of a button. */
    href?: string;
    disabled?: boolean;
    /** A longer description, shown on hover and read by screen readers. */
    title?: string;
    onclick?: (event: MouseEvent) => void;
  }

  let { label, kind = 'secondary', small = false, full = false, icon, href, disabled = false, title, onclick }: Props =
    $props();

  const iconSize = $derived(small ? 14 : 16);
</script>

{#if href && !disabled}
  <a class="btn {kind}" class:small class:full {href} {title} {onclick}>
    {#if icon}<Icon name={icon} size={iconSize} />{/if}
    {label}
  </a>
{:else}
  <button type="button" class="btn {kind}" class:small class:full {disabled} {title} {onclick}>
    {#if icon}<Icon name={icon} size={iconSize} />{/if}
    {label}
  </button>
{/if}
