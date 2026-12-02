"""Sample data for the mockups: one fictional page, analysed once.

The sample site uses the reserved `.example` domain. Every screen reads its
figures from here, so the sidebar, the section pages, the audit, the overview,
the export and the quick view always agree.

The report is organised like the sidebar: categories, then sections. Each
section is a series of tests. A test fails, can be improved, is not checked
(it needs access to another site), is for information only, or passes.
"""

from __future__ import annotations

from dataclasses import dataclass

HOST = "www.brewlab.example"
URL = f"{HOST}/guides/cold-brew"
PAGE_TITLE = "Cold brew at home: the 12-hour method"
TITLE = f"{PAGE_TITLE} | Brewlab"
DESCRIPTION = ("Learn how to make smooth cold brew coffee at home with our 12-hour method: the right grind, "
               "the best ratio, filtering tips and how long it keeps in the fridge.")
LONGEST_SENTENCE = ("Once the 12 hours are up, pour the coffee through a paper filter set in a sieve, and wait "
                    "until it stops dripping before you press the grounds.")

ROBOTS = ["User-agent: *", "Disallow: /cart/", "", "User-agent: GPTBot", "Disallow: /", "",
          "User-agent: ClaudeBot", "Allow: /", "", "User-agent: Google-Extended", "Disallow: /", "",
          "User-agent: CCBot", "Disallow: /"]

BOTS = [("GPTBot", "OpenAI", True, "Line 5: Disallow: /"),
        ("OAI-SearchBot", "OpenAI", False, "No group of its own, follows *"),
        ("ClaudeBot", "Anthropic", False, "Line 8: Allow: /"),
        ("Google-Extended", "Google", True, "Line 11: Disallow: /"),
        ("PerplexityBot", "Perplexity", False, "No group of its own, follows *"),
        ("CCBot", "Common Crawl", True, "Line 14: Disallow: /")]


# --- Contrast (WCAG 2.2) ------------------------------------------------------------------------

