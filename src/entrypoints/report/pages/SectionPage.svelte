<!-- ==============================================================
     Name:    report/pages/SectionPage
     Goal:    One section of the report: its tests grouped by result, with
              the evidence beside, above or below them. Opens and scrolls
              to a test when the route names one.
     Exports: default (props: section, link, test)
     Depends: checks/summary, model/types, ui/context, ui/sections,
              ui/status, components/*, report/evidence/*
     ============================================================== -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Chip from '../../../components/Chip.svelte';
  import PageHead from '../../../components/PageHead.svelte';
  import TestGroups from '../../../components/TestGroups.svelte';
  import { counts } from '../../../lib/checks/summary';
  import { PAGE_QUALITY, SECTION_NAMES, type SectionId } from '../../../lib/model/types';
  import { getReportState } from '../../../lib/ui/context';
  import { SECTION_LEDE, SIDE_WIDTH } from '../../../lib/ui/sections';
  import { GROUPS, STATUS_ICON, SUMMARY_LABEL } from '../../../lib/ui/status';
  import AiCrawlersBelow from '../evidence/AiCrawlersBelow.svelte';
  import AiCrawlersSide from '../evidence/AiCrawlersSide.svelte';
  import ContrastSide from '../evidence/ContrastSide.svelte';
  import HeadingsSide from '../evidence/HeadingsSide.svelte';
  import HreflangBelow from '../evidence/HreflangBelow.svelte';
  import IndexabilitySide from '../evidence/IndexabilitySide.svelte';
  import LinksBelow from '../evidence/LinksBelow.svelte';
  import LinksSide from '../evidence/LinksSide.svelte';
  import RawRenderedBelow from '../evidence/RawRenderedBelow.svelte';
  import ReadabilityBelow from '../evidence/ReadabilityBelow.svelte';
  import ReadabilitySide from '../evidence/ReadabilitySide.svelte';
  import StructuredDataSide from '../evidence/StructuredDataSide.svelte';
  import TitleBelow from '../evidence/TitleBelow.svelte';
  import TitleSide from '../evidence/TitleSide.svelte';
  import VitalsHero from '../evidence/VitalsHero.svelte';
  import VitalsSide from '../evidence/VitalsSide.svelte';

  interface Props {
    section: SectionId;
    /** A link of the Links table to select. */
    link?: string;
    /** A test to open and scroll to. */
    test?: string;
  }

  let { section, link, test }: Props = $props();

  const ctx = getReportState();
  const tests = $derived(ctx.results.filter((t) => t.section === section));
  const n = $derived(counts(tests));
  const allPassed = $derived(tests.length > 0 && n.pass === tests.length);
  const lede = $derived(SECTION_LEDE[section] + (allPassed ? ' Every test passed.' : ''));
  const sideWidth = $derived(SIDE_WIDTH[section]);

  onMount(() => {
    if (!test) return;
    void tick().then(() => {
      const row = document.getElementById(`test-${test}`);
      row?.scrollIntoView({ block: 'start' });
      row?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    });
  });
</script>

<PageHead title={SECTION_NAMES[section]} {lede}>
  {#snippet badges()}
    {#each GROUPS as group (group.status)}
      {#if n[group.status]}
        <Chip label="{n[group.status]} {SUMMARY_LABEL[group.status]}" tone={group.status} icon={STATUS_ICON[group.status]} size={13} strong />
      {/if}
    {/each}
    {#if PAGE_QUALITY.has(section)}<Chip label="Page quality, not ranking" icon="info" size={13} />{/if}
  {/snippet}
</PageHead>

{#if section === 'web-vitals'}<VitalsHero />{/if}

{#snippet side()}
  {#if section === 'indexability'}<IndexabilitySide />
  {:else if section === 'ai-crawlers'}<AiCrawlersSide />
  {:else if section === 'title-description'}<TitleSide />
  {:else if section === 'headings'}<HeadingsSide />
  {:else if section === 'structured-data'}<StructuredDataSide />
  {:else if section === 'links'}<LinksSide />
  {:else if section === 'web-vitals'}<VitalsSide />
  {:else if section === 'readability'}<ReadabilitySide />
  {:else if section === 'contrast'}<ContrastSide />
  {/if}
{/snippet}

{#if sideWidth}
  <div class="columns" style:--side="{sideWidth}px">
    <div class="stack"><TestGroups {tests} openTest={test} /></div>
    <div class="stack">{@render side()}</div>
  </div>
{:else}
  <TestGroups {tests} openTest={test} />
{/if}

{#if section === 'raw-rendered'}<RawRenderedBelow />
{:else if section === 'hreflang'}<HreflangBelow />
{:else if section === 'ai-crawlers'}<AiCrawlersBelow />
{:else if section === 'title-description'}<TitleBelow />
{:else if section === 'links'}<LinksBelow {link} />
{:else if section === 'readability'}<ReadabilityBelow />
{/if}

<style>
  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) var(--side);
    gap: 24px;
    align-items: start;
  }

  @media (max-width: 1199px) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .stack {
    display: flex;
    flex-direction: column;
    gap: 28px;
    min-width: 0;
  }
</style>
