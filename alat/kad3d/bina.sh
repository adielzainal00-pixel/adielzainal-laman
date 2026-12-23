#!/usr/bin/env bash
# Bina aset/kad3d.js daripada kad3d.src.js (three.js dibungkus sekali, tiada CDN).
# Dijalankan di laptop sahaja bila sumber berubah; hasilnya di-commit. Actions hanya salin aset/.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install --no-save --no-package-lock --silent three@0.178.0 esbuild@0.28.2
npx esbuild kad3d.src.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile=../../aset/kad3d.js
