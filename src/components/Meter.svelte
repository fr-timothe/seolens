<!-- ==============================================================
     Name:    components/Meter
     Goal:    A width bar: how much of a limit a text takes. Past the
              limit, the overflow shows in the failure colour at the end.
              Decorative: the figure beside it says the same in words.
     Exports: default (props: value, limit)
     ============================================================== -->
<script lang="ts">
  interface Props {
    value: number;
    limit: number;
  }

  let { value, limit }: Props = $props();

  const over = $derived(Math.max(value - limit, 0));
  const tracks = $derived(
    over > 0 ? `${limit}fr ${over}fr` : `${Math.max(value, 0.01)}fr ${Math.max(limit - value, 0.01)}fr`,
  );
</script>

<div class="meter" style:grid-template-columns={tracks} aria-hidden="true">
  <span class="fill"></span>
  {#if over > 0}<span class="over"></span>{/if}
</div>

<style>
  .meter {
    display: grid;
    overflow: hidden;
    height: 6px;
    border-radius: 3px;
    background: var(--line);
  }

  .fill {
    background: var(--marker);
  }

  .over {
    background: var(--fail);
  }
</style>
