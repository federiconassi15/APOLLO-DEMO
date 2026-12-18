#!/bin/bash
set -euo pipefail
mkdir -p work/v2/cuts output2
test -e work/score.wav || python3 film/score.py
render_cut(){
 set -euo pipefail
 file=work/v2/cuts/$1.mp4
 OMP_NUM_THREADS=3 OPENBLAS_NUM_THREADS=1 python3 remaster/film.py "$1" "$2" | ffmpeg -y -v error -f rawvideo -video_size 1920x1080 -framerate 24 -pix_fmt rgb24 -i - -vf "scale=out_color_matrix=bt709:flags=lanczos,format=yuv420p" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -threads 3 -preset fast -crf 15 -g 48 "$file"
 actual="$(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 "$file")"
 [[ "$actual" == "$(( ($2-$1)*24 ))" ]] || exit 1
}
export -f render_cut
printf '%s\n' '29 53' '53 69' '96 118' '0 29' '69 96' | xargs -P 2 -n 2 bash -c 'render_cut "$1" "$2"' _
for n in 0 29 53 69 96;do echo "file '$n.mp4'";done >work/v2/cuts/reel
ffmpeg -v error -y -f concat -safe 0 -i work/v2/cuts/reel -i work/score.wav -i site/assets/en.vtt -map 0:v:0 -map 1:a:0 -map 2:s:0 -c:s mov_text -metadata:s:s:0 language=eng -metadata:s:s:0 handler_name=English -disposition:s:0 0 -c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:a aac -b:a 256k -movflags +faststart -metadata title="One Small Step · Remastered" -metadata artist="FED-004" -metadata comment="Apollo 11. NASA archive and reconstructed scenes. Contains modified EUMETSAT data." output2/One-Small-Step-Remastered.mp4
ffmpeg -v error -y -i output2/One-Small-Step-Remastered.mp4 -map 0:v -map 0:a -vf scale=1366:768:flags=lanczos -c:v libx264 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -threads 7 -preset fast -crf 21 -maxrate 2900k -bufsize 4800k -c:a aac -b:a 160k -movflags +faststart work/v2/screening.mp4
rm -f site/assets/take-[0-9][0-9]
split --numeric-suffixes=1 --suffix-length=2 --bytes=2400000 work/v2/screening.mp4 site/assets/take-
cmp <(cat site/assets/take-*) work/v2/screening.mp4
printf 'export const reels=%s\n' "$(ls site/assets/take-?? | wc -l)" >site/reels.mjs
