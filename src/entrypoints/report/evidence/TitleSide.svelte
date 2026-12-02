<!-- ==============================================================
     Name:    report/evidence/TitleSide
     Goal:    Beside the title and description tests: their width in a
              desktop result and their length in characters.
     Exports: default
     Depends: ui/context, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import LineRow from '../../../components/LineRow.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import WidthMeters from '../../../components/WidthMeters.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { plural } from '../../../lib/ui/format';

  const ctx = getReportState();
  const rendered = $derived(ctx.report!.snapshot.rendered);
  const title = $derived(rendered.titles[0] ?? '');
  const description = $derived(rendered.metaDescriptions[0] ?? null);
</script>

<Section title="Width in search results" note="Desktop">
  <WidthMeters {title} {description} />
</Section>

<Section title="Lengths">
  <div class="card rows">
    <LineRow label="Title" value={plural([...title].length, 'character')} />
    <LineRow
      label="Meta description"
      value={description === null ? 'None' : plural([...description].length, 'character')}
    />
  </div>
  <Note>Search engines cut by width in pixels, not by characters.</Note>
</Section>
