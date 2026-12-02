<!-- ==============================================================
     Name:    report/evidence/ReadabilityBelow
     Goal:    Under the readability tests: the sentences over 25 words,
              longest first, a few at a time.
     Exports: default
     Depends: checks/helpers, ui/context, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Button from '../../../components/Button.svelte';
  import Chip from '../../../components/Chip.svelte';
  import Section from '../../../components/Section.svelte';
  import { readabilityStats } from '../../../lib/checks/helpers';
  import { getReportState } from '../../../lib/ui/context';
  import { plural } from '../../../lib/ui/format';

  const FIRST = 5;

  const ctx = getReportState();
  const text = $derived(ctx.report!.snapshot.text);
  const sentences = $derived(readabilityStats(text.text, text.lang).longSentences);
  let all = $state(false);
  const shown = $derived(all ? sentences : sentences.slice(0, FIRST));

  function words(sentence: string): number {
    return sentence.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  }
</script>

{#if sentences.length}
  <Section title="Long sentences" note="Over 25 words, longest first">
    <ol class="card rows sentences">
      {#each shown as sentence, i (i)}
        <li>
          <p>{sentence}</p>
          <Chip label={plural(words(sentence), 'word')} size={11} strong />
        </li>
      {/each}
    </ol>
    {#if sentences.length > FIRST}
      <div>
        <Button
          label={all ? 'Show fewer' : `Show all ${sentences.length}`}
          kind="ghost"
          small
          onclick={() => (all = !all)}
        />
      </div>
    {/if}
  </Section>
{/if}

<style>
  .sentences {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 16px;
  }

  p {
    flex: 1;
    min-width: 0;
    line-height: 22px;
  }
</style>
