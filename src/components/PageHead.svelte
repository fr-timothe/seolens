<!-- ==============================================================
     Name:    components/PageHead
     Goal:    The head of a report page: the h1, summary chips beside it,
              an action on the right and a short lede under it.
     Exports: default (props: title, lede, badges, action)
     ============================================================== -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    lede?: string;
    badges?: Snippet;
    action?: Snippet;
  }

  let { title, lede, badges, action }: Props = $props();
</script>

<header class="page-head">
  <div class="title-row">
    <h1 tabindex="-1">{title}</h1>
    {#if badges}<div class="badges">{@render badges()}</div>{/if}
    {#if action}<div class="action">{@render action()}</div>{/if}
  </div>
  {#if lede}<p class="lede">{lede}</p>{/if}
</header>

<style>
  .page-head {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  h1 {
    font-size: 28px;
    font-weight: 700;
    line-height: 34px;
    letter-spacing: -0.3px;
  }

  h1:focus {
    outline: none;
  }

  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .action {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }

  .lede {
    max-width: 760px;
    color: var(--ink-2);
    font-size: 15px;
    line-height: 22px;
  }
</style>
