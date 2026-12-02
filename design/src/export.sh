#!/usr/bin/env sh
# Export every screen of design/seolens.figcraft to design/exports/.
# Report pages and browser scenes at 1x (they are 1440 and 1280 px wide), the quick view and the brand sheet at 2x.
# Run from the repository root. Set FIGCRAFT if figcraft-cli is not on PATH.
set -eu

FIGCRAFT="${FIGCRAFT:-figcraft-cli}"
FILE=design/seolens.figcraft
OUT=design/exports
mkdir -p "$OUT"

slug() { printf '%s' "$1" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9][^a-z0-9]*/-/g; s/^-//; s/-$//'; }

export_node() { # node name, scale
  file="$OUT/$(slug "$1").png"
  "$FIGCRAFT" export "$FILE" --node "$1" --out "$file" --scale "$2" >/dev/null
  echo "$file"
}

for mode in Light Dark; do
  for page in "Overview" "Audit" "Indexability" "Raw HTML vs rendered" "hreflang" "AI crawlers and llms.txt" \
    "Title and description" "Headings" "Structured data" "Links" "Core Web Vitals" "Readability" "Text contrast" \
    "SERP preview" "Settings" "Export"; do
    export_node "$mode / $page" 1
  done
  export_node "$mode / Quick view" 2
done
export_node "Light / Overview at 1024 px" 1
for scene in "Quick view on the page" "Full report in its own tab" "Link highlighting"; do
  export_node "$scene" 1
done
export_node "Brand" 2
