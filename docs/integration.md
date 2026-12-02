# How SEOLens fits into the browser

This note decides how the extension is called, where its results appear, which
permissions it asks for and how data moves from a click to a result. It is the
reference for the design in `design/seolens.figcraft` and for the first build.

Two rules drive every choice below:

- **Nothing runs until the user asks.** No content script is declared in the
  manifest, no SEObar, no automatic overlay. A click, a shortcut or a menu item
  starts the work, every time.
- **Nothing leaves the browser.** Checks read the current page and, when needed,
  a few files from the same site. Third-party metrics come later, as opt-in
  plugins with the user's own key.

Points marked *verify* are taken from documentation or forum reports and must
be confirmed in the first build spike (see the last section).

## 1. Entry points

| Entry point | What the user does | What opens | What runs |
|---|---|---|---|
| Toolbar icon | Clicks the SEOLens icon | The quick view popup (default), or the full report tab (setting) | A full analysis of the current tab |
| Keyboard shortcut | Presses `Alt+Shift+S` (proposed default) | Same as the icon | Same as the icon |
| Context menu, on the page | Right-click, "Inspect this page with SEOLens" | The full report tab, on the Overview | A full analysis |
| Context menu, on a link | Right-click a link, "Inspect this link" | The full report tab, Links section, scrolled to that link | A full analysis, then the link is selected |
| Context menu, on selected text | "Check readability of the selection" | The full report tab, Readability section | Readability of the selected text only, read from the menu event (no injection) |
| Two more shortcuts (no default key) | Set by the user | The full report tab; or nothing new | "Open full report"; "Toggle link highlighting" on the page |
| Buttons in the quick view | "Open full report", "Highlight links", "Export" | The report tab; the page with its links marked; a file | Uses the grant from the icon click |
| Buttons in the report tab | "Analyse again", "Show on page", "Highlight on page", "Go to the page" | Stays in the report, or switches to the page tab | Works while the tab's temporary grant is valid (see section 3) |

Implementation notes:

- The action declares `default_popup`. Opening the popup counts as invoking the
  extension, so `activeTab` is granted for the tab in view. The popup gets that
  tab with `tabs.query({ active: true, currentWindow: true })` and asks the
  background to analyse it. The background does the work, so it finishes even if
  the popup closes early.
- With the setting "Toolbar icon: Full report", SEOLens calls
  `action.setPopup({ popup: "" })`. The click then fires `action.onClicked`, and
  the background analyses the tab and opens the report tab.
- The main shortcut is `_execute_action`, so it does exactly what the icon does.
- Context menu items always open the full report. Opening a popup from code
  (`action.openPopup()`) differs between browsers and versions; a new tab does not.
- A call that opens no popup (the toolbar in "Full report" mode, a shortcut, a
  menu item) can fail where no one sees it. Then the toolbar icon of that tab
  shows a red "!" badge (`action.setBadgeText` with a `tabId`) and its tooltip
  says why, for example "SEOLens can't read this page: browsers don't let
  extensions read their own pages." The next successful analysis of that tab,
  or a new page load in it, clears both.
- Chrome allows at most four suggested shortcuts per extension. SEOLens
  suggests one and leaves the other two unbound.
- `Alt+Shift+S` is a proposal: check it against browser and OS shortcuts on
  Windows, macOS and Linux before release.

## 2. Where results live

| | Popup | Side panel | Tab (extension page) | In-page overlay |
|---|---|---|---|---|
| Stays open while the user clicks the page | No, it closes | Yes | Yes, in its own tab | Yes |
| Room for detail views | Up to 800 x 600 | Full height, narrow by default | The whole window | Competes with the page |
| Touches the page being analysed | No | No | No | Yes: adds DOM, CSS and layout work |
| Works with the page's CSS and CSP | Not concerned | Not concerned | Not concerned | Must be isolated |
| Page and results side by side | No | Yes | No, unless the user moves the tab to its own window | Yes |
| Several pages at once | No | One panel, follows the active tab | One report tab per analysed tab | Per tab |

**Recommendation: a quick view popup and a full report tab**, the structure
SEOquake users know: a summary under the icon, then "Open full report" for a
dashboard in its own tab.

- **The quick view answers "is this page OK?"** in 360 px: the counts failed, to
  improve and passed, the problems to fix first, and three buttons. It reads the
  same result as the report, so the numbers always match.
