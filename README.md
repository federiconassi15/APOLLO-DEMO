# One Small Step · Mission & Playground

**FED–004  /  Apollo 11** &nbsp; [Open the mission](https://federiconassi15.github.io/APOLLO-DEMO/) · [Watch the film](https://federiconassi15.github.io/APOLLO-DEMO/#film) · [Land Eagle](https://federiconassi15.github.io/APOLLO-DEMO/#land)

Follow Apollo 11 from Pad 39A to the Pacific in 15 chapters. The 1 minute 58 second film opens with NASA launch footage. The reconstruction moves from Earth orbit into Eagle’s flight deck, follows the descent to Tranquility Base, then cuts to the original first-step broadcast. English captions are available in the video controls.

[![Twenty frames from the finished film, from the gantry to recovery](docs/Sequence.jpg)](docs/Sequence.jpg)

## Explore without a flight plan

Open the [Playground](https://federiconassi15.github.io/APOLLO-DEMO/#playground). Use the four tabs to change activities. The mission has its own [surface EVA](https://federiconassi15.github.io/APOLLO-DEMO/#walk) and a direct return to ascent.

| Activity | Try this |
| --- | --- |
| [Moonwalk](https://federiconassi15.github.io/APOLLO-DEMO/#playground) | Hold a direction and jump. Turn in flight to watch your path stay fixed. Throw a rock, look back at your bootprints or open Gear to place experiments. |
| [Rover](https://federiconassi15.github.io/APOLLO-DEMO/#rover) | Drive to Little West or use Locations to start on its rim. Choose On foot to get out, then select Rover to drive again. |
| [Spacewalk](https://federiconassi15.github.io/APOLLO-DEMO/#spacewalk) | Fly around Columbia using short thrusts. Coast, brake, or release the retractable line. |
| [Globe](https://federiconassi15.github.io/APOLLO-DEMO/#moon) | Spin the Moon, move the Sun to reveal relief or zoom to Tranquility Base. |

Drag to look around. Use WASD or the on-screen stick to move. The helmet button changes perspective and the camera saves a clean frame. Pause for controls, location changes and surface lighting. The rover and orbital EVA are fictional training scenarios outside the Apollo 11 timeline. [Physics and assumptions](docs/Simulation.md#playground).

## Fly the last 92 metres

1. Choose **Land Eagle**, leave **Assisted** selected and press **Take control**. Watch vertical speed fall as the guidance system reduces drift.
2. Enter **Cockpit** to follow the tape meters. Use **DSKY** to key in **VERB 1 6 NOUN 6 0 ENTR** for a live landing readout. **3D** opens the physical switch assembly.
3. Return to **Exterior** to see the shadow close on the landing gear. The assessment shows where you touched down. **Simulation** lets you take over throttle and attitude from a higher starting point. **Historical** follows a longer approach with radar and guidance events.

You can also [walk the landing site](https://federiconassi15.github.io/APOLLO-DEMO/#walk), [try docking](https://federiconassi15.github.io/APOLLO-DEMO/#dock), [fly re-entry](https://federiconassi15.github.io/APOLLO-DEMO/#entry) or [inspect the spacecraft](https://federiconassi15.github.io/APOLLO-DEMO/#engineering). In Engineering, drag to rotate, use the slider to separate assemblies and select a component to isolate it.

## Run locally

The working site is in `site/`. All runtime media and fonts are local. From the project root run the following command and open [localhost on port 8000](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

With Node 24, `node scripts/offline.mjs` makes a standalone HTML edition and `node scripts/export.mjs` makes the metre-scale GLB. Both write to `output2/`. The film inside the HTML is the 1366 × 768 screening copy. Choose the separate 1920 × 1080 master for projection.

## Project guide

| Guide | Contents |
| --- | --- |
| [Flight manual](docs/Cockpit.md) | Keyboard, touch, gamepad and guidance computer |
| [Simulation](docs/Simulation.md) | Fixed-step physics, scripted sequences and assumptions |
| [Hardware](models/README.md) | Blender scenes, stages, meshes and scale |
| [Production](docs/Production.md) | Film timeline, rebuilding, editing and deployment |
| [Release checks](docs/Verification.md) | Frame review, measurements and limitations |
| [Sources](docs/Sources.md) | NASA motion pictures, photographs, models, terrain, radio and cloud data |

The [first edition](https://github.com/federiconassi15/APOLLO-DEMO/tree/edition-one) and its [original site files](https://github.com/federiconassi15/APOLLO-DEMO/tree/edition-one-site) are preserved separately.

An independent educational reconstruction. NASA imagery and mission records. Contains modified EUMETSAT data. No agency endorsement.
