#!/usr/bin/env bash
# Usage: ELEVEN_KEY_FILE=/path/to/key tools/elevenlabs-sfx.sh tools/sfx-prompts.tsv
# Each line: name<TAB>seconds<TAB>prompt. Skips sounds that already exist, so reruns never pay twice.
set -euo pipefail
out=audio-src; mkdir -p "$out"
while IFS=$'\t' read -r name secs prompt; do
  [[ -z "$name" || -s "$out/$name.mp3" ]] && continue
  body=$(python3 -I -c 'import json,sys; print(json.dumps({"text":sys.argv[2],"duration_seconds":float(sys.argv[1]),"prompt_influence":0.45}))' "$secs" "$prompt")
  code=$(printf 'header = "xi-api-key: %s"' "$(tr -d '\n\r ' < "$ELEVEN_KEY_FILE")" |
    curl -s -K - -o "$out/$name.tmp" -D "$out/$name.hdr" -w '%{http_code}' -H 'content-type: application/json' \
      -d "$body" 'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128')
  if [[ "$code" == 200 ]]; then mv "$out/$name.tmp" "$out/$name.mp3"; echo "ok $name $(grep -i 'character-cost' "$out/$name.hdr" | tr -d '\r')"
  else echo "FAIL $name $code $(head -c 300 "$out/$name.tmp")"; rm -f "$out/$name.tmp"; [[ "$code" == 401 || "$code" == 402 ]] && exit 1; fi
  rm -f "$out/$name.hdr"
done < "$1"
