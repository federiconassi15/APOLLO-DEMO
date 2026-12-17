#!/usr/bin/env bash
set -euo pipefail
mkdir -p work/shots
if [ ! -f work/roll/games-gantry-000.jpg ]; then bash film/prep.sh;fi
function render_range() {
 set -eo pipefail
 node --expose-gc film/cut.mjs "$1" "$2" | ffmpeg -y -loglevel error -f rawvideo -video_size 1920x1080 -pix_fmt rgba -framerate 24 -i - -vf "scale=out_color_matrix=bt709:flags=lanczos,format=yuv420p,eq=contrast=1.026:saturation=0.93,noise=alls=3:allf=t+u" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -threads 2 -preset veryfast -crf 15 -g 48 "work/shots/$1.mp4"
 echo "$1 to $2 ready"
}
export -f render_range
printf '%s\n' '0 4' '4 8' '8 11' '11 13' '13 15' '15 19' '19 21' '21 23' | xargs -P 2 -n 2 bash -c 'render_range "$1" "$2"' _
for pair in '0 384' '4 432' '8 456' '11 264' '13 264' '15 504' '19 240' '21 288'; do
 read -r j expected <<< "$pair"
 actual="$(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 "work/shots/$j.mp4")"
 [[ "$actual" = "$expected" ]] || { echo "Short render at $j ($actual of $expected frames)";exit 1; }
done
for i in 0 4 8 11 13 15 19 21;do echo "file '$i.mp4'";done >work/shots/segments.txt
ffmpeg -v error -y -f concat -safe 0 -i work/shots/segments.txt -c copy work/master-picture.mp4
ffprobe -v error -show_entries stream=codec_name,nb_frames,duration work/master-picture.mp4
