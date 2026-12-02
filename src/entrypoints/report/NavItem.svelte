<!-- ==============================================================
     Name:    report/NavItem
     Goal:    One link of the sidebar: an icon or a status, the label and
              an optional count chip. The current page is highlighted
              and marked aria-current.
     Exports: default (props: href, label, icon, status, count, tone,
              active)
     Depends: components/Icon, StatusIcon, Chip
     ============================================================== -->
<script lang="ts">
  import Chip from '../../components/Chip.svelte';
  import Icon from '../../components/Icon.svelte';
  import type { IconName } from '../../components/icons';
  import StatusIcon from '../../components/StatusIcon.svelte';
  import type { Status } from '../../lib/model/types';

  interface Props {
    href: string;
    label: string;
    icon?: IconName;
    /** A section's worst status; drawn instead of `icon`. */
    status?: Status | null;
    count?: number;
    tone?: 'neutral' | 'fail' | 'warn';
    /** Read after the count by screen readers: "4 problems". */
    countLabel?: string;
    active?: boolean;
  }

  let { href, label, icon, status, count = 0, tone = 'neutral', countLabel = 'problems', active = false }: Props =
    $props();
</script>

<a class="item" class:active {href} aria-current={active ? 'page' : undefined}>
  {#if status}
    <StatusIcon {status} size={16} />
  {:else if icon}
    <Icon name={icon} size={16} colour={active ? 'var(--ink)' : 'var(--ink-2)'} />
  {:else}
    <span class="no-icon"></span>
  {/if}
  <span class="label">{label}</span>
  {#if count > 0}
    <Chip label={String(count)} {tone} strong />
    <span class="visually-hidden">{countLabel}</span>
  {/if}
</a>

<style>
  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 8px;
    color: var(--ink);
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;
  }

  .item:hover {
    background: var(--sunken);
  }

  .item.active {
    background: var(--marker-soft);
    font-weight: 700;
  }

  .label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .no-icon {
    width: 16px;
  }
</style>
