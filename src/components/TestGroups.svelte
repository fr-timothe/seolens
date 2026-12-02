<!-- ==============================================================
     Name:    components/TestGroups
     Goal:    A section's tests grouped by result: failed, to improve, not
              checked, for information, passed. Empty groups are left out.
     Exports: default (props: tests, openTest)
     Depends: components/Section, TestRow, ui/status, ui/format
     ============================================================== -->
<script lang="ts">
  import type { TestResult } from '../lib/model/types';
  import { plural } from '../lib/ui/format';
  import { GROUPS } from '../lib/ui/status';
  import Section from './Section.svelte';
  import TestRow from './TestRow.svelte';

  interface Props {
    tests: readonly TestResult[];
    /** Id of a test to open, even when it passed. */
    openTest?: string;
  }

  let { tests, openTest }: Props = $props();

  const groups = $derived(
    GROUPS.map((g) => ({ ...g, tests: tests.filter((t) => t.status === g.status) })).filter((g) => g.tests.length),
  );
</script>

{#each groups as group (group.status)}
  <Section title={group.label} note={plural(group.tests.length, 'test')} status={group.status} gap={10}>
    <div class="card rows">
      {#each group.tests as test (test.id)}
        <TestRow {test} open={test.id === openTest ? true : undefined} />
      {/each}
    </div>
  </Section>
{/each}
