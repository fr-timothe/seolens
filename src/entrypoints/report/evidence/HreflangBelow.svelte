<!-- ==============================================================
     Name:    report/evidence/HreflangBelow
     Goal:    Under the hreflang tests: each alternate of the page, its
              HTTP status, whether it links back, and the result.
     Exports: default
     Depends: model/snapshot, ui/context, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Chip from '../../../components/Chip.svelte';
  import Note from '../../../components/Note.svelte';
  import Section from '../../../components/Section.svelte';
  import StatusIcon from '../../../components/StatusIcon.svelte';
  import type { HreflangFact } from '../../../lib/model/snapshot';
  import type { Status } from '../../../lib/model/types';
  import { getReportState } from '../../../lib/ui/context';
  import { displayUrl, hostOf, plural } from '../../../lib/ui/format';

  const ctx = getReportState();
  const snapshot = $derived(ctx.report!.snapshot);

  interface Row {
    fact: HreflangFact;
    status: string;
    back: string;
    result: Status;
    verdict: string;
  }

  const strip = (url: string): string => url.replace(/#.*$/, '');

  function rowOf(fact: HreflangFact): Row {
    const self = strip(fact.href) === strip(snapshot.url);
    const check = fact.check;
    if (self) {
      const status = snapshot.raw.status ? String(snapshot.raw.status) : 'This page';
      return { fact, status, back: 'Itself', result: 'pass', verdict: 'This page' };
    }
    if (!check) {
      const verdict = fact.sameOrigin ? 'Not checked' : `Needs access to ${hostOf(fact.href)}`;
      return { fact, status: 'Not checked', back: 'Not checked', result: 'lock', verdict };
    }
    const status = check.status ? String(check.status) : 'No answer';
    const back = check.linksBack === null ? 'Unknown' : check.linksBack ? 'Yes' : 'No';
    if (check.status === 0) return { fact, status, back, result: 'fail', verdict: check.error ?? 'No answer' };
    if (check.status >= 400) return { fact, status, back, result: 'fail', verdict: `Returns ${check.status}` };
    if (check.linksBack === false) return { fact, status, back, result: 'fail', verdict: "Doesn't link back" };
    if (strip(check.finalUrl) !== strip(fact.href)) {
      return { fact, status, back, result: 'warn', verdict: `Redirects to ${displayUrl(check.finalUrl)}` };
    }
    if (check.linksBack === null) return { fact, status, back, result: 'info', verdict: "Its tags couldn't be read" };
    return { fact, status, back, result: 'pass', verdict: 'Links back' };
  }

  const rows = $derived(snapshot.hreflang.map(rowOf));
  const VERDICT_COLOUR: Record<Status, string> = {
    pass: 'var(--pass)',
    fail: 'var(--fail)',
    warn: 'var(--warn)',
    lock: 'var(--ink-2)',
    info: 'var(--ink-2)',
  };
</script>

<Section title="Alternates" note={plural(rows.length, 'tag') + ' in the head'}>
  {#if rows.length}
    <div class="card">
      <table class="table">
        <thead>
          <tr>
            <th scope="col" class="lang">Language</th>
            <th scope="col">URL</th>
            <th scope="col" class="narrow">Status</th>
            <th scope="col" class="narrow">Links back</th>
            <th scope="col" class="result">Result</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row, i (i)}
            <tr class:tint-fail={row.result === 'fail'}>
              <td><Chip label={row.fact.lang} strong /></td>
              <td class="url">{displayUrl(row.fact.href)}</td>
              <td>{row.status}</td>
              <td>{row.back}</td>
              <td>
                <span class="verdict" style:color={VERDICT_COLOUR[row.result]}>
                  <StatusIcon status={row.result} />{row.verdict}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <Note>This page has no hreflang tags. Pages in one language don't need them.</Note>
  {/if}
</Section>

<style>
  .lang {
    width: 100px;
  }

  .narrow {
    width: 110px;
  }

  .result {
    width: 280px;
  }

  .url {
    color: var(--ink-2);
    overflow-wrap: anywhere;
  }

  .verdict {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
  }

  .tint-fail {
    background: var(--fail-bg);
  }
</style>
