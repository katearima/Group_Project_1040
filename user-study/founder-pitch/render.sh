#!/bin/sh
# Re-renders the three Leftover pitch slides from source/slides.html into 1600 x 900 PNGs.
# Needs Google Chrome. Run from anywhere: sh user-study/founder-pitch/render.sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
tmp="$(mktemp -d)"
n=1
for name in 1-problem 2-prototype 3-traction; do
  # Show only slide n: drop the "show all" class and mark that slide as the one on screen.
  sed -e 's/<body class="all">/<body>/' -e "s/<section class=\"slide\" id=\"s$n\">/<section class=\"slide on\" id=\"s$n\">/" \
    "$here/source/slides.html" > "$tmp/slide.html"
  rm -f "$here/leftover-slide-$name.png"
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1600,900 --screenshot="$here/leftover-slide-$name.png" "file://$tmp/slide.html" 2>/dev/null
  n=$((n + 1))
done
rm -rf "$tmp"
ls -l "$here"/*.png
