# Release checks

## Playground checks

All 29 Node tests passed with the Playground changes. Nine additional cases cover ballistic height and time of flight, midair momentum over sloping terrain, sample bounce and rest, co-orbital drift and braking, rover steering and tracks, terrain indexing, map rotation, rendered views and line tension. A standing jump agreed with the analytical landing time to within one 120 Hz step.

The software path was inspected in a desktop browser and in phone-sized viewports from 360 to 390 pixels wide. The embedded build loaded, accepted a flag placement, switched cameras, entered the rover and returned to the site on foot. The mission returned from EVA to chapter 11. Both shader programs compiled and linked on OpenGL ES 3.2 and a surface frame was checked by replaying the graphics calls with Mesa. Physical phone performance and browser WebGL hardware vary.

## Original remaster results

Node 24 passed 20 automated cases. Fifteen cover flight behaviour and five cover installed hardware, both calibrated decks, all 15 cameras, film assembly and caption timing. A separate deck run rendered seven combinations of viewport, craft and instrument focus, checked 19 DSKY hit zones, tested a time load and a live readout, and exercised the lamp-test interlock and alarm reset. Syntax checks ran on the browser, model, build, film and shell modules.

| Run | Observed outcome |
| --- | --- |
| Assisted final | Touchdown at 32.36 s with −0.79 m/s vertical, about 0.09 m/s lateral and 487 kg remaining |
| Historical final | Touchdown after 205.55 s, within 1 s of the target GET, about 0.21 m from the aimpoint |
| Uncontrolled simulation | Hard landing with excessive drift |
| Short manual landing | Stable touchdown after a low-altitude hover adjustment |
| Empty tank and power cuts | Freefall, conserved fuel on engine cut-off, hard impact after dry tank |
| Abort | Separation and positive clearance |
| Guided ascent | Insertion at approximately 17.44 km with 1,660 m/s tangential velocity |
| Docking | Guided and centred manual approaches captured, misaligned approach missed |
| Entry | Automatic staging led to an 8.02 m/s splashdown. Premature canopy and undeployed canopy tests failed as intended |
| Terrain | Site origin, crater depth samples, transitions between grid resolutions and byte-identical elevation regeneration passed |

These are internal regression tests. Success verifies the programmed behaviour, not flight certification or independent agreement with historical telemetry.

## Release inspection

The [contact sheet](Sequence.jpg) contains 20 frames extracted from the finished master. The final two digits of each timecode are frames. Sampling included the first and last views of the descent, bootprint and orbital photographs. Deliberate dips to black occur at the opening, 29, 69, 80, 96 and 111 seconds and the closing fade. The full-file black-frame scan found no other gaps.

| Check | Observed result |
| --- | --- |
| Master | 1920 × 1080, 24 fps, 2,832 frames, 118.000 seconds, H.264, Rec. 709 SDR |
| Sound | Stereo AAC, 48 kHz, −13.0 LUFS integrated, 11.9 LU range, −1.1 dB true peak. Both waveform channels and the level report were checked. Listening quality was not assessed by ear. |
| Screening copy | 1366 × 768, 2,832 frames, 118.016 seconds including AAC padding. The ten pieces reassembled byte for byte. Both movies decoded to the end. |
| Captions | English WebVTT in the player and a selectable English mov_text track in the master. Timing tests check for overlap and out-of-range cues. The dialogue follows the project transcripts. |
| Web delivery | Chromium loaded the public home screen and played the 118-second film on build fcbc3a8bcb12. The final live landing run was interrupted before its assessment. The automated descent and the browser controls were checked separately. |
| Responsive controls | The 1440 × 900 and 768 × 1024 layouts kept the full title and actions visible. At 360 × 740 the radar initially overlapped the readouts. After repositioning, the display cleared the fuel line. Launch and cockpit controls were exercised at phone widths. |
| Offline | Single-document build opened in Chromium through a local preview server. The embedded movie played and Engineering displayed the new Eagle assembly. External source links remain online destinations. |
| Hardware | Blender reopened 13 production files without missing external paths. The GLB reimported with 145 meshes and 259,373 triangles. Its additional inspection scene reopened with 145 mesh objects. |
| Rebuild | In a separate copy, the preparation script regenerated all three models and their flight meshes, both Earth images, the trajectory and the mix. The latter four files matched byte for byte. Mesh ordering and triangulation can vary. The full Cycles job list was not run a second time in that copy. |

## Visual review

Editorial scores use a four-point scale. Three indicates a deliberate result with small limitations. Four indicates a clean result in the inspected material. These judgements do not estimate scientific accuracy.

| Criterion | Score | Evidence |
| --- | --- | --- |
| Art direction | 4 | The black sky, warm gold insulation and white type carry through the landing view and title screen. |
| Functionality | 4 | All 20 tests passed, both players ran and the compact model opened in Blender. |
| Composition | 3 | Eagle stays inside the frame through touchdown. Reframing restored the heel of the bootprint. The orbital photograph has tight vertical margins. |
| Typography | 3 | The title and chapter actions stayed readable across the tested widths. The radar numerals remain small on narrow screens. |
| Motion | 3 | The shadow converges at landing. The upper stage separates while the platform stays in position. Camera travel is deliberately limited by the depth passes. |
| Timing | 3 | Landing precedes the broadcast. The cut holds on an empty landing site before showing a person outside. Archival TV retains its low frame cadence. |
| Rendering | 3 | The limb shows cloud relief, the cockpit has separate glazing and dial faces, and the surface has low-angle shadows. The live renderer shows faceted surfaces at close range. |
| Physical plausibility | 3 | The landing uses simulated altitude and displacement, with a separate acceleration model for launch from the Moon. Plume behaviour is approximate. |
| Performance | 3 | Shared camera tests completed for all chapters. The web film loads on demand. The software renderer reduces resolution under load. Physical device frame rates were not measured. |
| Accessibility | 3 | English captions, named controls, keyboard inputs and reduced interface motion are present. Canvas instruments still rely on sight. |
| Originality | 4 | The same approach model drives the pilot instruments, the simulator and part of the filmed landing. |
| Completion | 4 | The film, offline and hosted versions, sources, editable scenes, GLB and documentation are included in the release. |
| Accuracy | 3 | The cut distinguishes original TV and photography from reconstructed hardware. The orbital paths and some spacecraft details are illustrative. |

## Scope

The flight decks cover selected instruments and DSKY operations. The cabin interior has a limited view and the guidance computer uses training logic. Launch, long coasts and mission-wide chronology use scripted checkpoints. See [Simulation](Simulation.md) for the individual exercises. Browser testing used Chromium at desktop and simulated phone and tablet dimensions. Physical phones, gamepads, Safari and headsets were not tested.
