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
| Toolbar icon | Clicks the SEOLens icon | The side panel, on the summary | A full analysis of the current tab |
| Keyboard shortcut | Presses `Alt+Shift+S` (proposed default) | Same as the icon | Same as the icon |
| Context menu, on the page | Right-click, "Inspect this page with SEOLens" | Same as the icon | Same as the icon |
| Context menu, on a link | Right-click a link, "Inspect this link" | The Links view, scrolled to that link | A full analysis, then the link is selected |
| Context menu, on selected text | "Check readability of the selection" | The Page quality view | Readability of the selected text only, read from the menu event (no injection) |
| Second shortcut (no default key) | Set by the user | Nothing new | Toggles link highlighting on the page |
| Buttons inside the panel | "Analyse again", "Show on page" | Stays in the panel | Works while the tab's temporary grant is valid (see section 3) |

Implementation notes:

- The action has no `default_popup`. `action.onClicked` fires, and its handler
  calls `sidePanel.open()` (Chrome) or `sidebarAction.open()` (Firefox) as its
  very first statement, before any `await`. Both browsers refuse to open the
  panel outside a user gesture, and Firefox loses the gesture after the first
  `await`.
- `commands.onCommand` and `contextMenus.onClicked` follow the same pattern:
  open the panel first, then start the analysis.
- Chrome allows at most four suggested shortcuts per extension. SEOLens
  suggests one and leaves the highlighting toggle unbound.
- `Alt+Shift+S` is a proposal: check it against browser and OS shortcuts on
  Windows, macOS and Linux before release.

## 2. Where results live

| | Popup | Side panel | In-page overlay |
|---|---|---|---|
| Stays open while the user clicks the page | No, it closes | Yes | Yes |
| Room for detail views | Up to 800 x 600 | Full height, resizable width | Competes with the page |
| Touches the page being analysed | No | No | Yes: adds DOM, CSS and layout work |
| Works with the page's CSS and CSP | Not concerned | Not concerned | Must be isolated |
| Survives switching tabs | No | Yes, follows the active tab | Per tab |

**Recommendation: the side panel** (Chrome `side_panel`, Firefox
`sidebar_action`), opened by every entry point.

- **INP needs the user to interact with the page** while the panel shows the
  live value. A popup closes on the first click, so it cannot measure INP.
- **Link highlighting and "show on page" need the page and the results side by
  side.** The user scrolls the page, picks a link in the list, sees it marked.
- **An overlay would change what it measures.** Injected UI adds layout shifts,
  DOM nodes and text to the page that the checks then read.
- **One panel, many tabs.** The panel follows the active tab and shows its
  result, or an idle state if that tab was never analysed.

No popup is shipped. The panel is global (one per window in both browsers) and
reads the result of the tab in view.

**The in-page layer** exists only for things that must sit on the page: link
highlighting, contrast failures and heading outlines ("Show on page"). Rules:

- Injected only after a click in the panel, removed on `Esc`, on the panel's
  toggle, when the panel closes or when the tab navigates.
- One host element with a closed Shadow DOM, `position: fixed`,
  `pointer-events: none`, so the page's CSS cannot reach it and clicks go
  through.
- Marks are boxes drawn from `getBoundingClientRect()`, redrawn on scroll and
  resize. Page elements are never wrapped or restyled, so the page layout does
  not move.
- A small banner at the top of the page says what is shown and how to stop it.

## 3. Permissions

### Manifest

| Permission | Why | Install warning |
|---|---|---|
| `activeTab` | Temporary access to the tab the user called SEOLens on | None |
| `scripting` | Injects the collectors into that tab on demand | None on its own |
| `storage` | Per-tab results (`storage.session`) and settings (`storage.sync`) | None |
| `contextMenus` | The three right-click items | None |
| `sidePanel` | Chrome only; Firefox uses the `sidebar_action` key | None |
| `optional_host_permissions: ["https://*/*", "http://*/*"]` | Declared, never granted at install; requested one origin at a time | None at install |

