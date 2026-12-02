<!-- ==============================================================
     Name:    components/CodeBlock
     Goal:    Code or a text file shown line by line in the mono face, with
              optional line numbers and highlighted lines. Scrolls
              sideways, and can take keyboard focus to do so.
     Exports: default (props: lines, marks, numbers, label)
     ============================================================== -->
<script lang="ts">
  type Mark = 'marker' | 'fail' | 'pass' | 'warn';

  interface Props {
    lines: readonly string[];
    /** Line index (from 0) to highlight colour. */
    marks?: Readonly<Record<number, Mark>>;
    numbers?: boolean;
    /** What the block holds, for screen readers: "robots.txt". */
    label: string;
    /** Caps the height; the block scrolls past it. */
    maxHeight?: number;
  }

  let { lines, marks = {}, numbers = false, label, maxHeight }: Props = $props();
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex: a scrollable region needs focus to scroll with the keyboard -->
<pre class="code" tabindex="0" aria-label={label} style:max-height={maxHeight ? `${maxHeight}px` : undefined}><code
    >{#each lines as line, i}<span class="line {marks[i] ? `mark-${marks[i]}` : ''}"
        >{#if numbers}<span class="num">{i + 1}</span>{/if}<span>{line || ' '}</span></span
      >{/each}</code
  ></pre>

<style>
  pre code {
    display: block;
    font: inherit;
  }
</style>
