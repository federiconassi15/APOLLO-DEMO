# Release checks

## Automated results

The release passed all 15 cases in tests/flight.test.mjs using Node 24. A separate deck run rendered seven combinations of viewport, craft and instrument focus, checked 19 DSKY hit zones, tested a time load and a live readout, and exercised the lamp-test interlock and alarm reset. Syntax checks ran on the browser, model, build, film and shell modules.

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

## Browser and media

The direct service and the deployed GitHub Pages website were opened in a cloud Chromium browser. A manual browser run went from the opening view to the assisted approach, into the cabin, through a physical DSKY V16 N36 key sequence and Mission Control, then back to the accelerating exterior view. The debrief reported touchdown and the EVA transition allowed flag placement. In the portable build a 3D RCS switch changed the corresponding visible breaker in the Systems view. The solar view and engineering controls were exercised. An internal 360 × 736, 393 × 852 and 465 × 851 viewport check flagged a crowded chapter caption. The portrait layout now suppresses the repeated location in the flight-plan rail. The final public build was checked again for the relative radar, deep link into Columbia and full cockpit station controls. The 720p movie was started on the public page.

The first film render lost an orbital worker. Only 141 of that range's expected 456 frames were present. The range was rendered again with lower concurrency and explicit memory collection. The final raster has 2,832 frames in both encodes at 24 fps. Frame samples were inspected across the master, including transitions, and the eight hosted reels were reassembled and compared byte for byte with the web encode. FFmpeg measured −13.0 LUFS integrated, 11.9 LU range and −1.1 dBFS true peak on the stereo master. The GLB imported into Blender, rendered in Cycles, and the saved blend reopened with 159 mesh objects and 279,158 triangles.

## Production review

The scores below are editorial self-assessments on a ten-point scale. They are separate from automated pass/fail results.

| Area | First pass | Release | Review and revision |
| --- | --- | --- | --- |
| Historical timing | 5 | 8 | Corrected the starting height, aligned approach milestones, added radar data gaps and measured the final time |
| Visual clarity | 6 | 8 | Moved the forward glazing clear of the cabin shell, relit the field render and isolated internal tanks on selection |
| Interaction | 6 | 8 | Added a visible drift vector, physical deck picking, narrower phone controls and a portable build |
| Audio | 7 | 8 | Aligned historical callouts to the sequence and measured the master |
| Photorealism | 5 | 6 | Archive photography and real film carry detail the original interactive meshes cannot match |

## Remaining limits

- Interactive graphics are original, simplified models. Panel views are instrument-focused. There is no full walk-around pressure cabin, full AGC binary simulation, continuous Earth–Moon propagator or WebXR runtime.
- The film includes both authentic NASA material and rendered shots. The simulated shots do not have the fidelity of photographic footage. It is an SDR release.
- The controls include a standard Gamepad API mapping. Physical gamepads, mobile hardware, Safari and headset performance were not verified. The portable HTML was exercised as a single embedded file through the local preview. File viewers that prohibit JavaScript will require opening it in a browser.
- The physics model and accuracy limits are detailed in [Simulation](Simulation.md). Source rights and camera provenance are in [Sources](Sources.md).
