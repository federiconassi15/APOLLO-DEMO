#!/bin/bash
set -euo pipefail
mkdir -p delivery site/assets work
if ! test -f work/score.wav;then python3 film/score.py;fi
if ! test -f work/master-picture.mp4;then bash film/picture.sh;fi
ffmpeg -v error -y -i work/master-picture.mp4 -i work/score.wav -c:v copy -c:a aac -b:a 256k -movflags +faststart -metadata title="FED-004 — One Small Step" -metadata comment="Archive media courtesy of NASA. Independent educational reconstruction." delivery/One-Small-Step.mp4
ffmpeg -v error -y -i delivery/One-Small-Step.mp4 -vf scale=1280:720:flags=lanczos -preset fast -threads 5 -b:v 1120k -maxrate 1540k -bufsize 3000k -c:v libx264 -c:a aac -b:a 128k -movflags +faststart site/assets/film.mp4
