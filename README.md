# SEOLens

An open-source, lightweight SEO inspector for Chrome and Firefox.

SEOLens is a debloated take on browser SEO toolbars. It does nothing until you call it: no script runs on the pages you visit, it talks only to the site you analyse (and to other sites you allow), and there is no account and no telemetry.

## Principles

- **On demand only.** The extension acts when the user clicks its icon, presses its shortcut or picks it from the context menu. Nothing is injected in the background.
- **100% local first.** Every check runs on the current page, in the browser. Third-party metrics (Semrush, Ahrefs, Moz) may come later as opt-in plugins using the user's own API key.
- **Minimal permissions.** `activeTab`, `scripting`, `storage` and `contextMenus`. No host permission by default: SEOLens asks for another site only when a test needs it (hreflang alternates, external links).
- **One section, one file.** Each report section is a small, tested module in `src/lib/checks/sections/`, so contributors can add tests easily.

## What it checks

The report groups its tests in four categories. Each test passes, could be improved (with a tip), fails (with how to fix it), is not checked yet (it needs another site, which you can allow), or is for information.

- **Crawling and indexing:** HTTP status, robots meta, `X-Robots-Tag`, canonical, `robots.txt` rules for Googlebot, `lang`; raw HTML vs rendered DOM (SEO content that only exists after JavaScript); reciprocal hreflang; AI crawlers in `robots.txt` and `llms.txt`.
- **Content:** title and meta description, with their pixel width in a search result; heading outline; JSON-LD against Google's rich result rules; internal and external links, redirects and broken links.
- **Performance:** LCP, CLS, INP, FCP and TTFB measured live on your visit.
- **Page quality:** readability and WCAG text contrast. They are not ranking factors and the report says so.

Tools: an Audit page with every problem, a SERP preview, link highlighting on the page (nofollow, sponsored, ugc), and exports to CSV, JSON and Markdown.

## Stack

[WXT](https://wxt.dev) (Manifest V3), Svelte 5, TypeScript, bun.

## Try it

SEOLens is not on the extension stores yet. Build it, then load it unpacked:

```sh
bun install
bun run build           # Chrome: .output/chrome-mv3
bun run build:firefox   # Firefox: .output/firefox-mv3
```

- **Chrome:** open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and pick `.output/chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on" and pick `.output/firefox-mv3/manifest.json`. Firefox removes it when it quits.

Then, on any web page, click the SEOLens icon or press `Alt+Shift+S` for the quick view, or right-click and pick "Inspect this page with SEOLens" for the full report.

## Develop

```sh
bun run dev             # Chrome with live reload (dev:firefox for Firefox)
bun test                # unit tests
bun run check           # svelte-check and TypeScript
```

To look at the interface without loading the extension, build it, run `bun scripts/preview.ts`, then open `http://127.0.0.1:4173/report.html?preview=sample#/overview` or `/popup.html?preview=sample`. Preview mode shows the sample page of the mockups.

Where things are:

- `src/entrypoints/`: the background, the injected scripts (collector, perf, highlight), the quick view popup and the report page.
- `src/lib/collect/`: what the collector reads on the page. `src/lib/checks/`: the tests, pure functions of a page snapshot. `src/lib/export/`: CSV, JSON and Markdown.
- `docs/integration.md`: how SEOLens fits into the browser (permissions, data flow, report tab).
- `design/`: the mockups and their sources.

## Status

Version 0.1, a working preview. Tested in Chromium 151 and Firefox 158.
