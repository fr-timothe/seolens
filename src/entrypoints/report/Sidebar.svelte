<!-- ==============================================================
     Name:    report/Sidebar
     Goal:    The report's navigation: Overview, the Audit with its
              problem count, the four categories with their sections
              (status and count of problems), then the tools. Its foot
              says that nothing left the browser.
     Exports: default
     Depends: checks/summary, model/types, ui/context, ui/route,
              ui/router, ui/status, report/NavItem, components/Icon
     ============================================================== -->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import { problemCount, sectionStatus } from '../../lib/checks/summary';
  import { CATEGORIES, SECTION_NAMES, type SectionId } from '../../lib/model/types';
  import { getReportState } from '../../lib/ui/context';
  import { routeHref, type Route } from '../../lib/ui/route';
  import { router } from '../../lib/ui/router.svelte';
  import { worstTone } from '../../lib/ui/status';
  import NavItem from './NavItem.svelte';

  const ctx = getReportState();

  /** Shorter labels where the full section name doesn't fit the sidebar. */
  const NAV_LABEL: Partial<Record<SectionId, string>> = { 'ai-crawlers': 'AI crawlers' };

  const route = $derived(router.route);

  function isActive(target: Route): boolean {
    if (target.page === 'section') return route.page === 'section' && route.section === target.section;
    return route.page === target.page;
  }
</script>

<aside class="sidebar">
  <nav aria-label="Report">
    <ul class="list">
      <li><NavItem href={routeHref({ page: 'overview' })} label="Overview" icon="gauge" active={isActive({ page: 'overview' })} /></li>
      <li>
        <NavItem
          href={routeHref({ page: 'audit' })}
          label="Audit"
          icon="list-checks"
          count={problemCount(ctx.results)}
          active={isActive({ page: 'audit' })}
        />
      </li>
    </ul>

    {#each CATEGORIES as category (category.id)}
      <h2 class="group" id="nav-{category.id}">{category.name}</h2>
      <ul class="list" aria-labelledby="nav-{category.id}">
        {#each category.sections as section (section)}
          {@const status = sectionStatus(ctx.results, section)}
          <li>
            <NavItem
              href={routeHref({ page: 'section', section })}
              label={NAV_LABEL[section] ?? SECTION_NAMES[section]}
              {status}
              count={problemCount(ctx.results, section)}
              tone={worstTone(status)}
              active={isActive({ page: 'section', section })}
            />
          </li>
        {/each}
      </ul>
    {/each}

    <h2 class="group" id="nav-tools">Tools</h2>
    <ul class="list" aria-labelledby="nav-tools">
      <li><NavItem href={routeHref({ page: 'serp' })} label="SERP preview" icon="search" active={isActive({ page: 'serp' })} /></li>
      <li><NavItem href={routeHref({ page: 'export' })} label="Export" icon="download" active={isActive({ page: 'export' })} /></li>
      <li><NavItem href={routeHref({ page: 'settings' })} label="Settings" icon="settings" active={isActive({ page: 'settings' })} /></li>
    </ul>

    <div class="foot">
      <p class="providers"><Icon name="puzzle" size={16} colour="var(--ink-3)" />Third-party metrics: off</p>
      <p class="privacy"><Icon name="shield-check" size={14} colour="var(--ink-3)" />Everything ran in this browser. Nothing was sent.</p>
    </div>
  </nav>
</aside>

<style>
  .sidebar {
    border-right: 1px solid var(--line);
    background: var(--surface);
  }

  nav {
    position: sticky;
    top: 0;
    max-height: 100vh;
    overflow-y: auto;
    padding: 16px 12px 24px;
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .group {
    padding: 14px 10px 6px;
    color: var(--ink-3);
    font-size: 12px;
    font-weight: 700;
    line-height: 16px;
  }

  .foot {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 28px 10px 0;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
  }

  .providers {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
    border: 1px dashed var(--line);
    border-radius: 10px;
    font-weight: 500;
  }

  .privacy {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
</style>
