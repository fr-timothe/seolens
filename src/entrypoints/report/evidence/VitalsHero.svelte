<!-- ==============================================================
     Name:    report/evidence/VitalsHero
     Goal:    The three Core Web Vitals as cards above the tests, read
              again from the page every 2 s while the report is open, so
              INP follows the clicks and typing in the page's tab.
     Exports: default
     Depends: ui/context, ui/vitals, ui/format, components/MetricCard
     ============================================================== -->
<script lang="ts">
  import { onMount } from 'svelte';
  import MetricCard from '../../../components/MetricCard.svelte';
  import type { PerfFacts } from '../../../lib/model/snapshot';
  import { getReportState } from '../../../lib/ui/context';
  import { plural } from '../../../lib/ui/format';
  import { metricView } from '../../../lib/ui/vitals';

  const ctx = getReportState();
  const perf: PerfFacts = $derived(ctx.livePerf ?? ctx.report!.snapshot.perf);

  const lcp = $derived(metricView('lcp', perf.lcp?.value ?? null));
  const cls = $derived(metricView('cls', perf.cls?.value ?? null));
  const inp = $derived(metricView('inp', perf.inp?.value ?? null));

  const lcpDetail = $derived(
    !perf.supported.lcp
      ? "This browser doesn't measure LCP."
      : perf.lcp
        ? `Largest element: ${perf.lcp.selector ?? perf.lcp.tag?.toLowerCase() ?? 'not found again'}.`
        : 'The page has not painted a large element yet.',
  );

  const clsDetail = $derived.by(() => {
    if (!perf.supported.cls || !perf.cls) return "This browser doesn't measure layout shifts.";
    const [top] = [...perf.cls.sources].sort((a, b) => b.value - a.value);
    if (!top) return 'No layout shift so far.';
    return `Biggest shift: ${top.selector ?? 'an element no longer on the page'}, ${top.value.toFixed(2)}.`;
  });

  const inpDetail = $derived(
    !perf.supported.inp
      ? "This browser doesn't measure INP."
      : perf.inp
        ? `Slowest: a ${perf.inp.type}${perf.inp.selector ? ` on ${perf.inp.selector}` : ''}.`
        : "No interaction yet. Click or type in the page's tab.",
  );

  const inpLive = $derived(
    perf.supported.inp && !ctx.tabClosed
      ? `${plural(perf.interactions, 'interaction')} so far. Keep using the page to refine it.`
      : undefined,
  );

  onMount(() => ctx.pollPerf());
</script>

<div class="metrics">
  <MetricCard abbr="LCP" name="Largest Contentful Paint" {...lcp} detail={lcpDetail} />
  <MetricCard abbr="CLS" name="Cumulative Layout Shift" {...cls} detail={clsDetail} />
  <MetricCard
    abbr="INP"
    name="Interaction to Next Paint"
    {...inp}
    detail={inpDetail}
    live={inpLive}
  />
</div>

<style>
  .metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }

  @media (width < 1000px) {
    .metrics {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
