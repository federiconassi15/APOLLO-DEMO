# Production notes

## Interactive release

The site runs directly from the static folder. The browser decodes four image maps into memory, creates indexed meshes on demand, and draws through a CPU depth-buffer renderer. The same geometry drives the flight, engineering, mission camera, film and export paths. The time integrator remains independent of the display loop. Terrain patches are rebuilt near the camera. The renderer holds its typed arrays between frames, and Balanced mode reduces render resolution under load. Hidden menus pause integration. Touch, pointer, keyboard and standard gamepad input feed the same control map.

| File | Role |
| --- | --- |
| site/app.mjs | Navigation, input, time scaling, radar, archives, debriefs and stills |
| site/flight.mjs | State, guidance, chapter clock and dynamics |
| site/scene.mjs and site/raster.mjs | Camera, globes, illumination, elevations, projections, shadows, and triangle picking |
| site/cabin.mjs | Panels, DSKY state, actions and editable 3D flight hardware |
| site/radio.mjs and site/orbits.mjs | Radio player, instrument sound design and scale plots |
| scripts/ | Model export, Blender scene, elevation and texture preparation, website and offline builds |
| film/ | Picture edit, score synthesis, archive excerpts and final encoding |

To make a GitHub Pages build, run `node scripts/pages.mjs`. Serve the contents of `work/pages` at the branch root. The build hashes the website source and pins the same version on every JavaScript dependency. This helps existing visitors avoid mixing asset versions after updates. The public website uses eight binary slices of one MP4. At playback, an ordered Blob becomes the video source. The offline builder joins the same slices into an embedded movie. Neither player contacts a third-party video service.

## The cut

![Selected frames from the finished movie](Sequence.jpg)

| Film seconds | Picture | Sound |
| --- | --- | --- |
| 0–13 | Kennedy gantry detail, upward tilt, console lamps | Score, relays and the original launch loop starting at 8.17 s |
| 13–29 | Simulated F-1 ignition, archival liftoff from multiple cameras | Layered low-frequency launch sound and countdown |
| 29–53 | Atmospheric fade, parking orbit, coupled spacecraft, lunar arrival, undocking | Radio tail gives way to the score |
| 53–69 | Reconstructed Eagle panel and external descent, cut to the footpads | Cabin pulse, then landing radio at 66.08 s |
| 69–80 | Historical surface photograph and Kennedy control-room cutaway | Tranquility Base communication |
| 80–96 | Archive television sequence and soil photograph | Edited original EVA loop and breath texture |
| 96–111 | Ascent, return, heating, parachutes and recovery photograph | Original musical reprise, entry and canopy textures |
| 111–118 | Earth on black and closing title | Final held chord |

The edit compresses eight days. It uses asynchronous archival coverage where a matching camera is unavailable. The Kennedy control-room cutaway is illustrative, not a contemporaneous Houston landing shot. The televised lunar surface excerpt has no verified frame-level sync to the spoken words. The bootprint is an experimental photograph taken later during the EVA. The camera paths for spacecraft are original compositions. The master has a 1,920 × 1,080 raster at 24 fps with 2:1 active framing, Rec.709 SDR, H.264 and 48 kHz stereo AAC. The 1,280 × 720 stream is the delivery copy. The mixed-resolution archival material and 8-bit rendering pipeline do not support a credible native 4K HDR claim.

## Build from source

Production used Linux, Node 24, @napi-rs/canvas 0.1.100, FFmpeg with libx264 and AAC, Python 3, NumPy, SciPy, Pillow, Matplotlib, and Blender 4.3.2. Precomputed images and elevation data are included. Python and the Node canvas package are only needed for production work. Run the following in a fresh checkout.

```bash
mkdir -p work delivery
npm install
npm test
npm run decks
npm run offline
npm run models
npm run pages
python3 scripts/relief.py models/dtm
python3 scripts/terrain-map.py
```

For the released movie, work in a disposable copy so the later gameplay improvements remain intact. The patch restores the picture-locked simulation sources that were in use when the film was made. It is not needed for a new edit using the latest simulator.

```bash
mkdir -p work/edition-build
cp -R film site work/edition-build/
cd work/edition-build
patch -p1 <film/locked-cut.patch
bash film/master.sh
```

The two rendering workers feed raw frames to FFmpeg, validate range durations, then concatenate the video. The score generator creates a 48 kHz stereo file with oscillators, detuned partials, filtered noise and edited NASA source recordings. To change the score, regenerate it with `python3 film/score.py`. To edit picture, run `bash film/picture.sh` before `bash film/master.sh`. The latter reuses existing picture and sound files when present. For a contact print run `bash film/prep.sh`, `mkdir -p work/stills` and `STILLS=1 node film/cut.mjs`. The program makes stills without re-encoding the movie.

For a new web copy use `split --numeric-suffixes=1 --suffix-length=1 --bytes=2400000 site/assets/film.mp4 site/assets/reel-` on a clean asset folder with old reels removed. The release uses eight slices. If a replacement creates a different count, update both app.mjs and offline.mjs before packaging. The original master and the editable Blender file are distributed separately to keep the repository portable.