No `host_permissions`, no `<all_urls>`, no `tabs`, no `webRequest`, no
`downloads`, no `clipboardWrite`. Expected result: the install dialog shows no
warning (*verify* on a packed build in both browsers).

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

**Side panel buttons do not grant `activeTab`** in Chrome, according to
developer reports (Chrome 118, *verify* on the current version). Firefox lists
the browser action, menus and shortcuts as user actions, not clicks in the
sidebar. Consequences:

- "Analyse again" in the panel works on the same tab while the grant from the
  last icon click, shortcut or menu item is still valid.
- After the tab navigates or the user switches to another tab, the panel shows
  an idle state: "Press `Alt+Shift+S` or click the SEOLens icon".
- The idle state offers "Allow on this site": an optional host permission for
  that one origin, after which the panel's own button can analyse it.

### When a check needs more

Some checks need another origin:

- `robots.txt` redirected to another host (`http` to `https`, apex to `www`);
- hreflang alternates on another origin (reciprocity check);
- a sitemap or `llms.txt` served from another host;
- "Check status codes" on external links;
- the automatic SERP overlay (section 6) and provider plugins (section 7).

The check does not fail silently. It shows a card in its own view:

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

## 4. From a call to a result

```mermaid
sequenceDiagram
    actor U as User
    participant B as Browser
    participant BG as Background
    participant P as Side panel
    participant T as Tab (collector)
    participant S as storage.session

    U->>B: Icon, shortcut or menu item
    B->>BG: onClicked / onCommand (activeTab granted)
    BG->>P: sidePanel.open() first, in the gesture
    BG->>T: scripting.executeScript(collect)
    T->>T: Read DOM, meta, links, JSON-LD, headings
    T->>T: Same-origin fetch: raw HTML, robots.txt, llms.txt
    T->>T: PerformanceObserver (buffered LCP, CLS)
    T-->>BG: PageSnapshot
    BG->>S: tab:42 = snapshot + url + time
    S-->>P: storage.onChanged
    P->>P: Run every check on the snapshot
    P-->>U: Summary, scores per category
    U->>P: Opens Core Web Vitals
    P->>T: Keep observing (port), INP after interactions
    T-->>P: Live LCP, CLS, INP updates
```

- **Collect in the page, analyse in the panel.** The injected code only reads
  and returns plain data. The checks are pure functions over that snapshot, run
  in the panel, one module per check. They can be tested without a browser.
- **The background keeps no state.** A Chrome service worker or a Firefox event
  page can stop at any time. It routes gestures and writes snapshots.
- **Live Core Web Vitals** use a second, small collector that stays in the tab
  only while the Core Web Vitals view is open, connected by a
  `runtime.connect` port. It stops when the port closes or the tab navigates.
  LCP and CLS come from buffered entries, so a late call still sees them. INP
  needs interactions after the call, and the view says so.

### What is kept, and for how long

| Data | Where | Lifetime |
|---|---|---|
| Snapshot and results of a tab | `storage.session`, key `tab:<id>` | Until the tab navigates (marked stale, then replaced by the next analysis) or closes (`tabs.onRemoved` deletes it) |
| Raw HTML of the page | Panel memory only | While the view that needs it is open |
| `robots.txt`, `llms.txt`, `llms-full.txt` per origin | `storage.session`, key `origin:<origin>` | 15 minutes; "Analyse again" bypasses it |
| Cross-origin hreflang responses | Panel memory | One analysis |
| Settings | `storage.sync` | Until changed |
| Granted origins | The browser (`permissions.getAll()`) | Until removed; not copied by SEOLens |

`storage.session` is cleared when the browser restarts and holds about 10 MB in
Chrome. Snapshots keep derived facts (counts, lists, short excerpts), not whole
documents.

## 5. Chrome and Firefox differences that matter

