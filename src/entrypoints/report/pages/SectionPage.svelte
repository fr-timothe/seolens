<!-- ==============================================================
     Name:    report/pages/SectionPage
     Goal:    Placeholder, replaced in the next commit.
     Exports: default (props: section, link, test)
     ============================================================== -->
<script lang="ts">
  import PageHead from '../../../components/PageHead.svelte';
  import TestGroups from '../../../components/TestGroups.svelte';
  import { SECTION_NAMES, type SectionId } from '../../../lib/model/types';
  import { getReportState } from '../../../lib/ui/context';

  let { section, test }: { section: SectionId; link?: string; test?: string } = $props();
  const ctx = getReportState();
</script>

<PageHead title={SECTION_NAMES[section]} />
<TestGroups tests={ctx.results.filter((t) => t.section === section)} openTest={test} />
