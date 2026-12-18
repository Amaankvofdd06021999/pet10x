#!/bin/sh
# Rebuilds public/site/hero-scene from this folder. Only needed after changing
# the scene. three and esbuild go in a temporary folder, not the app's
# dependencies, because the site ships the built file.
set -e
here=$(cd "$(dirname "$0")" && pwd)
out="$here/../../public/site/hero-scene"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat "$here/adapter.js" "$here/scene.js" > "$tmp/entry.js"
(cd "$tmp" && npm init -y >/dev/null && npm install --silent three@0.187.0 esbuild@0.27.2 &&
  npx esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=scene.js)
mkdir -p "$out"
cp "$tmp/scene.js" "$here/index.html" "$out/"
