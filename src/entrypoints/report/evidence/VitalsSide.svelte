<!-- ==============================================================
     Name:    report/evidence/VitalsSide
     Goal:    Beside the Core Web Vitals tests: the two loading timings
              that are not Core Web Vitals (FCP and TTFB), and why there is
              no data from real Chrome users.
     Exports: default
     Depends: ui/context, ui/vitals, components/*
     ============================================================== -->
<script lang="ts">
  import Banner from '../../../components/Banner.svelte';
  import MetricCard from '../../../components/MetricCard.svelte';
  import Section from '../../../components/Section.svelte';
  import { getReportState } from '../../../lib/ui/context';
  import { metricView } from '../../../lib/ui/vitals';

  const ctx = getReportState();
  const perf = $derived(ctx.livePerf ?? ctx.report!.snapshot.perf);
  const fcp = $derived(metricView('fcp', perf.fcp));
  const ttfb = $derived(metricView('ttfb', perf.ttfb));
</script>

<Section title="Loading" note="Not Core Web Vitals">
  <MetricCard
    abbr="FCP"
    name="First Contentful Paint"
    {...fcp}
    detail={perf.fcp === null ? 'The page has not painted yet.' : 'When the first text or image showed.'}
  />
  <MetricCard
    abbr="TTFB"
    name="Time to First Byte"
    {...ttfb}
    detail={perf.ttfb === null ? 'The browser gave no navigation timing.' : 'When the server started to answer.'}
  />
</Section>

<Banner tone="neutral" icon="puzzle" title="Field data">
  Data from real Chrome users (CrUX) needs a Google API key. It could come later as an opt-in plugin.
</Banner>
