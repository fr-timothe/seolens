# SEOLens

An open-source, lightweight SEO inspector for Chrome and Firefox.

SEOLens is a debloated take on browser SEO toolbars. It does nothing until you call it: no script runs on the pages you visit, no request leaves your browser, and there is no account and no telemetry.

## Principles

- **On demand only.** The extension acts when the user clicks its icon, presses its shortcut or picks it from the context menu. Nothing is injected in the background.
- **100% local first.** Every check runs on the current page, in the browser. Third-party metrics (Semrush, Ahrefs, Moz) may come later as opt-in plugins using the user's own API key.
- **Minimal permissions.** `activeTab` and `scripting`, no `<all_urls>` host permission by default.
- **One check, one file.** Each check is a small, tested module, so contributors can add new ones easily.

## Planned checks (v1, local)

- Title, meta description, headings, canonical, robots meta, `X-Robots-Tag`
- Raw HTML vs rendered DOM (SEO content that only exists after JavaScript)
- Core Web Vitals measured live (LCP, CLS, INP)
- AI crawlers in `robots.txt` (GPTBot, ClaudeBot, Google-Extended) and `llms.txt`
- JSON-LD validation against rich result requirements
- Reciprocal hreflang tags
- Pixel-width SERP preview (title and description truncation)
- Link highlighting (nofollow, sponsored, ugc)
- Readability and WCAG contrast, shown as page quality, not as a ranking factor
- Export to CSV, JSON and Markdown

## Stack

[WXT](https://wxt.dev) (Manifest V3), Svelte 5, TypeScript, bun.

## Status

Design phase. Not usable yet.
