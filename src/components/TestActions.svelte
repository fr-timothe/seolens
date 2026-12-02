<!-- ==============================================================
     Name:    components/TestActions
     Goal:    The buttons under a test: allow another site, skip, open a
              page of the report, show on the page, copy. Requests for
              origins run straight in the click handler.
     Exports: default (props: test, only)
     Depends: ui/context, ui/router, ui/files, components/Button
     ============================================================== -->
<script lang="ts">
  import type { TestAction, TestResult } from '../lib/model/types';
  import { getReportState } from '../lib/ui/context';
  import { copyText } from '../lib/ui/files';
  import { navigate } from '../lib/ui/router.svelte';
  import Button from './Button.svelte';
  import type { IconName } from './icons';

  interface Props {
    test: TestResult;
    /** Show only the first action (closed Audit rows). */
    only?: boolean;
  }

  let { test, only = false }: Props = $props();
  const ctx = getReportState();

  let copied = $state(false);

  const shown = $derived((test.actions ?? []).slice(0, only ? 1 : undefined));

  function iconOf(action: TestAction): IconName | undefined {
    switch (action.kind) {
      case 'show-on-page':
        return 'eye';
      case 'copy':
        return 'copy';
      case 'open-page':
        return action.page === 'serp' ? 'search' : undefined;
      case 'request-origins':
        return action.purpose === 'external-links' ? 'rotate-cw' : undefined;
      default:
        return undefined;
    }
  }

  function kindOf(action: TestAction, index: number): 'primary' | 'secondary' | 'ghost' {
    if (action.kind === 'skip') return 'ghost';
    return test.status === 'lock' && index === 0 ? 'primary' : 'secondary';
  }

  function labelOf(action: TestAction): string {
    if (action.kind === 'copy' && copied) return 'Copied';
    if (action.kind === 'request-origins' && ctx.checking === test.id) return 'Checking…';
    return action.label;
  }

  function run(action: TestAction): void {
    switch (action.kind) {
      case 'request-origins':
        ctx.requestOrigins(test.id, action);
        break;
      case 'skip':
        ctx.skip(test.id);
        break;
      case 'open-page':
        navigate(action.page === 'serp' ? { page: 'serp' } : { page: 'section', section: action.page });
        break;
      case 'show-on-page':
        ctx.showOnPage(action.target);
        break;
      case 'copy':
        void copyText(action.text).then((ok) => {
          copied = ok;
          if (ok) setTimeout(() => (copied = false), 2000);
        });
        break;
    }
  }
</script>

{#if shown.length}
  <div class="actions">
    {#each shown as action, i (i)}
      <Button
        label={labelOf(action)}
        kind={kindOf(action, i)}
        icon={iconOf(action)}
        small
        disabled={action.kind === 'request-origins' && ctx.checking === test.id}
        onclick={() => run(action)}
      />
    {/each}
    {#if copied}<span class="visually-hidden" role="status">Copied</span>{/if}
  </div>
{/if}

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
