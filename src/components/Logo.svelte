<!-- ==============================================================
     Name:    components/Logo
     Goal:    The SEOLens mark (a lens over a highlighter stroke) and,
              optionally, the "seolens" word beside it.
     Exports: default (props: size, word, wordSize)
     ============================================================== -->
<script lang="ts">
  import logo from '../assets/logo.svg?raw';

  interface Props {
    /** Height of the mark, px. */
    size?: number;
    /** Show the word "seolens". */
    word?: boolean;
    wordSize?: number;
  }

  let { size = 26, word = true, wordSize = 19 }: Props = $props();
</script>

<span class="brand">
  <span class="mark" aria-hidden="true" style:width="{size}px" style:height="{size}px">{@html logo}</span>
  {#if word}<span class="word" style:font-size="{wordSize}px">seolens</span>{/if}
</span>

<style>
  .brand {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 8px;
    color: var(--ink);
  }

  .mark {
    display: inline-flex;
  }

  .mark :global(svg) {
    width: 100%;
    height: 100%;
  }

  .word {
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.3px;
  }
</style>