- **The report has room for real work.** A sidebar of categories and their
  sections. Each section is a series of tests, like SEOquake's audit: failed, to
  improve (with a tip), not checked, passed. An Audit page gathers every problem
  with how to fix it. Tables of links, headings and JSON-LD sit at full width,
  and raw HTML sits next to the rendered DOM. A side panel squeezes all of that.
- **The page stays untouched.** The report is an extension page, not UI injected
  into the site, so it cannot add the layout shifts, nodes or text that the
  checks then read.
- **Reports are easy to keep apart.** Each report tab is titled
  "SEOLens report: <page title>" and opens next to its page. Comparing two pages
  is switching between two tabs.

The cost is that the page and the report are not side by side. Two answers:

- **"Highlight links" and "Show on page"** switch to the page tab, draw the
  marks there and show a banner with "Back to the report".
- **Live Core Web Vitals** keep a connection to the page while the report's
  Core Web Vitals page is open. The user interacts with the page in its tab, and
  INP is waiting in the report when they come back. A popup cannot do this: it
  closes on the first click in the page.

No side panel is shipped in v1. It can come back later as an option if users
ask to see the page and the report together.

### The report tab

- Opened with `tabs.create({ url: "report.html?tab=<id>", index, openerTabId })`,
  next to the page or at the end (setting "Full report tab").
- One report per analysed tab: `storage.session` maps `report:<tab id>` to the
  report's tab id, and "Open full report" focuses the existing report instead of
  opening a second one.
- The tab id in the URL lets the report survive a reload: it reads the result
  from `storage.session`, key `tab:<id>`.
- When the page navigates (`tabs.onUpdated`, `status: "loading"`), the report
  keeps showing its result with a banner: "This page has changed since the
  report." Analysing again needs a new call on the page (icon, shortcut or menu)
  unless the user allowed that site (section 3). "Go to the page" switches to it.
- When the page tab closes, the open report keeps its result in memory and can
  still export it. "Analyse again" is disabled.

**The in-page layer** exists only for things that must sit on the page: link
highlighting, contrast failures and heading outlines ("Show on page"). Rules:

- Injected only after a click in the quick view or the report, removed on `Esc`,
  on the toggle, when its report closes or when the tab navigates.
- One host element with a closed Shadow DOM, `position: fixed`,
  `pointer-events: none`, so the page's CSS cannot reach it and clicks go
  through.
- Marks are boxes drawn from `getBoundingClientRect()`, redrawn on scroll and
  resize. Page elements are never wrapped or restyled, so the page layout does
  not move.
- A small banner at the top of the page says what is shown, how to stop it
  (`Esc`) and offers "Back to the report". The banner takes clicks; the marks do
  not.

## 3. Permissions

### Manifest

| Permission | Why | Install warning |
|---|---|---|
| `activeTab` | Temporary access to the tab the user called SEOLens on | None |
| `scripting` | Injects the collectors into that tab on demand | None on its own |
| `storage` | Per-tab results (`storage.session`) and settings (`storage.sync`) | None |
| `contextMenus` | The three right-click items | None |
| `optional_host_permissions: ["https://*/*", "http://*/*"]` | Declared, never granted at install; requested one origin at a time | None at install |

No `host_permissions`, no `<all_urls>`, no `tabs`, no `webRequest`, no
`downloads`, no `clipboardWrite`. Expected result: the install dialog shows no
warning (*verify* on a packed build in both browsers).

The `tabs` permission is not needed for the report tab. `tabs.create`,
`tabs.update`, `tabs.query`, `tabs.onUpdated` and `tabs.onRemoved` work without
it; it only exposes the URL and title of every tab, which SEOLens does not read.
The URL and title of the analysed tab come with the `activeTab` grant.

Other manifest keys: `action.default_popup` (the quick view), the report page
`report.html` (a WXT unlisted page, not web accessible), and `commands` with
`_execute_action` and two unbound commands.

### What the temporary grant covers

When the user calls SEOLens on a tab, `activeTab` lets it run
`scripting.executeScript` in that tab and read its URL and title. The injected
collector then fetches files **from the page's own origin**, as the page could:

