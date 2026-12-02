# Credits

Third-party assets used by SEOLens. The extension ships the two Atkinson
fonts (`public/fonts/`, with the licence in `public/fonts/OFL.txt`), the Lucide
icons it uses (`src/assets/icons/`, with `src/assets/icons/LICENSE`) and the
code libraries below. The report lists the same credits on its Settings page.
The icon sources for the mockups are in `design/src/icons/`; Literata appears
only as rendered text in the PNGs in `design/exports/`.

## Fonts

| Font | Used for | Authors | Source | License |
|---|---|---|---|---|
| Atkinson Hyperlegible Next | All SEOLens interface text | The Atkinson Hyperlegible Next Project Authors. Braille Institute, designed by Applied Design Works and Letters from Sweden (Elliott Scott, Megan Eiswerth, Linus Boman, Theodore Petrosky) | https://github.com/googlefonts/atkinson-hyperlegible-next, https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next | SIL Open Font License 1.1 |
| Atkinson Hyperlegible Mono | Code, robots.txt and JSON excerpts | The Atkinson Hyperlegible Mono Project Authors. Braille Institute, designed by Applied Design Works and Letters from Sweden | https://github.com/googlefonts/atkinson-hyperlegible-next-mono, https://fonts.google.com/specimen/Atkinson+Hyperlegible+Mono | SIL Open Font License 1.1 |
| Literata | The sample website in the mockups only, never SEOLens itself | The Literata Project Authors. TypeTogether (Veronika Burian, José Scaglione; Greek by Irene Vlachou; Cyrillic by Vera Evstafieva), for Google | https://github.com/googlefonts/literata, https://fonts.google.com/specimen/Literata | SIL Open Font License 1.1 |

Authors and licenses were read from the name tables of the font files
(version 2.001 for both Atkinson families, 3.103 for Literata).

## Icons

| Asset | Authors | Source | License |
|---|---|---|---|
| Lucide icons: 41 SVGs in `design/src/icons/` for the mockups, 31 of them in `src/assets/icons/` for the extension | Lucide Icons and Contributors | https://lucide.dev, https://github.com/lucide-icons/lucide | ISC License |
| Icons Lucide derived from Feather (among those used: check, chevron-down, chevron-left, chevron-right, clock, download, external-link, info, link, lock, monitor, plus, search, smartphone, trash, x) | Cole Bemis | https://github.com/feathericons/feather | MIT License |

The full license text, with the list of Feather-derived icons, is in
`design/src/icons/LICENSE`. `triangle-alert.svg` is Lucide's
`triangle-exclamation-point.svg` saved under its older name.

## Code bundled in the extension

| Library | Used for | Authors | Source | License |
|---|---|---|---|---|
| Svelte 5 | The report and quick view interface (its runtime is compiled into the pages) | Svelte Contributors | https://github.com/sveltejs/svelte | MIT License |
| WXT and @wxt-dev/browser | The extension framework and the `browser` namespace shared by Chrome and Firefox | Aaron Klinker | https://github.com/wxt-dev/wxt | MIT License |

Development tools that are not shipped (TypeScript, Vite, svelte-check,
linkedom for DOM tests) keep their own licences in `node_modules`.

## SEOLens's own assets

The provisional logo (a lens ring crossed by a highlighter stroke), the colour
palette and every screen were drawn for this project.
