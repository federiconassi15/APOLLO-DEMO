# Editable mission assets

The geometry authoring source is [fleet.mjs](../site/fleet.mjs) together with the [deck builder](../site/cabin.mjs), [mesh primitives](../site/geometry.mjs), [landing terrain](../site/raster.mjs) and [measured elevation grids](../site/relief.mjs). Four compressed source strips are in [dtm](dtm). Their attribution is in [Terrain](../docs/Terrain.md).

Run `node scripts/export.mjs` to recreate the glTF assembly. This writes `delivery/Apollo-11.glb`. The GLB preserves 159 named meshes with local origins, PBR finishes, vertex colours and extras for controls and component separation. The asset set includes the deployed LM, CSM, Saturn V, launch tower, A7L suit study, experiment packages, both decks, the lunar surface and recovery canopy. The web app animates these procedurally. The exported scene contains editable static components rather than baked animation clips.

The GLB is in metres with Y up. Hardware outside the landing site is staged for inspection, not at historical distances. The imported terrain extends beyond the field exhibit. For close work use the scene outliner and frame the selected object. The included [Blender setup](../scripts/stage.py) groups the field and the additional equipment separately, gives the blankets and soil detail shaders, sets up a low Sun, and frames the landing site.

In the saved Blender file, enable **02 • Other hardware • toggle for inspection** in the outliner to reveal the rocket, CSM, recovery canopy and both decks. The camera opens on the **01 • Tranquility Base** collection. The suited figure is a generic, opaque-visored equipment study. Foreground equipment placement is illustrative. The historical field plate is a separate, measured reference.

Use Blender 4.3.2 or compatible, with its glTF importer enabled.

```bash
mkdir -p work
node scripts/export.mjs
SAMPLES=72 blender -b --factory-startup --python-exit-code 1 --python scripts/stage.py
```

This saves the editable scene and a validation frame under work. The Blender scene uses a relative output path and no external textures.
