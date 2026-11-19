#!/usr/bin/env bash
# Baixa as bandeiras dos 27 estados (Wikimedia Commons, via Wikidata P41) e gera:
#   bandeiras/<uf>.svg  — 12px de altura, para a etiqueta no editor
#   bandeiras/<uf>.png  — 64px de altura, para o hover
# Requer: curl e rsvg-convert (brew install librsvg).
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
DESTINO="$RAIZ/bandeiras"
ORIGINAIS="$(mktemp -d)"
trap 'rm -rf "$ORIGINAIS"' EXIT
UA="BrasucaFlagFetcher/0.1 (vscode extension build script)"

QUERY='SELECT ?iso ?flag WHERE { ?item wdt:P300 ?iso; wdt:P41 ?flag. FILTER(STRSTARTS(?iso,"BR-")) } ORDER BY ?iso'

mkdir -p "$DESTINO"
curl -sfG -A "$UA" -H "Accept: text/csv" --data-urlencode "query=$QUERY" https://query.wikidata.org/sparql \
  | tr -d '\r' \
  | tail -n +2 \
  | while IFS=, read -r iso url; do
      uf="$(echo "${iso#BR-}" | tr '[:upper:]' '[:lower:]')"
      url="${url/http:/https:}"
      echo "→ $uf"
      curl -sfL -A "$UA" "$url" -o "$ORIGINAIS/$uf.svg"
      # Etiqueta: SVG de 12px de altura embutindo um PNG 2× (nítido em Retina e leve,
      # mesmo para bandeiras com brasão cheio de detalhes).
      rsvg-convert -f png -h 24 "$ORIGINAIS/$uf.svg" -o "$ORIGINAIS/$uf-24.png"
      largura2x="$(file "$ORIGINAIS/$uf-24.png" | sed -E 's/.* ([0-9]+) x [0-9]+.*/\1/')"
      largura=$(( (largura2x + 1) / 2 ))
      printf '<svg xmlns="http://www.w3.org/2000/svg" width="%s" height="12"><image width="%s" height="12" href="data:image/png;base64,%s"/></svg>\n' \
        "$largura" "$largura" "$(base64 < "$ORIGINAIS/$uf-24.png" | tr -d '\n')" > "$DESTINO/$uf.svg"
      rsvg-convert -f png -h 64 "$ORIGINAIS/$uf.svg" -o "$DESTINO/$uf.png"
      sleep 0.5
    done

echo "Pronto: $(ls "$DESTINO"/*.png | wc -l | tr -d ' ') bandeiras em $DESTINO"
