#!/bin/bash
# Linux: runs the app tests in 4 shards, each with its own virtual screen, so windows and mouse never mix.
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d); pids=()
for i in 1 2 3 4; do
  xvfb-run -a -s "-screen 0 1280x800x24" npx playwright test --trace off --workers=1 --shard=$i/4 --output "test-results/$i" "$@" > "$out/$i" 2>&1 & pids+=($!)
  sleep 0.3
done
bad=0; for p in "${pids[@]}"; do wait "$p" || bad=1; done
grep -hvE '^\s*(✓|$)' "$out"/*; rm -r "$out"; exit $bad
