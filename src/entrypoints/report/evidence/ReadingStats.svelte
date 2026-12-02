<!-- ==============================================================
     Name:    report/evidence/ReadingStats
     Goal:    Reading ease of one text (the page's or the user's
              selection): the score on its scale, its band, and the word,
              sentence and language figures under it.
     Exports: default (props: stats, lang)
     Depends: checks/helpers, ui/format, components/*
     ============================================================== -->
<script lang="ts">
  import Chip from '../../../components/Chip.svelte';
  import LineRow from '../../../components/LineRow.svelte';
  import Note from '../../../components/Note.svelte';
  import ScaleBar from '../../../components/ScaleBar.svelte';
  import type { ReadabilityStats } from '../../../lib/checks/helpers';
  import { formatNumber, plural } from '../../../lib/ui/format';

  let { stats, lang }: { stats: ReadabilityStats; lang: string | null } = $props();

  // The readability tests score nothing under 100 words: the formulas swing too much.
  const MIN_WORDS = 100;
  // The tests pass from 60 (plain English) and call under 30 very difficult.
  const PLAIN = 60;
  const HARD = 30;

  const SCALE_NAME = { flesch: 'Flesch reading ease', 'kandel-moles': 'Kandel and Moles' } as const;

  const score = $derived(stats.words >= MIN_WORDS ? stats.score : null);
  const language = $derived(languageName(lang));

  function band(n: number): string {
    if (n >= 90) return 'Very easy';
    if (n >= 80) return 'Easy';
    if (n >= 70) return 'Fairly easy';
    if (n >= PLAIN) return 'Plain';
    if (n >= 50) return 'Fairly difficult';
    if (n >= HARD) return 'Difficult';
    return 'Very difficult';
  }

  function languageName(code: string | null): string {
    if (!code) return 'Not declared';
    try {
      return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
    } catch {
      return code;
    }
  }
</script>

<div class="card ease">
  {#if score !== null && stats.scale}
    <div class="top">
      <span class="score tnum">{Math.round(score)}</span>
      <span class="scale-name">{SCALE_NAME[stats.scale]}</span>
      <Chip label={band(score)} tone={score >= PLAIN ? 'pass' : 'warn'} />
    </div>
    <ScaleBar
      zones={[HARD, PLAIN - HARD, 100 - PLAIN]}
      pos={score}
      labels={['0, very hard', '100, very easy']}
      tones={['fail', 'warn', 'pass']}
    />
  {:else if stats.words < MIN_WORDS}
    <Note>Too little text to score: reading ease needs at least {MIN_WORDS} words of sentences.</Note>
  {:else}
    <Note>No reading ease formula for this language. SEOLens scores English and French.</Note>
  {/if}
</div>

<div class="card rows">
  <LineRow label="Words" value={formatNumber(stats.words)} />
  <LineRow label="Sentences" value={formatNumber(stats.sentences)} />
  <LineRow label="Average sentence" value={plural(Math.round(stats.avgSentenceWords), 'word')} />
  <LineRow label="Language" value={language} />
</div>

<style>
  .ease {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 18px;
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 10px;
  }

  .score {
    font-size: 40px;
    font-weight: 700;
    line-height: 44px;
  }

  .scale-name {
    flex: 1;
    color: var(--ink-2);
    font-size: 14px;
    font-weight: 500;
  }
</style>