| Topic | Chrome | Firefox | SEOLens |
|---|---|---|---|
| Panel | `side_panel` key, `sidePanel.open()` (Chrome 116+) | `sidebar_action` key, `sidebarAction.open()` | WXT's `sidepanel` entrypoint writes both keys; `open()` is the first call in each handler |
| Panel scope | Per tab or global | One per window | Global, follows the active tab |
| Background | Service worker | Event page (`background.scripts`) | No state in the background |
| Changing the shortcut | Only at `chrome://extensions/shortcuts` | `commands.update()` from the extension | Settings: a button that opens Chrome's page; an inline editor in Firefox |
| Optional host permissions | Supported | `optional_host_permissions` since Firefox 128 | Minimum Firefox 128 |
| Core Web Vitals | LCP, CLS, INP | LCP and INP (`interactionId` since Firefox 144); no Layout Instability API, so no CLS | Firefox shows "CLS is not available in this browser" |
| Context menus | `contextMenus` | `menus` (`contextMenus` alias) | WXT's `browser` namespace |
| User-gesture APIs | `sidePanel.open()` needs a gesture | `sidebarAction.open()` and `permissions.request()` need user input, lost after an `await` | Call them synchronously in handlers |

Minimum versions: Chrome 116, Firefox 128.

## 6. Optional SERP overlay

SEOquake's overlay annotates every results page automatically. SEOLens does not
by default.

- **Off by default.** Settings, "Annotate search results", off.
- **When turned on, mode 1 (default): on call.** On a results page, the icon or
  shortcut adds a small line under each result: position, title width in pixels
  against the limit, description length, URL depth. The panel lists the same
  data as a table. `activeTab` is enough: no new permission.
- **Mode 2, opt-in: automatic.** The user picks the engines (Google, Bing,
  DuckDuckGo) and their country domains. SEOLens requests those origins only,
  then registers a content script for the results URLs with
  `scripting.registerContentScripts`. Turning it off unregisters the script and
  removes the permissions.
- **Local data only.** No fetch of the result pages, no third-party metric.
  Provider plugins may add columns later, under their own opt-in.
- **Fragile by nature.** Results page markup changes often. Each engine gets one
  small parser module; when it fails, the overlay stays hidden and the panel
  says "SEOLens could not read this results page".

## 7. Provider plugins, later

Semrush, Ahrefs, Moz and field data (CrUX) are out of v1. The design leaves one
place for them: a "Third-party metrics" section in Settings and in the summary,
empty and off until a plugin is enabled.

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
  SEOLens's local scores, and appear in exports under their own heading.
- **Bundled, not downloaded.** Manifest V3 forbids remote code, so plugins ship
  inside the extension, one folder each (`src/providers/<id>/`), off by default.

## 8. To verify in the first build spike

1. `activeTab` and clicks inside the side panel, Chrome and Firefox current
   versions.
2. How long the `activeTab` grant lasts after a same-origin navigation.
3. Firefox content-script fetches to the page origin under a strict page CSP.
4. Whether PerformanceObserver in the isolated world sees the page's entries,
   or the CWV collector needs `world: "MAIN"` (Chrome 102+, Firefox 128+).
5. No install warning for the manifest above, on packed builds.
6. Gesture survival from `contextMenus.onClicked` to `sidePanel.open()` (one
   report says it failed and needed a workaround).

Sources for the reported behaviours:
[sidePanel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel),
[activeTab and the side panel](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/DET2SXCFnDg),
[sidePanel.open and context menus](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/d5ky9SiZlqQ),
[Firefox user actions](https://developer.mozilla.org/docs/Mozilla/Add-ons/WebExtensions/User_actions),
[optional_host_permissions in Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/optional_permissions),
[Firefox 144 ships interactionId](https://blog.mozilla.org/performance/2025/10/15/firefox-144-ships-interactionid-for-inp/),
[LCP and INP Baseline](https://web.dev/blog/lcp-and-inp-are-now-baseline-newly-available).