- the raw HTML of the current URL, with its response headers (`X-Robots-Tag`);
- `/robots.txt`, `/llms.txt`, `/llms-full.txt`;
- the sitemap, when it is on the same origin.

Collector fetches use `credentials: "omit"` so the raw HTML is what a crawler
gets, not the logged-in version. *Verify* in Firefox that content-script fetches
to the page origin pass with only `activeTab` and are not blocked by the page's
CSP `connect-src`.

**Clicks inside the popup or the report tab do not grant `activeTab`.** Only
the icon, a shortcut or a menu item does: Firefox lists these as user actions,
and Chrome does the same. The grant belongs to the page's tab and, in Chrome,
lasts until that tab navigates or closes, even while the user is on the report
tab (*verify* in Firefox). Consequences:

- The report uses the grant from the call that opened it. "Analyse again",
  "Show on page" and live Core Web Vitals call `scripting.executeScript` on the
  page's tab id while that grant is valid.
- After the page navigates, the report shows the "page has changed" banner and
  asks for a new call: "Click the SEOLens icon on the page, or press
  `Alt+Shift+S`".
- The banner offers "Allow on this site": an optional host permission for that
  one origin, after which the report's own buttons can analyse it again.
- If the spike shows that Firefox drops the grant while the page's tab is in
  the background, the report asks for a new call before each action on the page.

### When a check needs more

Some checks need another origin:

- `robots.txt` redirected to another host (`http` to `https`, apex to `www`);
- hreflang alternates on another origin (reciprocity check);
- a sitemap or `llms.txt` served from another host;
- "Check status codes" on external links;
- the automatic SERP overlay (section 6) and provider plugins (section 7).

The check does not fail silently. It shows a card on its own report page:

> To check that de.brewlab.example links back to this page, SEOLens needs to
> read that site. Your browser will ask you. You can remove this access in
> Settings.
>
> [Allow de.brewlab.example] [Skip]

The button calls `permissions.request({ origins: ["https://de.brewlab.example/*"] })`
directly in its click handler (Firefox requires user input for
`permissions.request`). The browser shows its own prompt. Granted origins are
listed in Settings with a "Remove" button (`permissions.remove`). SEOLens never
asks for all sites in one go.

The collector's own requests never leave the page's origin. They use
`fetch` with `mode: "same-origin"`: at a redirect to another origin, the
browser stops with a network error before it sends that request. SEOLens then
asks the page's origin again with `redirect: "manual"` and reports "Redirected
to another origin". An internal link that redirects to another site counts as
a redirect, not a broken link. In version 0.1, a `robots.txt` on another host
shows "robots.txt not checked" with that reason; its permission card is still
to build. Hreflang alternates and external links have their cards.

The collector's requests also have a time budget: none starts more than 15 s
after the call. Link checks it did not start count as "not checked", so a slow
site cannot keep the quick view on "Analysing the page" for minutes.

## 4. From a call to a result

```mermaid
sequenceDiagram
    actor U as User
    participant Q as Quick view (popup)
    participant BG as Background
    participant T as Page tab (collector)
    participant S as storage.session
    participant R as Report tab

    U->>Q: Clicks the icon or presses Alt+Shift+S (activeTab granted)
    Q->>BG: analyse(tab 42)
    BG->>T: scripting.executeScript(collect)
    T->>T: Read DOM, meta, links, JSON-LD, headings
    T->>T: Same-origin fetch: raw HTML, robots.txt, llms.txt
    T->>T: PerformanceObserver (buffered LCP, CLS)
    T-->>BG: PageSnapshot
    BG->>S: tab:42 = snapshot + url + time
    S-->>Q: storage.onChanged
    Q-->>U: Counts and "Fix first"
    U->>Q: Open full report
    Q->>BG: openReport(tab 42)
    BG->>R: tabs.create(report.html?tab=42), next to the page
    R->>S: Read tab:42
    R->>R: Run every test on the snapshot
    R-->>U: Overview, tests by section
    U->>R: Opens Core Web Vitals
    R->>T: Keep observing (port), INP after interactions
    T-->>R: Live LCP, CLS, INP updates
```

- **Collect in the page, analyse where it is shown.** The injected code only
  reads and returns plain data. The tests are pure functions over that
  snapshot, one module per test, grouped by section. The quick view and the
  report run the same tests, and they can be tested without a browser.
