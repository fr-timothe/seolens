<!-- ==============================================================
     Name:    components/ScaleBar
     Goal:    Good, needs improvement and poor zones with a caret where the
              value falls. Decorative: the value and its rating are written
              next to it.
     Exports: default (props: zones, pos, labels, tones)
     ============================================================== -->
<script lang="ts">
  interface Props {
    /** Relative widths of the zones. */
    zones: readonly number[];
    /** Where the caret sits, 0 to 100. */
    pos: number;
    /** The words under each end of the bar. */
    labels?: readonly [string, string];
    tones?: readonly ('pass' | 'warn' | 'fail')[];
  }

  let { zones, pos, labels, tones = ['pass', 'warn', 'fail'] }: Props = $props();

  const at = $derived(Math.min(Math.max(pos, 0), 100));
</script>

<div class="scale" aria-hidden="true">
  <div class="pointer" style:grid-template-columns="{Math.max(at, 0.01)}fr auto {Math.max(100 - at, 0.01)}fr">
    <svg class="caret" width="10" height="6" viewBox="0 0 10 6"><path d="M0 0 L10 0 L5 6 Z" /></svg>
  </div>
  <div class="zones" style:grid-template-columns={zones.map((z) => `${z}fr`).join(' ')}>
    {#each zones as _, k (k)}<span class="zone" style:background="var(--{tones[k] ?? 'fail'})"></span>{/each}
  </div>
  {#if labels}
    <div class="labels"><span>{labels[0]}</span><span>{labels[1]}</span></div>
  {/if}
</div>

<style>
  .scale {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .pointer {
    display: grid;
  }

  .caret {
    grid-column: 2;
    margin: 0 -5px;
    fill: var(--ink);
  }

  .zones {
    display: grid;
    gap: 2px;
    height: 6px;
  }

  .zone {
    border-radius: 3px;
  }

  .labels {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    color: var(--ink-3);
    font-size: 11px;
    line-height: 14px;
  }
</style>
