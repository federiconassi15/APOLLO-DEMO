# Film and interactive production

The visual reference for this edition is the contrast between bright foil and a black sky in the Apollo mission photographs. The original recordings establish what the launch and the first step looked and sounded like. Rendered shots show viewpoints unavailable to the crew. The [frame sheet](Sequence.jpg) was decoded from the delivery MP4. Its last two timecode digits count frames at 24 fps.

## Cut list

| Elapsed time | Picture | Method |
| --- | --- | --- |
| 00:00–00:29 | Pad, launch console, Saturn V liftoff | NASA moving images, reframed and cut to the countdown |
| 00:29–00:36 | Earth limb | A spherical atmosphere, cloud altitude, optical depth and ocean reflection from the C++ renderer |
| 00:36–00:44.5 | Columbia and Eagle | Docked configuration rendered together, Earth from AS11-36-5355 |
| 00:44.5–00:53 | Eagle above the Moon | Separate lander, deployed gear and lunar photography from AS11-37-5437 |
| 00:53–00:59 | Eagle flight deck | Physical instrument housings with projected live faces and a separately moving window view |
| 00:59–01:09 | Final descent, contact and landing gear | Last seven seconds of the simulated approach followed by a close-up of the leg and pad |
| 01:09–01:20 | Tranquility Base, Earthrise | A low, wide view of the landed spacecraft followed by AS11-44-6552 |
| 01:20–01:36 | First step and soil study | NASA surface television followed by Aldrin’s later experimental bootprint AS11-40-5878 |
| 01:36–01:44.75 | Liftoff and rendezvous | Separate stages, lunar terrain and Collins’s photograph AS11-44-6642 |
| 01:44.75–01:51 | Return and recovery | Columbia against Earth followed by NASA S69-21294 |
| 01:51–01:58 | End title | Earth, credits and score release |

The dates are UTC. The montage compresses mission time. The three radio excerpts are edited for the cut. Photography of a later experiment illustrates a bootprint without claiming it was Armstrong’s first imprint.

## Work on the site

Use a fresh checkout or a duplicate of the source archive. The release includes generated website assets. Serving the site requires no installation. Development was tested with Node 24, @napi-rs/canvas 0.1.100 and sharp 0.35.6.

```sh
npm install
npm test
npm run decks
npm run offline
npm run models
npm run pages
```

- The simulator integrates at 120 steps per simulated second. The [flight model](Simulation.md) identifies the interpolated portions of the mission.
- The cockpit panel uses Blender camera calibration and inverse depth for a small head movement. Its instrument faces and hit regions come from the simulator. The hardware view draws independently rotatable, selectable geometry.
- Installed browser meshes use quantised positions, face normals, surface colours and assembly membership. The renderer uses a software depth buffer. On slow devices use **Index** and the display settings to reduce resolution.
- The public build lives in `work/pages/`. It fingerprints JavaScript dependencies and versioned requests. Publish the contents of this folder at the root of the Pages branch. Do not include working scenes or the offline export.
- The screening file is split into ten binary parts. The player joins these in order on demand. Playback waits for the complete download. The offline builder embeds the same video, maps, fonts, meshes, captions and recordings in a single document. External archive references still need a connection.

## Rebuild the master

Use a fresh working copy because rendering regenerates the website media and work files. Keep hand-edited Blender files separately. The Linux toolchain used Blender 4.3.2 with glTF support, Python 3 with NumPy, SciPy and Pillow, FFmpeg and FFprobe with libx264, AAC and mov_text, GNU coreutils, Bash and a C++17 compiler with OpenMP. Leave several gigabytes free for image and depth passes.

```sh
npm install
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install numpy scipy pillow
bash remaster/rebuild.sh
```

The shorter `bash remaster/rebuild.sh --prepare` target regenerates the elementary models, elevations, radio mix, orbital Earth plates, projected rack data and approach telemetry. For a single shot after preparation, run a job from the table in [rebuild.sh](../remaster/rebuild.sh). For example, this renders the wide landing view.

```sh
blender -b -t 6 --python-exit-code 1 -P remaster/studio.py -- horizon 2688 64 save
```

Each job writes a colour frame and a floating-point depth file under `work/v2/plates/`. Cycles traces lighting, shading and occlusion for the shot. The compositor then reprojects those passes for small camera translations. Moving parts use their own passes. The camera cannot reveal surfaces hidden from the reference position. Large changes to the viewing angle require a fresh 3D render.

The final descent uses `trajectory.json`, a moving low-Sun shadow and separate terrain and vehicle passes. The ascent starts with a short net-acceleration calculation, separating the cabin from its platform. The camera follows the upper stage. Plume dust and the shadow contact are approximations.

For an edit after the passes are ready, use the following commands. The second command shows how to inspect individual times before encoding.

```sh
node --expose-gc remaster/panel.mjs
python3 remaster/film.py gate 32 40 49 55.375 59 65.83 72.5 97.87 100
bash remaster/encode.sh
python3 remaster/proof.py
node scripts/pages.mjs
node scripts/offline.mjs
```

The encode validates each range before joining the five cuts. The master contains stereo audio and optional English captions. Update `site/assets/en.vtt` alongside any radio edit in `film/score.py`. The first edition’s cut and master scripts in `film/` are retained for comparison. The remaster uses only its footage, frame preparation and score. The source package omits temporary raw image sequences, render caches and compiled libraries.