- **The background keeps no state.** A Chrome service worker or a Firefox event
  page can stop at any time. It routes calls, injects the collector, writes
  snapshots and opens report tabs.
- **Live Core Web Vitals** use a second, small collector that stays in the page
  only while the report's Core Web Vitals page is open, connected by a
  `runtime.connect` port. It stops when the port closes or the page navigates.
  LCP and CLS come from buffered entries, so a late call still sees them. INP
  needs interactions after the call, in the page's tab, and the report says so.

### What is kept, and for how long

| Data | Where | Lifetime |
|---|---|---|
| Snapshot and results of a tab | `storage.session`, key `tab:<id>` | Until the tab navigates (marked stale, then replaced by the next analysis) or closes (`tabs.onRemoved` deletes it; an open report keeps its copy in memory) |
| Which report shows which tab | `storage.session`, key `report:<id>` | Until the page tab or its report closes |
| Raw HTML of the page | Report tab memory only | While the report page that needs it is open |
| `robots.txt`, `llms.txt`, `llms-full.txt` per origin | `storage.session`, key `origin:<origin>` | 15 minutes; "Analyse again" bypasses it |
| Cross-origin hreflang responses | Report tab memory | One analysis |
| Settings | `storage.sync` | Until changed |
| Granted origins | The browser (`permissions.getAll()`) | Until removed; not copied by SEOLens |

`storage.session` is cleared when the browser restarts and holds about 10 MB in
Chrome. Snapshots keep derived facts (counts, lists, short excerpts), not whole
documents, and they are capped: 5,000 links and 2.5 million characters of
links in all, hrefs cut at 2,048 characters (a cut href is never fetched),
1,000 headings, and 50 JSON-LD blocks, each kept only under 100 kB. When a
report still does not fit, SEOLens removes other tabs' stale reports first,
then the oldest ones, and saves again once.

## 5. Chrome and Firefox differences that matter

| Topic | Chrome | Firefox | SEOLens |
|---|---|---|---|
| Popup | `action.default_popup`, at most 800 x 600 | `action.default_popup` (Manifest V3) | WXT's `popup` entrypoint; 360 px wide, height follows the content |
| Icon without popup | `action.setPopup({ popup: "" })`, then `action.onClicked` | Same | Setting "Toolbar icon: Full report" |
| Opening the popup from code | `action.openPopup()`, recent versions | `action.openPopup()`, needs user input | Not used: menu items open the report tab |
| Report tab | `tabs.create` with `index` and `openerTabId` | Same | WXT unlisted page `report.html`; no `tabs` permission |
| Background | Service worker | Event page (`background.scripts`) | No state in the background |
| Changing the shortcut | Only at `chrome://extensions/shortcuts` | `commands.update()` from the extension | Settings: a button that opens Chrome's page; an inline editor in Firefox |
| Optional host permissions | Supported | `optional_host_permissions` since Firefox 128 | Minimum Firefox 128 |
| Core Web Vitals | LCP, CLS, INP | LCP and INP (`interactionId` since Firefox 144); no Layout Instability API, so no CLS | Firefox shows "CLS is not available in this browser" |
| Context menus | `contextMenus` | `menus` (`contextMenus` alias) | WXT's `browser` namespace |
| User-gesture APIs | `permissions.request()` needs a gesture | `permissions.request()` and `action.openPopup()` need user input, lost after an `await` | Call them synchronously in click handlers |

Minimum versions: Chrome 116 and Firefox 128 (`optional_host_permissions`).
Chrome 116 is a recent, widely deployed baseline; the spike checks that no
API above needs a newer one.

## 6. Optional SERP overlay

SEOquake's overlay annotates every results page automatically. SEOLens does not
by default.

- **Off by default.** Settings, "Annotate search results", off.
- **When turned on, mode 1 (default): on call.** On a results page, the icon or
  shortcut adds a small line under each result: position, title width in pixels
  against the limit, description length, URL depth. The quick view and the
  report list the same data as a table. `activeTab` is enough: no new
  permission.
- **Mode 2, opt-in: automatic.** The user picks the engines (Google, Bing,
  DuckDuckGo) and their country domains. SEOLens requests those origins only,
  then registers a content script for the results URLs with
  `scripting.registerContentScripts`. Turning it off unregisters the script and
  removes the permissions.
