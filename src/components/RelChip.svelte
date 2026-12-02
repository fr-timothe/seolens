<!-- ==============================================================
     Name:    components/RelChip
     Goal:    A link's rel value as a small tag, in the colour the page
              highlighting uses for it: nofollow pink, sponsored orange,
              ugc green; other values outlined.
     Exports: default (props: rel)
     ============================================================== -->
<script lang="ts">
  let { rel }: { rel: string } = $props();

  const FILLS: Record<string, string> = {
    nofollow: 'var(--rel-nofollow)',
    sponsored: 'var(--rel-sponsored)',
    ugc: 'var(--rel-ugc)',
  };

  const fill = $derived(FILLS[rel]);
</script>

<span class="rel" class:filled={fill} style:background={fill}>{rel}</span>

<style>
  .rel {
    display: inline-flex;
    padding: 0 6px;
    border: 1.5px solid var(--line);
    border-radius: 4px;
    color: var(--ink-2);
    font-size: 11px;
    font-weight: 700;
    line-height: 16px;
    white-space: nowrap;
  }

  .rel.filled {
    border-color: transparent;
    color: var(--marker-ink);
  }
</style>
