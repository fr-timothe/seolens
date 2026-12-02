<!-- ==============================================================
     Name:    report/evidence/LinksSide
     Goal:    Beside the link tests: how many links the page has, unique,
              internal, external and marked nofollow, sponsored or ugc.
     Exports: default
     Depends: ui/context, ui/format, ui/links-view, components/*
     ============================================================== -->
<script lang="ts">
  import LineRow from '../../../components/LineRow.svelte';
  import Section from '../../../components/Section.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { formatNumber } from '../../../lib/ui/format';
  import { linkCounts, linkRows } from '../../../lib/ui/links-view';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);
  const n = $derived(linkCounts(snapshot, linkRows(snapshot)));
</script>

<Section title="Counts">
  <div class="card rows">
    <LineRow label="Links" value={formatNumber(n.links)} />
    <LineRow label="Unique URLs" value={formatNumber(n.unique)} />
    <LineRow label="Internal" value={formatNumber(n.internal)} />
    <LineRow label="External" value={formatNumber(n.external)} />
    <LineRow label="With nofollow, sponsored or ugc" value={formatNumber(n.marked)} />
  </div>
</Section>
