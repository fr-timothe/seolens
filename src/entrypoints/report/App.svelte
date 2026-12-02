<!-- ==============================================================
     Name:    report/App
     Goal:    The full report: loads the page's report, follows the
              theme, and lays out the top bar, the sidebar, the banners
              and the current page of the route.
     Exports: default
     Depends: ui/report, ui/context, ui/router, ui/theme, ui/format,
              report/TopBar, report/Sidebar, report/Banners, report/pages
     ============================================================== -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { getReportState, setReportState } from '../../lib/ui/context';
  import { displayUrl } from '../../lib/ui/format';
  import { ReportState } from '../../lib/ui/report.svelte';
  import { router } from '../../lib/ui/router.svelte';
  import { followTheme } from '../../lib/ui/theme';
  import Banners from './Banners.svelte';
  import EmptyState from './EmptyState.svelte';
  import Audit from './pages/Audit.svelte';
  import Export from './pages/Export.svelte';
  import Overview from './pages/Overview.svelte';
  import SectionPage from './pages/SectionPage.svelte';
  import Serp from './pages/Serp.svelte';
  import Settings from './pages/Settings.svelte';
  import Sidebar from './Sidebar.svelte';
  import TopBar from './TopBar.svelte';

  setReportState(new ReportState());
  const ctx = getReportState();
  let main: HTMLElement;

  onMount(() => {
    const stopReport = ctx.start();
    const stopTheme = followTheme();
    return () => {
      stopReport();
      stopTheme();
    };
  });

  $effect(() => {
    const snapshot = ctx.report?.snapshot;
    document.title = snapshot ? `SEOLens report: ${snapshot.title || displayUrl(snapshot.url)}` : 'SEOLens report';
  });

  // On a new page, start at its top and move the focus to its heading, as a page load would.
  // A section that selects a link or a test scrolls to it itself.
  let firstRoute = true;
  $effect(() => {
    const route = router.route;
    if (firstRoute) {
      firstRoute = false;
      return;
    }
    if (route.page === 'section' && (route.link || route.test)) return;
    void tick().then(() => {
      window.scrollTo({ top: 0 });
      main?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    });
  });

  function skipToMain(event: MouseEvent): void {
    event.preventDefault();
    main.focus();
  }
</script>

<a class="skip-link" href="#main" onclick={skipToMain}>Skip to the report</a>
<TopBar />
<div class="body">
  <Sidebar />
  <main id="main" tabindex="-1" bind:this={main}>
    <Banners />
    {#if router.route.page === 'settings'}
      <Settings />
    {:else if !ctx.loaded}
      <p class="loading" role="status">Loading the report…</p>
    {:else if !ctx.report}
      <EmptyState />
    {:else if router.route.page === 'overview'}
      <Overview />
    {:else if router.route.page === 'audit'}
      <Audit />
    {:else if router.route.page === 'section'}
      <!-- Keyed on the link and test too, so a new ?link= or ?test= on the same section selects and scrolls again. -->
      {#key `${router.route.section}|${router.route.link ?? ''}|${router.route.test ?? ''}`}
        <SectionPage section={router.route.section} link={router.route.link} test={router.route.test} />
      {/key}
    {:else if router.route.page === 'serp'}
      <Serp />
    {:else}
      <Export />
    {/if}
  </main>
</div>

<style>
  .body {
    display: grid;
    grid-template-columns: 256px minmax(0, 1fr);
    min-height: calc(100vh - 63px);
  }

  main {
    display: flex;
    flex-direction: column;
    gap: 28px;
    min-width: 0;
    max-width: 1184px;
    padding: 28px 32px 48px;
  }

  main:focus {
    outline: none;
  }

  .loading {
    color: var(--ink-2);
  }
</style>
