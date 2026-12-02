<!-- ==============================================================
     Name:    components/Section
     Goal:    A titled block of a report page: an h2 with an optional
              status, a quiet note and an action on the right.
     Exports: default (props: title, note, status, action, children, id)
     Depends: components/StatusIcon
     ============================================================== -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Status } from '../lib/model/types';
  import StatusIcon from './StatusIcon.svelte';

  interface Props {
    title: string;
    note?: string;
    status?: Status;
    /** Space between the head and the content, px. */
    gap?: number;
    id?: string;
    action?: Snippet;
    children: Snippet;
  }

  let { title, note, status, gap = 12, id, action, children }: Props = $props();
</script>

<section class="block" style:gap="{gap}px" {id} aria-labelledby={id ? `${id}-title` : undefined}>
  <div class="head">
    {#if status}<StatusIcon {status} size={18} label={false} />{/if}
    <h2 id={id ? `${id}-title` : undefined}>{title}</h2>
    {#if note}<span class="note-text">{note}</span>{/if}
    {#if action}<div class="action">{@render action()}</div>{/if}
  </div>
  {@render children()}
</section>

<style>
  .block {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    min-height: 26px;
  }

  h2 {
    font-size: 17px;
    font-weight: 700;
    line-height: 26px;
  }

  .note-text {
    color: var(--ink-3);
    font-size: 13px;
    line-height: 18px;
  }

  .action {
    display: flex;
    gap: 8px;
    margin-left: auto;
  }
</style>
