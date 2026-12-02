#!/usr/bin/env sh
# Export every screen of design/seolens.figcraft to design/exports/ at 2x.
# Run from the repository root. Set FIGCRAFT if figcraft-cli is not on PATH.
set -eu

FIGCRAFT="${FIGCRAFT:-figcraft-cli}"
FILE=design/seolens.figcraft
OUT=design/exports
mkdir -p "$OUT"

export_node() { # node name, file name
  "$FIGCRAFT" export "$FILE" --node "$1" --out "$OUT/$2.png" --scale 2 >/dev/null
  echo "$OUT/$2.png"
}

for mode in Light Dark; do
  for screen in "Summary" "Idle tab" "Meta and headings" "Raw HTML vs rendered" "Core Web Vitals" \
    "AI crawlers and llms.txt" "JSON-LD" "hreflang" "SERP preview" "Links" "Page quality" "Settings" \
    "Export" "Link highlighting"; do
    slug=$(printf '%s-%s' "$mode" "$screen" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9][^a-z0-9]*/-/g; s/-$//')
    export_node "$mode / $screen" "$slug"
  done
done
export_node "Light / Summary at 560 px" light-summary-560px
export_node "Brand" brand
