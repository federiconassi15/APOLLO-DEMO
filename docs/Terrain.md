# Field plate 01 · Tranquility Base

![Contour map of the walk around Eagle and the approach over West crater](Terrain.png)

Look east from Eagle. The nearest edge of Little West is about 55 metres away in this terrain model. The much larger crater beyond it is West. Its surrounding boulders helped drive the decision to fly further downrange. The contour lines on the plate represent one metre of elevation in the close view and five metres in the wider view.

## Reading the site

The origin is the centre of Eagle at 0.67416° N, 23.47314° E in the lunar Mean Earth/Polar Axis system. In the model, positive x goes east, positive z goes south and positive y goes up. The horizontal distance per degree near this site is about 30.32 km, using a mean lunar radius of 1,737.4 km.

| Feature | East x (m) | South z (m) | Basis |
| --- | ---: | ---: | --- |
| Eagle | 0 | 0 | [NASA landing site table](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html), from LROC images |
| Ladder footpad | −4.4 | +1.1 | Estimate from the leg radius and the 13.3° rotation of the spacecraft relative to east–west |
| Flagstaff | −8.6 | −6.3 | Triangulated from the reported 10.7 m to the LM centre and 7.8 m to the +Y pad. The horizontal rod extended roughly 1.18 m, pointing 24° south of east |
| Solar wind collector | ≈−7 | ≈+5 | Approximate map position, west of Eagle |
| Laser reflector | −2.1 | +21.5 | Difference between the NASA positions for Eagle and the reflector, 0.67345° N, 23.47307° E |
| Passive seismometer | ≈−6 | ≈+26 | Approximate map position farther south than the reflector, just south of split boulder gt11 |
| Little West | +70 | −8 | Local floor low point in the height grid. The [surface journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11_eva_thumbs.html) gives an EVA excursion of about 60 m to the rim and a crater width of 33 m |
| West | ≈+550 | ≈+105 | Approximate floor low point in the height grid. The mission team initially estimated the location from imagery. See the [mission report](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf) and the [later mapping analysis](https://www.apollojournals.org/alsj/a11/a11Photogrammetry.html) |

Equipment marks are historical guides. A player may choose other positions. The approximate placements use the [EVA traverse map](https://upload.wikimedia.org/wikipedia/commons/9/99/Apollo_11_photo_map.pdf) and [Apollo 11 Photogrammetry](https://www.apollojournals.org/alsj/a11/a11Photogrammetry.html), in particular sections 2.3, 3.7 and 4.4.2. The plate was generated from the numerical data, with an independent layout.

## Morning light

The [mission summary](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm) gives a planned solar elevation of 10.8° at landing. The [surface journal's Sun Angles](https://www.apollojournals.org/alsj/alsj-sunangles.html) lists 14° at EVA start and 15.4° at EVA end. The diagram uses an eastern sun at 14° elevation. A 7 m vertical object on perfectly flat ground would cast a roughly 28 m shadow to the west at this angle. Real slopes can appreciably change its length. The plate uses local diffuse hillshading without cast shadows.

## Data lineage and rights

**LROC credit — NASA/GSFC/Intuitive Machines.** Original LROC stereo product by the Lunar Reconnaissance Orbiter Camera team at Arizona State University. The [LROC terms and citation policy](https://www.lroc.im-ldi.com/about/terms) identify public-domain PDS products separately from website images. This project uses numerical samples of the [Apollo 11 LROC NAC stereo digital terrain model](https://data.lroc.im-ldi.com/lroc/view_rdr_product/NAC_DTM_APOLLO11) in the PDS collection LRO-L-LROC-5-RDR-V1.0, sampled every two metres. The stereo solution combines orbital photographs. See [the dataset description](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_APOLLO11) for how the LROC team obtained elevations. No third-party website imagery, software or mesh is embedded in the plate.

The source of the numerical subset is the [four public-domain elevation strips and metadata in space-radar at revision 8be50fa](https://github.com/Sara-Managed-Projects/space-radar/tree/8be50fa2a6fd889b46021151dede01a589ee5b50/site/data/ground/apollo-11). Only the four near-h strips enter this build. A comparison with [a separate crop in Ray at revision 271a5ba](https://github.com/jnaujok/Ray/tree/271a5ba1b81635c2a1e3237fcf8f795bd272d786/scenes/terrain) confirmed the orientation and grid centre. The two grids agreed to a standard deviation of approximately 4 cm over the central 303 × 303 posts after registration. Both derive from the same observation. This tests the decoding and alignment only. It cannot determine survey accuracy.

## Reproduction and limitations

The browser reads two grids embedded in `site/relief.mjs`. No network access is needed. The script `scripts/relief.py` accepts a folder containing `near-h-0.bin` through `near-h-3.bin` from the exact revision linked above. It verifies all four Git object hashes, decompresses each strip, sums the signed 16-bit differences along each row and applies the supplied offset and scale. The full source array has 1,024 × 1,024 posts.

The stereo pair was captured decades after landing and contains a bump at the descent stage. To approximate the ground underneath Eagle we fit a plane to the annulus 10–18 m from the origin, substitute it inside 7 m and blend to the DTM by 11 m. The fitted slope is about 3.2° down to the east. This reconstruction only estimates the footpad area.

The grid stores relative heights in centimetres for compression. It uses bilinear interpolation at 2 m spacing inside the central 400 m square and blends to an 8 m grid from 200 to 240 m on either axis. The outermost 100 m of the 2 km square taper to zero, avoiding a discontinuity beyond the map. Any fine rocks, footprints, dust, terrain extending past the grid and sub-metre relief are illustrative. No individual footpad indentation is resolved. This is an educational local heightfield.

To regenerate the two files from the repository root with Python, NumPy, SciPy and Matplotlib installed, run the following commands. Only NumPy is needed for the first command.

```sh
python scripts/relief.py /path/to/elevation-strips
python scripts/terrain-map.py
```
