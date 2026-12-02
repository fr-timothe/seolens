<!-- ==============================================================
     Name:    report/evidence/AiCrawlersBelow
     Goal:    Under the AI crawler tests: every known AI crawler, who runs
              it, whether robots.txt blocks it for this page, and why.
     Exports: default
     Depends: checks/helpers, ui/context, components/*
     ============================================================== -->
<script lang="ts">
  import Chip from '../../../components/Chip.svelte';
  import Icon from '../../../components/Icon.svelte';
  import Section from '../../../components/Section.svelte';
  import { aiCrawlerTable } from '../../../lib/checks/helpers';
  import { getReportState } from '../../../lib/ui/context';

  const ctx = getReportState();
  const rows = $derived(aiCrawlerTable(ctx.report!.snapshot));
</script>

<Section title="AI crawlers in robots.txt">
  <div class="card">
    <table class="table">
      <thead>
        <tr>
          <th scope="col">Crawler</th>
          <th scope="col" class="owner">Owner</th>
          <th scope="col" class="access">Access</th>
          <th scope="col" class="why">Why</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.bot)}
          <tr>
            <td><span class="bot"><Icon name="bot" size={16} colour="var(--ink-2)" />{row.bot}</span></td>
            <td>{row.company}</td>
            <td>
              <Chip label={row.blocked ? 'Blocked' : 'Allowed'} icon={row.blocked ? 'lock' : 'check'} />
            </td>
            <td class="rule" class:mono={/^line/i.test(row.rule)}>{row.rule}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</Section>

<style>
  .owner {
    width: 140px;
  }

  .access {
    width: 120px;
  }

  .why {
    width: 300px;
  }

  .bot {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
  }

  .rule {
    color: var(--ink-2);
    font-size: 12px;
    line-height: 16px;
  }
</style>
