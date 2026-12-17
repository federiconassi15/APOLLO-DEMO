# FED-004 — One Small Step

[Fly the mission](https://federiconassi15.github.io/APOLLO-DEMO/) · [Land Eagle](https://federiconassi15.github.io/APOLLO-DEMO/#land) · [Enter Columbia](https://federiconassi15.github.io/APOLLO-DEMO/#columbia) · [Explore the Moon](https://federiconassi15.github.io/APOLLO-DEMO/#walk)

[![Eagle and A7L suit study, original Cycles render](docs/Tranquility.jpg)](https://federiconassi15.github.io/APOLLO-DEMO/)

A fifteen-chapter interactive documentary and flight trainer. Follow the chapter strip from launch to recovery, select **Watch film** for the 118-second cut, or start with an individual flight. Conversations, images and television excerpts in the archive are historical. The spacecraft, flight dynamics, instruments and score are educational reconstructions.

## First flight

1. Choose **Land Eagle**, **Assisted** and **Take control**. With hands off, the guidance loop settles close to the historical site.
2. Open **Cockpit** and then **DSKY**. Key **VERB 16 NOUN 36 ENTR** to display the mission clock. Choose **Systems** to operate the switches and breakers. In **3D**, drag around the instrument panel and tap the hardware itself.
3. Return to **Exterior**. Select **Manual** to disengage the guidance loop. The white line on the radar is the horizontal velocity vector and the amber reticle is the target. Avoid chasing the target at high speed. Cancel drift before touchdown.
4. After a successful landing choose **Step outside**. Walk clear of the legs, place the flag, reflector and seismometer, collect a sample and take a photograph. **Return** advances to ascent.

The mission index also provides [flight instructions](https://federiconassi15.github.io/APOLLO-DEMO/#manual), [rendezvous](https://federiconassi15.github.io/APOLLO-DEMO/#dock), [entry](https://federiconassi15.github.io/APOLLO-DEMO/#entry), [engineering](https://federiconassi15.github.io/APOLLO-DEMO/#engineering), [Mission Control](https://federiconassi15.github.io/APOLLO-DEMO/#control), [trajectory](https://federiconassi15.github.io/APOLLO-DEMO/#map) and [photography](https://federiconassi15.github.io/APOLLO-DEMO/#archive). In the engineering exhibit the slider separates parts. Selecting one name isolates the component. Reset restores the assembly.

## Run locally

The web experience has no runtime package dependencies or external service requirements. Start any static server at the site directory, for example on Linux or macOS.

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open [the local site](http://127.0.0.1:8080/). The optional self-contained HTML can also be opened directly from disk. Run `node scripts/offline.mjs` to recreate it. Use a current browser with ES modules, Canvas 2D and H.264 playback. Select **Index → Display & sound → Low** on slower devices.

## Source and production

- [Controls and cockpit exercises](docs/Cockpit.md)
- [Flight dynamics, timing and scientific limits](docs/Simulation.md)
- [Terrain data, site plan and experiment positions](docs/Terrain.md)
- [Rendering, film edit, score and release process](docs/Production.md)
- [Research, asset provenance and rights](docs/Sources.md)
- [Verification and known limitations](docs/Verification.md)
- [Editable asset guide](models/README.md)

The main branch contains the source. The root of the gh-pages branch contains the versioned static release. No previous FED repository is required to run or rebuild this project. This is an independent educational production with no NASA affiliation.
