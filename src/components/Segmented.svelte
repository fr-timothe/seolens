<!-- ==============================================================
     Name:    components/Segmented
     Goal:    A segmented control: one choice among a few, drawn as joined
              buttons. Built on native radio buttons, so arrow keys move
              between the options.
     Exports: default (props: label, options, value, full, onchange)
     ============================================================== -->
<script lang="ts" generics="T extends string">
  interface Props {
    /** Name of the group, read by screen readers. */
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    /** Stretch to the width of its parent. */
    full?: boolean;
    onchange?: (value: T) => void;
  }

  let { label, options, value = $bindable(), full = false, onchange }: Props = $props();

  const name = `segmented-${Math.random().toString(36).slice(2)}`;
</script>

<div class="segmented" class:full role="radiogroup" aria-label={label}>
  {#each options as option (option.value)}
    <label class="segment" class:on={option.value === value}>
      <input
        type="radio"
        {name}
        value={option.value}
        checked={option.value === value}
        onchange={() => {
          value = option.value;
          onchange?.(option.value);
        }}
      />
      {option.label}
    </label>
  {/each}
</div>

<style>
  .segmented {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border-radius: 9px;
    background: var(--sunken);
  }

  .segmented.full {
    display: flex;
  }

  .segment {
    position: relative;
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    padding: 5px 11px;
    border: 1px solid transparent;
    border-radius: 6px;
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
    cursor: pointer;
  }

  .segment.on {
    border-color: var(--line);
    background: var(--surface);
    color: var(--ink);
    font-weight: 700;
  }

  .segment:has(input:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: 1px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
</style>
