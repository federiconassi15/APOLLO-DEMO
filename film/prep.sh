#!/bin/bash
set -eu
mkdir -p work/{roll,shots}
for f in film/footage/*.mp4; do
 name=$(basename "$f" .mp4)
 ffmpeg -threads 2 -loglevel error -y -i "$f" -vf fps=24 -q:v 1 -start_number 0 "work/roll/$name-%03d.jpg"
done
