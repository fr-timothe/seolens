<!-- ==============================================================
     Name:    components/Icon
     Goal:    A Lucide icon inlined as SVG, drawn in currentColor. Its stroke
              stays about 1.3 px or more at small sizes, as in the mockups.
     Exports: default (props: name, size, colour)
     Depends: components/icons
     ============================================================== -->
<script lang="ts">
  import { ICONS, type IconName } from './icons';

  interface Props {
    name: IconName;
    size?: number;
    /** A CSS colour, usually a token: "var(--ink-3)". Defaults to the text colour. */
    colour?: string;
  }

  let { name, size = 16, colour }: Props = $props();

  // Lucide draws a 2-unit stroke on a 24-unit grid; keep at least 1.3 px once scaled.
  const strokeWidth = $derived(Math.max(2, (1.3 * 24) / size));
</script>

<span
  class="icon"
  aria-hidden="true"
  style:width="{size}px"
  style:height="{size}px"
  style:color={colour}
  style:--stroke={strokeWidth}
>
  {@html ICONS[name]}
</span>

<style>
  .icon {
    display: inline-flex;
    flex: none;
  }

  .icon :global(svg) {
    width: 100%;
    height: 100%;
    stroke-width: var(--stroke);
  }
</style>
