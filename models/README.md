# Editable spacecraft and terrain

The downloadable source archive includes the original project structure and 14 Blender files. The repository carries the inputs and scripts to generate these scenes. The scene files use metric units. For the most detailed landed view, open **work/v2/horizon-lit.blend** and switch to the active camera with Numpad 0. Render with F12.

| File under work/v2 | What to edit |
| --- | --- |
| AS-506.blend | Saturn V, launch escape structure, raceways, markings and fasteners |
| Eagle.blend | Landing legs, equipment bays, thermal blankets, cabin, glazing and antennas |
| Columbia.blend | Command and service modules, heat shield, engine, high-gain antenna and docking hardware |
| train-lit.blend | Docked configuration with the coast camera |
| orbit-lit.blend, rise-lit.blend | Deployed lunar module and separated ascent stage |
| cabin-lit.blend, console-lit.blend, cmdeck-lit.blend | Film camera and both simulator instrument racks |
| base-lit.blend, horizon-lit.blend, platform-lit.blend | Landing reference, wide view and the lower stage remaining on the surface |
| columbia-lit.blend | Return flight camera and light |

The unlit vehicle files are source assemblies. The lit files contain their own mesh copies. Rebuild a shot after editing its input vehicle. Each cockpit face is driven by the instrument compositor, so a Blender render alone leaves some surfaces unlabelled.

## Portable inspection scene

**output2/Tranquility-Base.blend** is a separate exhibit made from the 12 groups in **Apollo-11-Remastered.glb**. In the outliner, enable **02 • Other hardware • toggle for inspection** to see the launch vehicle and other equipment. This simplified exhibit is laid out for inspection. Use the lit scenes above for film work.

The glTF uses metres and Y up. Landing site elevations come from [four compressed terrain strips](dtm). Local fine detail and the scattered fragments are synthetic. See [elevation provenance](../docs/Terrain.md).

```sh
mkdir -p work
node scripts/export.mjs
SAMPLES=12 blender -b --factory-startup --python-exit-code 1 --python scripts/stage.py
```

The commands write the GLB and the inspection scene to `output2/` and a test render to `work/beauty.png`. The 3D inspector and portable scene share the same compact vehicle data. See [production notes](../docs/Production.md) for the full-resolution rebuild.
