<!-- ==============================================================
     Name:    components/SectionTag
     Goal:    Where a test comes from, on pages that mix sections: the
              section name, and "Page quality" for readability and contrast.
     Exports: default (props: section)
     Depends: components/Chip
     ============================================================== -->
<script lang="ts">
  import { PAGE_QUALITY, SECTION_NAMES, type SectionId } from '../lib/model/types';
  import Chip from './Chip.svelte';

  let { section }: { section: SectionId } = $props();
</script>

<span class="tag">{SECTION_NAMES[section]}</span>
{#if PAGE_QUALITY.has(section)}<Chip label="Page quality" size={11} />{/if}

<style>
  .tag {
    flex: none;
    color: var(--ink-3);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }
</style>