- **Local data only.** No fetch of the result pages, no third-party metric.
  Provider plugins may add columns later, under their own opt-in.
- **Fragile by nature.** Results page markup changes often. Each engine gets one
  small parser module; when it fails, the overlay stays hidden and the report
  says "SEOLens could not read this results page".

## 7. Provider plugins, later

Semrush, Ahrefs, Moz and field data (CrUX) are out of v1. The design leaves one
place for them: a "Third-party metrics" section in Settings and a line at the
foot of the report's sidebar, empty and off until a plugin is enabled.

The contract, as a sketch (types only, not code to scaffold now):

```ts
interface ProviderPlugin {
  id: string;                 // "semrush"
  name: string;               // "Semrush"
  origins: string[];          // API origins, requested when the plugin is enabled
  settings: SettingField[];   // the user's own API key, a region
  metrics(url: string, ctx: ProviderContext): Promise<ProviderMetric[]>;
}
```

- **Opt-in twice.** Enabling a plugin requests its API origin; each fetch is a
  click ("Fetch Semrush metrics"), because it spends the user's quota.
- **Keys stay local.** `storage.local`, never `storage.sync`, never exported.
- **Kept apart.** Provider numbers carry their source, are never mixed into
  SEOLens's own tests, and appear in exports under their own heading.
- **Bundled, not downloaded.** Manifest V3 forbids remote code, so plugins ship
  inside the extension, one folder each (`src/providers/<id>/`), off by default.

## 8. To verify in the first build spike

1. The report tab calling `scripting.executeScript` on the page's tab with the
   grant from the icon, while the report tab is the active one, in Chrome and
   Firefox current versions.
2. How long the `activeTab` grant lasts after a same-origin navigation.
3. Firefox content-script fetches to the page origin under a strict page CSP.
4. Whether PerformanceObserver in the isolated world sees the page's entries,
   or the CWV collector needs `world: "MAIN"` (Chrome 102+, Firefox 128+).
5. No install warning for the manifest above, on packed builds.
6. The analysis finishing when the popup closes before the snapshot arrives
   (the background does the work), and `tabs.onUpdated` reporting `status`
   without the `tabs` permission in both browsers.

Results from the first build (version 0.1, 2026-12-02), driven over the
DevTools protocol in Chromium 151 and WebDriver BiDi in Firefox 158:

- Point 1: in Chromium, with the grant from a toolbar click, the report tab
  ran `executeScript` on the page's tab while it was the active tab: link
  highlighting, and the live Core Web Vitals every 2 s. Firefox was tested with
  a test copy that declares `host_permissions`, because BiDi cannot click the
  toolbar button; the `activeTab` path in Firefox is still to check by hand.
- Point 4: the isolated world is not used for metrics; `perf.js` runs with
  `world: "MAIN"` and returned LCP, CLS and TTFB in both browsers (Firefox has
  no CLS).
- Point 6: in Chromium, `tabs.onUpdated` reported `status: "loading"` without
  the `tabs` permission (the report showed "This page has changed"), and
  `tabs.onRemoved` dropped the stored report.
- Points 2, 3 and 5, and the popup closing early, are not checked yet.
  For point 3, same-origin content-script fetches worked in Firefox 158 on a
  local site without a CSP.
- Restricted pages (`chrome://version`) show the quick view's explanation, and
  the "Full report" toolbar setting opens the report without the popup. A
  "Full report" click on a restricted page set the "!" badge and its tooltip
  on that tab only.
- Redirects to another origin, on a local two-site fixture: the `robots.txt`
  of site A redirected to site B, and so did an internal link. In both
  browsers, site B logged no request, and the report showed "Redirected to
  another origin". Before the fix, Chromium sent both requests to site B.

Sources for the reported behaviours:
[action API](https://developer.chrome.com/docs/extensions/reference/api/action),
[activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab),
[tabs API and its permission](https://developer.chrome.com/docs/extensions/reference/api/tabs),
[Firefox user actions](https://developer.mozilla.org/docs/Mozilla/Add-ons/WebExtensions/User_actions),
[optional_host_permissions in Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/optional_permissions),
[Firefox 144 ships interactionId](https://blog.mozilla.org/performance/2025/10/15/firefox-144-ships-interactionid-for-inp/),
[LCP and INP Baseline](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available).
