// ==============================================================
// Name:    checks/llms-txt
// Goal:    Read the structure of an llms.txt file (llmstxt.org proposal):
//          the # title, the > summary, ## sections and Markdown links.
// Exports: LlmsTxtOutline, outlineLlmsTxt
// ==============================================================

export interface LlmsTxtOutline {
  /** Text of the first "# " line, or null. */
  title: string | null;
  /** Text of the first "> " line, or null. */
  summary: string | null;
  /** "## " headings. */
  sections: number;
  /** Markdown links "[name](url)". */
  links: number;
}

/** The outline of an llms.txt body. Never throws. */
export function outlineLlmsTxt(text: string): LlmsTxtOutline {
  const lines = text.split(/\r\n|\r|\n/).map((l) => l.trim());
  const title = lines.find((l) => /^#\s/.test(l))?.replace(/^#\s+/, '') ?? null;
  const summary = lines.find((l) => /^>\s?/.test(l))?.replace(/^>\s*/, '') ?? null;
  const sections = lines.filter((l) => /^##\s/.test(l)).length;
  const links = (text.match(/\[[^\]\n]*\]\([^)\s]+(?:\s[^)]*)?\)/g) ?? []).length;
  return { title, summary, sections, links };
}
