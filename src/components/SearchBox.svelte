<!-- ==============================================================
     Name:    components/SearchBox
     Goal:    A filter field with a search icon and a label for screen
              readers; the placeholder repeats the label for sighted users.
     Exports: default (props: label, value, width)
     Depends: components/Icon
     ============================================================== -->
<script lang="ts">
  import Icon from './Icon.svelte';

  interface Props {
    label: string;
    value: string;
    /** Width in px; the field stretches when it is not set. */
    width?: number;
  }

  let { label, value = $bindable(), width }: Props = $props();
</script>

<label class="search" style:width={width ? `${width}px` : undefined} style:flex={width ? 'none' : '1'}>
  <Icon name="search" size={16} colour="var(--ink-3)" />
  <span class="visually-hidden">{label}</span>
  <input type="search" placeholder={label} bind:value />
</label>

<style>
  .search {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 8px 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
  }

  .search:has(input:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    outline: none;
  }

  input::placeholder {
    color: var(--ink-3);
  }
</style>
