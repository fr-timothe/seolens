<!-- ==============================================================
     Name:    components/TestRow
     Goal:    One test. A problem opens on why it matters, what was found
              and how to fix it, with its actions; a passed or information
              test is one line with what was found on the right. The head
              is a button that opens and closes the row. On the Audit, a
              closed problem keeps one line of advice under its title.
     Exports: default (props: test, variant, showSection, open)
     Depends: components/StatusIcon, Chip, Icon, SectionTag, TestActions,
              ui/status
     ============================================================== -->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { TestResult } from '../lib/model/types';
  import { ADVICE_LABEL } from '../lib/ui/status';
  import Chip from './Chip.svelte';
  import Icon from './Icon.svelte';
  import SectionTag from './SectionTag.svelte';
  import StatusIcon from './StatusIcon.svelte';
  import TestActions from './TestActions.svelte';

  interface Props {
    test: TestResult;
    variant?: 'section' | 'audit';
    /** Show the test's section, on pages that mix sections. */
    showSection?: boolean;
    /** Open at first. Defaults to open for problems on section pages. */
    open?: boolean;
  }

  let { test, variant = 'section', showSection = false, open = $bindable() }: Props = $props();

  const isProblem = (t: TestResult): boolean => t.status === 'fail' || t.status === 'warn' || t.status === 'lock';
  const problem = $derived(isProblem(test));
  // Only the first value matters: afterwards the row is opened and closed by the user.
  if (open === undefined) open = untrack(() => variant === 'section' && isProblem(test));

  const measureTone = $derived(test.status === 'fail' || test.status === 'warn' ? test.status : 'neutral');
  const advice = $derived(ADVICE_LABEL[test.status]);
  const oneLine = $derived(!open && !problem);
  const auditClosed = $derived(variant === 'audit' && !open && problem);
  const detailsId = $derived(`details-${test.id}`);
</script>

<div class="test" class:open class:one-line={oneLine} class:audit-closed={auditClosed} id="test-{test.id}">
  <button type="button" class="toggle" aria-expanded={open} aria-controls={detailsId} onclick={() => (open = !open)}>
    <StatusIcon status={test.status} size={18} />
    <span class="title">{test.title}</span>
    {#if test.measure && !oneLine}<Chip label={test.measure} tone={measureTone} />{/if}
    {#if oneLine && test.found}
      <span class="found-inline" class:mono={test.mono}>{test.found}</span>
    {:else}
      <span class="spacer"></span>
    {/if}
    {#if oneLine && test.measure}<span class="measure">{test.measure}</span>{/if}
    {#if showSection}<SectionTag section={test.section} />{/if}
    <Icon name={open ? 'chevron-down' : 'chevron-right'} size={16} colour="var(--ink-3)" />
  </button>

  {#if open}
    <div class="details" id={detailsId}>
      {#if test.says}<p class="says">{test.says}</p>{/if}
      {#if test.found}<p class="found" class:mono={test.mono}>{test.found}</p>{/if}
      {#if test.fix && advice}
        <div class="advice">
          <p class="advice-label">{advice}</p>
          <p>{test.fix}</p>
        </div>
      {/if}
      <TestActions {test} />
    </div>
  {:else if auditClosed && advice}
    <div class="advice-line" id={detailsId}>
      <span class="advice-label">{advice}</span>
      <span class="advice-text">{test.fix ?? test.says ?? ''}</span>
      {#if test.status === 'lock'}<TestActions {test} only />{/if}
    </div>
  {/if}
</div>

<style>
  .test {
    scroll-margin-top: 16px;
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 14px 16px;
    border: 0;
    background: none;
    text-align: left;
  }

  .toggle:focus-visible {
    outline-offset: -3px;
  }

  .one-line .toggle {
    padding: 11px 16px;
  }

  .audit-closed .toggle {
    padding: 12px 16px 6px;
  }

  .title {
    flex: none;
    max-width: 60%;
    font-size: 15px;
    font-weight: 700;
    line-height: 21px;
  }

  .one-line .title {
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
  }

  .toggle:hover .title {
    text-decoration: underline;
    text-decoration-color: var(--ink-3);
    text-underline-offset: 3px;
  }

  .spacer {
    flex: 1;
  }

  .found-inline {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--ink-2);
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .found-inline.mono {
    font-size: 13px;
  }

  .measure {
    flex: none;
    font-size: 13px;
    font-weight: 700;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
  }

  .details {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 16px 14px 44px;
  }

  .says {
    color: var(--ink-2);
  }

  .advice {
    padding: 2px 0 2px 12px;
    border-left: 3px solid var(--marker);
    color: var(--ink-2);
    font-size: 13px;
    line-height: 18px;
  }

  .advice-label {
    color: var(--ink);
    font-weight: 700;
  }

  .advice .advice-label {
    margin-bottom: 2px;
  }

  .advice-line {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 16px 12px 44px;
    font-size: 13px;
    line-height: 18px;
  }

  .advice-line .advice-label {
    flex: none;
  }

  .advice-text {
    flex: 1;
    min-width: 0;
    color: var(--ink-2);
  }
</style>