def _lum(h: str) -> float:
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def ratio(a: str, b: str) -> float:
    hi, lo = sorted((_lum(a), _lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def r1(a: str, b: str) -> str:
    """A contrast ratio as the report writes it, rounded down so 4.47 never shows as 4.5."""
    return f"{int(ratio(a, b) * 10) / 10:.1f}:1"


# --- Tests --------------------------------------------------------------------------------------

@dataclass(frozen=True)
class Test:
    status: str                 # fail, warn (to improve), lock (not checked), info, pass
    title: str                  # what SEOLens found, as a sentence
    measure: str | None = None  # the figure behind the result
    says: str | None = None     # why it matters (open rows only)
    found: str | None = None    # the value or code found on the page
    mono: bool = False          # `found` is code
    fix: str | None = None      # how to fix it (fail) or a tip (warn)
    actions: tuple[str, ...] = ()


CATEGORIES = [
    ("Crawling and indexing", ["Indexability", "Raw HTML vs rendered", "hreflang", "AI crawlers and llms.txt"]),
    ("Content", ["Title and description", "Headings", "Structured data", "Links"]),
    ("Performance", ["Core Web Vitals"]),
    ("Page quality", ["Readability", "Text contrast"]),
]
SECTIONS = [s for _, sections in CATEGORIES for s in sections]
PAGE_QUALITY = {"Readability", "Text contrast"}  # how easy the page is to read; not ranking factors

SAME = "Same before and after JavaScript"

TESTS: dict[str, list[Test]] = {
    "Indexability": [
        Test("pass", "Returns HTTP 200", found="200 OK, no redirect"),
        Test("pass", "Robots meta allows indexing", found="index, follow", mono=True),
        Test("pass", "No X-Robots-Tag header", found="Nothing in the headers overrides the robots meta"),
        Test("pass", "Canonical points to this page", found=f"https://{URL}", mono=True),
        Test("pass", "robots.txt allows Googlebot", found="Only /cart/ is blocked, for every crawler"),
        Test("pass", "Language is declared", found='<html lang="en">', mono=True),
    ],
    "Raw HTML vs rendered": [
        Test("fail", "Meta description only after JavaScript", "Missing in raw HTML",
             "Crawlers that don't run JavaScript see no description, and may write their own from the page text.",
             '<meta name="description" content="Learn how to make smooth cold brew…">', mono=True,
             fix="Put the meta tag in the HTML the server sends. With a framework, render the head on the server."),
        Test("warn", "Main text added by JavaScript", "412 vs 1,284 words",
             "Two thirds of the words appear only after JavaScript runs. Google renders pages, but later and "
             "not always.",
             fix="Render the article text on the server, or pre-render this page."),
        Test("warn", "Internal links added by JavaScript", "12 vs 47 links",
             "35 links to other guides appear only after JavaScript runs, so crawlers may find those guides later.",
             fix="Put the related guides in the HTML the server sends."),
        Test("warn", "Article JSON-LD added by JavaScript", "1 vs 2 blocks",
             "app.js adds the Article block. Google reads it after rendering; other tools may not.",
             fix="Print the Article block in the HTML, next to BreadcrumbList."),
        Test("pass", "Title is in the raw HTML", found=SAME),
        Test("pass", "Canonical is in the raw HTML", found=SAME),
        Test("pass", "Robots meta is in the raw HTML", found=SAME),
        Test("pass", "H1 is in the raw HTML", found=SAME),
    ],
    "hreflang": [
        Test("fail", "es-MX alternate returns 404", "HTTP 404",
             "Search engines ignore alternates that don't load. Visitors in Mexico may land on the English page.",
             f"https://{HOST}/mx/guias/cold-brew", mono=True,
             fix="Fix the Mexican page, or remove its hreflang tag from every page in the set."),
        Test("lock", "de alternate not checked", "Needs permission",
             "To see whether it links back, SEOLens needs to read de.brewlab.example. Your browser asks you "
             "first, and you can remove the access in Settings.",
             "https://de.brewlab.example/anleitungen/cold-brew", mono=True,
             actions=("Allow de.brewlab.example", "Skip")),
        Test("pass", "fr alternate links back", found="200, with a tag back to this page"),
        Test("pass", "This page lists itself", found='hreflang="en"', mono=True),
        Test("pass", "x-default is set", found="Points to this page"),
        Test("pass", "Language codes are valid", found="en, fr, de, es-MX, x-default"),
    ],
    "AI crawlers and llms.txt": [
        Test("info", "3 of 6 AI crawlers are blocked", found="GPTBot, Google-Extended, CCBot"),
        Test("info", "3 of 6 AI crawlers are allowed", found="ClaudeBot by name, 2 more through *"),
        Test("info", "No llms-full.txt", found="Optional"),
        Test("pass", "llms.txt found", "2.4 kB", found="A title, a summary and 14 links in 3 sections"),
    ],
    "Title and description": [
        Test("warn", "Meta description gets cut", "1,012 of 920 px",
             "Desktop results show about 920 px of description, so the last 14 characters will be cut.",
             DESCRIPTION, fix="Aim for about 150 characters. Try versions on the SERP preview page.",
             actions=("Open SERP preview",)),
        Test("pass", "Title fits", "412 of 580 px", found=TITLE),
        Test("pass", "One title tag", found="No duplicate in the head"),
    ],
    "Headings": [
        Test("warn", "A heading level is skipped", "H2, then H4",
             "“Straining” is an H4 right after an H2. Screen reader users move around the page with this outline.",
             fix="Make “Straining” an H3.", actions=("Show on page",)),
        Test("pass", "One H1", found=PAGE_TITLE),
        Test("pass", "No empty headings", found="8 headings, all with text"),
    ],
    "Structured data": [
        Test("warn", "Article has no dateModified", "Recommended",
             "Google uses it to show when the guide was last updated.",
             fix='Add "dateModified": "2026-11-20" to the Article block.', actions=("Copy JSON-LD",)),
        Test("pass", "JSON-LD is valid", "2 blocks", found="Article, BreadcrumbList"),
        Test("pass", "Article has its required fields", found="headline, image, datePublished, author"),
        Test("pass", "Breadcrumb matches the page", found="Home › Guides › Cold brew"),
    ],
    "Links": [
        Test("warn", "An internal link redirects", "HTTP 301",
             "“Grind size chart” goes through a redirect. Each one costs a request, for visitors and crawlers.",
             "/guides/grind-size → /guides/grind-size-chart", mono=True,
             fix="Link straight to /guides/grind-size-chart.", actions=("Show on page",)),
        Test("lock", "External links not checked", "17 links",
             "Checking where they lead means reading 9 other sites. Your browser asks you first.",
             actions=("Check status codes", "Skip")),
        Test("pass", "Internal links work", found="46 of 47 return 200"),
        Test("pass", "rel values are valid", found="9 links with nofollow, sponsored or ugc"),
        Test("pass", "Every link has text", found="64 of 64"),
        Test("pass", "No javascript: links", found="All 64 use real URLs"),
    ],
    "Core Web Vitals": [
        Test("warn", "The layout shifts while loading", "CLS 0.18",
             "A newsletter banner appears 1.8 s after load and pushes the text down 96 px.",
             "div.newsletter-banner", mono=True,
             fix="Reserve its space in the layout, or show it over the content.", actions=("Show on page",)),
        Test("warn", "One interaction is slow", "INP 240 ms",
             "A click on “Add to my list” took 240 ms to show a change. Most of it was a long task in app.js.",
             "button.add-to-list", mono=True,
             fix="Split the long task, or defer the work that doesn't change the screen.",
             actions=("Show on page",)),
        Test("pass", "Largest element shows fast", "LCP 2.1 s", found='img.hero, with fetchpriority="high"'),
        Test("pass", "Server answers fast", "TTFB 380 ms", found="Under 800 ms"),
        Test("pass", "First content shows fast", "FCP 1.2 s", found="Under 1.8 s"),
    ],
    "Readability": [
        Test("warn", "Some sentences are long", "6 over 25 words",
             f"Long sentences are harder to follow, on a phone even more. The longest has "
             f"{len(LONGEST_SENTENCE.split())} words:",
             LONGEST_SENTENCE, fix="Split them in two. Four are in “The 12-hour method”.",
             actions=("Show on page",)),
        Test("pass", "Reading ease is good", "64", found="Flesch reading ease: plain English"),
        Test("pass", "Sentences are short on average", "17 words", found="Under 20 words"),
    ],
    "Text contrast": [
        Test("fail", "Body text contrast is too low", "2 colour pairs",
             "17 elements use grey text below 4.5:1, mostly captions and the footer.",
             f"#9AA3AD on #FFFFFF: {r1('#9AA3AD', '#FFFFFF')}.  #7C8794 on #F4F4F4: {r1('#7C8794', '#F4F4F4')}.",
             mono=True,
             fix=f"Use #646D78 for both greys: {r1('#646D78', '#F4F4F4')} on #F4F4F4, "
                 f"{r1('#646D78', '#FFFFFF')} on white.",
             actions=("Show on page",)),
        Test("fail", "Large text contrast is too low", "1 colour pair",
             "2 headings sit on the orange banner. Large text needs 3:1.",
             f"#FFFFFF on #F2A33A: {r1('#FFFFFF', '#F2A33A')}", mono=True,
             fix=f"Use dark text: #1A1A1A gives {r1('#1A1A1A', '#F2A33A')}. Or darken the orange.",
             actions=("Show on page",)),
        Test("pass", "Other colour pairs pass", "41 pairs", found="All other text reaches AA"),
    ],
}

assert list(TESTS) == SECTIONS, "TESTS must follow the sidebar order"


def all_tests() -> list[tuple[str, Test]]:
    """(section, test) in sidebar order."""
    return [(s, t) for s in SECTIONS for t in TESTS[s]]


def counts(tests: list[Test] | None = None) -> dict[str, int]:
    tests = tests if tests is not None else [t for _, t in all_tests()]
    return {k: sum(t.status == k for t in tests) for k in ("fail", "warn", "lock", "info", "pass")}


def problems() -> list[tuple[str, Test]]:
    """Failed, then to improve. Tests not checked are not problems yet."""
    return ([(s, t) for s, t in all_tests() if t.status == "fail"]
            + [(s, t) for s, t in all_tests() if t.status == "warn"])


def fix_first(k: int) -> list[tuple[str, Test]]:
    """Failures first, search before page quality, then one tip per section."""
    ranked = sorted(problems(), key=lambda st: (st[1].status != "fail", st[0] in PAGE_QUALITY))
    out: list[tuple[str, Test]] = []
    seen: set[str] = set()
    for section, t in ranked:
        if t.status == "warn" and section in seen:
            continue
        out.append((section, t))
        seen.add(section)
    return out[:k]


def section_status(section: str) -> str:
    found = {t.status for t in TESTS[section]}
    return next(s for s in ("fail", "warn", "lock", "info", "pass") if s in found)
