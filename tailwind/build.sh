#!/usr/bin/env sh
# Builds privacy.css from the classes used in privacy.html and terms.html. Run from anywhere:
#   sh tailwind/build.sh
# Needs Node (npx). The Tailwind version is pinned so a rebuild on another machine or in CI
# gives byte-identical output; the css-up-to-date workflow relies on that.
# Only the privacy and terms pages use Tailwind. The two entry pages (index.html, en/index.html) use the
# hand-written entry.css, which has no build step.
set -e
cd "$(dirname "$0")/.."
TW="npx --yes tailwindcss@3.4.17"
$TW -c tailwind/privacy.config.js -i tailwind/input.css -o privacy.css --minify
