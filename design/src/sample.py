"""Sample data for the mockups: one fictional page, analysed once.

The sample site uses the reserved `.example` domain. Every screen reads its
figures from here, so the quick view and the report pages always agree.
"""

from __future__ import annotations

HOST = "www.brewlab.example"
URL = f"{HOST}/guides/cold-brew"
TITLE = "Cold brew at home: the 12-hour method | Brewlab"
DESCRIPTION = ("Learn how to make smooth cold brew coffee at home with our 12-hour method: the right grind, "
               "the best ratio, filtering tips and how long it keeps in the fridge.")

FIX_FIRST = [
    ("fail", "The meta description is added by JavaScript", "Raw HTML vs rendered"),
    ("fail", "The es-MX alternate returns 404", "hreflang"),
    ("warn", "The description is cut at about 920 px", "SERP preview"),
]

CATEGORIES = [  # status, name, score (None: no score), note
    ("warn", "Meta and headings", 72, "2 to check"),
    ("fail", "Raw HTML vs rendered", 58, "1 to fix"),
    ("warn", "Core Web Vitals", 74, "CLS 0.18"),
    ("warn", "JSON-LD", 80, "1 to check"),
    ("fail", "hreflang", 50, "1 to fix"),
    ("warn", "SERP preview", 70, "1 to check"),
    ("pass", "Links", 92, "64 links"),
    ("info", "AI crawlers and llms.txt", None, "3 blocked"),
]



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

