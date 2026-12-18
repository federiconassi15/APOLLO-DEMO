#!/usr/bin/env bash
# Run from the repository root in an isolated working copy.
set -euo pipefail
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-6}" OPENBLAS_NUM_THREADS=1
mkdir -p work/v2/{plates,gate} output2
blender_job(){
 blender -b -t "$OMP_NUM_THREADS" --python-exit-code 1 -P "$@"
}
for p in earth lens;do
 g++ -O3 -std=c++17 -fopenmp -fPIC -shared "remaster/$p.cpp" -o "work/v2/$p.so"
done
bash film/prep.sh
python3 film/score.py
python3 scripts/relief.py models/dtm
python3 remaster/regolith.py
node remaster/telemetry.mjs
node remaster/cabinmesh.mjs
for view in 0 4;do python3 remaster/earth.py 3456 "$view";done
for script in input/reconstruct vehicles columbia compact;do blender_job "remaster/$script.py";done
# This target tests all inputs and the geometry pipeline without running the long renders.
if [[ "${1:-}" == "--prepare" ]];then exit 0;fi
while read -r job width samples;do
 blender_job remaster/studio.py -- "$job" "$width" "$samples" save
done <<'JOBS'
orbit 2688 72
train 2688 64
base 2448 36
cabin 2304 36
console 1824 28
cmdeck 1776 26
atlas 2304 18
plain 2048 16
lift 2304 42
platform 2304 26
valley 2448 22
arrive 2304 48
rise 1904 32
down 2224 21
columbia 2448 52
flight 2304 48
gear 2304 44
horizon 2688 64
JOBS
node --expose-gc remaster/panel.mjs
node remaster/web.mjs
python3 remaster/depth.py
python3 remaster/film.py gate
bash remaster/encode.sh
python3 remaster/proof.py
node scripts/export.mjs
node scripts/pages.mjs
node scripts/offline.mjs
node --test tests/*.test.mjs
node tests/cabin.mjs
