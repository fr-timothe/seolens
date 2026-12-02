<!-- ==============================================================
     Name:    components/SerpSnippet
     Goal:    A desktop search result drawn at real size: site, URL as a
              breadcrumb, the title and description cut where a results
              page cuts them.
     Exports: default (props: url, title, description)
     Depends: components/Icon, ui/serp-view
     ============================================================== -->
<script lang="ts">
  import { breadcrumbUrl, fitDescription, fitTitle, siteName } from '../lib/ui/serp-view';
  import Icon from './Icon.svelte';

  interface Props {
    url: string;
    title: string;
    description: string;
  }

  let { url, title, description }: Props = $props();

  const shownTitle = $derived(fitTitle(title).shown);
  const shownDescription = $derived(description ? fitDescription(description).shown : '');
</script>

<div class="card result">
  <div class="site">
    <span class="favicon" aria-hidden="true"><Icon name="globe" size={14} /></span>
    <div class="names">
      <p class="name">{siteName(url)}</p>
      <p class="crumbs">{breadcrumbUrl(url)}</p>
    </div>
  </div>
  <p class="title">{shownTitle}</p>
  {#if shownDescription}<p class="description">{shownDescription}</p>{/if}
</div>

<style>
  .result {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 24px;
    font-family: Arial, sans-serif;
  }

  .site {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 2px;
  }

  .favicon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--sunken);
    color: var(--ink-2);
  }

  .names {
    min-width: 0;
  }

  .name {
    font-size: 14px;
    line-height: 20px;
  }

  .crumbs {
    overflow: hidden;
    color: var(--ink-3);
    font-size: 12px;
    line-height: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .title {
    color: var(--info);
    font-size: 20px;
    line-height: 26px;
  }

  .description {
    max-width: 600px;
    color: var(--ink-2);
    font-size: 14px;
    line-height: 22px;
  }
</style>
