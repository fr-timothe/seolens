<!-- ==============================================================
     Name:    report/evidence/TitleBelow
     Goal:    Under the title and description tests: the page as a
              desktop search result, cut where results pages cut it.
     Exports: default
     Depends: ui/context, ui/route, components/*
     ============================================================== -->
<script lang="ts">
  import Button from '../../../components/Button.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import SerpSnippet from '../../../components/SerpSnippet.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { routeHref } from '../../../lib/ui/route';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);
</script>

<Section title="In search results" note="Desktop, drawn at real size">
  {#snippet action()}
    <Button label="Try other versions" icon="search" small href={routeHref({ page: 'serp' })} />
  {/snippet}
  <div class="snippet">
    <SerpSnippet
      url={snapshot.url}
      title={snapshot.rendered.titles[0] ?? ''}
      description={snapshot.rendered.metaDescriptions[0] ?? ''}
    />
  </div>
  <Note>A preview only. Search engines may rewrite titles and descriptions.</Note>
</Section>

<style>
  .snippet {
    max-width: 650px;
  }
</style>
