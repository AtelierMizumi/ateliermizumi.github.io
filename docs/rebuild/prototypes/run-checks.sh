#!/usr/bin/env bash
# Runs the checks embedded in a prototype page with headless Chrome and prints the report.
# Needs network for the Barlow Condensed stylesheet (Google Fonts).
# Usage: prototypes/run-checks.sh [motion-storyboard.html | section-wireframes.html]
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROFILE="$(mktemp -d)"; trap 'rm -rf "$PROFILE"' EXIT
google-chrome-stable --headless=new --disable-gpu --no-sandbox --user-data-dir="$PROFILE" --window-size=1500,4300 \
  --virtual-time-budget=10000 --dump-dom "file://$HERE/${1:-motion-storyboard.html}" 2>/dev/null \
 | python3 -I -c "
import sys,re,html
t=sys.stdin.read(); m=re.search(r'<pre id=\"report\">(.*?)</pre>',t,re.S)
out=html.unescape(m.group(1)) if m else 'NO REPORT'
print(out); sys.exit(0 if out.startswith('CHECKS') and 'all passed' in out else 1)"
