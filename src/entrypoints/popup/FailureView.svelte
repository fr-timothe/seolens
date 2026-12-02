<!-- ==============================================================
     Name:    popup/FailureView
     Goal:    Why the quick view has nothing to show: a page browsers
              protect, no access, the tab closed, or an error, each with
              what to do next.
     Exports: default (props: failure, onretry)
     Depends: messaging/messages, components/Banner, Button
     ============================================================== -->
<script lang="ts">
  import Banner from '../../components/Banner.svelte';
  import Button from '../../components/Button.svelte';
  import type { Failure } from '../../lib/messaging/messages';

  interface Props {
    failure: Failure;
    /** Shown as "Try again" when the failure may pass. */
    onretry?: () => void;
  }

  let { failure, onretry }: Props = $props();
</script>

{#snippet retry()}
  {#if onretry}<Button label="Try again" icon="rotate-cw" small onclick={onretry} />{/if}
{/snippet}

{#if failure.code === 'restricted-page'}
  <Banner tone="info" icon="lock" title="Browsers don't let extensions read this page." role="alert">
    That covers the browser's own pages, its extension store, its PDF viewer and other extensions' pages. Open a
    web page, then call SEOLens there.
  </Banner>
{:else if failure.code === 'no-access'}
  <Banner tone="warn" icon="lock" title="SEOLens can't read this page right now." role="alert" actions={retry}>
    The page may have changed since you called SEOLens. Click the SEOLens icon again, or press Alt+Shift+S.
  </Banner>
{:else if failure.code === 'closed'}
  <Banner tone="neutral" icon="x" title="The page's tab is closed." role="alert">
    Open the page again, then call SEOLens.
  </Banner>
{:else}
  <Banner tone="fail" icon="octagon-x" title="The analysis failed." role="alert" actions={retry}>
    {failure.message}
  </Banner>
{/if}
