# London v004 asset and placement plan

Date: 2026-12-21. Status: asset kit built; placements are a handoff plan only.
No game code or importer was changed. Do not run the importer until the shared
`overdrive` game checkout is clean and Chat 6 has committed its work.

## Asset pack

Source and exports live in `assets/london/v004/`.
All geometry is original work. It uses metre dimensions, a ground-centred pivot,
and GLB export with glTF +Y up. Each repeated street asset has an LOD0 and a
matching `_lod1` file.

| Asset | Use | LOD0 / LOD1 triangles |
| --- | --- | ---: |
| Plane tree A | Fuller, round crown | 228 / 148 |
| Plane tree B | Narrower, taller crown | 228 / 148 |
| Railing module, 3 m | Open iron pavement and riverside rail | 328 / 80 |
| Fence module, 3 m | Closed yard and works boundary | 388 / 80 |
| Bench, 1.8 m | Park and embankment seating | 200 / 140 |
| Shop sign and awning, 2.4 m | Blank fascia, projecting sign, striped canopy | 180 / 72 |
| Chimney stack | Terrace roof silhouette | 84 / 24 |
| Window sill, 2.4 m | Repeated facade detail | 48 / 12 |
| Cornice, 3 m | Roofline and shop/terrace band | 120 / 24 |
| Parked city car, charcoal | Kerbside static car | 448 / 264 |
| Parked city car, grey | Kerbside static car | 448 / 264 |
| Parked city car, oxblood | Kerbside static car | 448 / 264 |

The car is a plain four-door city shape. It has no plate text, maker mark, or
copied vehicle design. Sign faces are blank so the placement job can supply
fictional, unbranded shop names. Materials are flat Principled BSDF colours.
There are no external textures or other external assets.

## Loop-wide counts and spacing

Distances use the London map's 3,300 m loop, with chunk `floor(d / 80)` and
chunk 41 covering 3,280-3,300 m. Side means the pavement side of the road.
Use alternating left/right placement where the row says “alternate”. Keep
junction mouths, zebra crossings, fire exits, the Half Light door, the garage
mews, the impound gate, and the tunnel portals clear.

For a repeated count inside a chunk, place the first item at `chunkStart + 12 m`
and spread later items evenly through the named frontage or boundary. The
20 m chunk 41 gets one parked car at d=3,290 m. Where a count spans a segment,
anchor the first item at `segmentStart + halfSpacing`, then step by the stated
spacing and assign its chunk with `floor(d / 80)`. The placement job must keep
the fixed story gaps listed in `LONDON_IMPORT.md`.

| Group | Planned count | Placement rule |
| --- | ---: | --- |
| Street lamps (existing v002) | 150 | Every 22 m from d=11; alternate left/right pavement side, so each side repeats every 44 m. Carry `LampPoint` and pool metadata from the source GLB. Chunk is `floor(d/80)`. |
| Traffic signals (existing v002) | 12 | Two per controlled crossing/junction near d=244, 404, 480, 550, 1,650 and 2,370 m; one on each pavement, facing traffic. |
| Bus stops (existing v002) | 12 | One on each side at d=`120+550n` and `395+550n`, n=0..5. Keep the stop bay clear; move a stop to the nearest safe frontage if a story entrance or junction overlaps. |
| Litter bins (existing v002) | 42 | One per chunk at chunk start + 40 m, alternating left/right by chunk parity; move away from doors and tactile paving. |
| Bollards (existing v002) | 84 | Two per chunk at chunk start + 24 and +56 m, one on each pavement; no racing-line intrusion. |
| Post boxes (existing v002) | 12 | One every 275 m from d=137.5 m, alternating pavement side. |
| Phone boxes (existing v002) | 3 | d≈244 m by the Half Light garage mews, d≈1,485 m on the South Bank, and d≈2,870 m at Adrian's yard approach. |
| UK signs (existing v002) | 24 | One group every 140 m from d=70 m, alternating side, plus speed-limit transitions and junction warnings. Face each sign toward approaching traffic. |
| UK paint strip (existing v002) | 220 | One 15 m strip every 15 m from d=0 through d=3,285; add zebra and stop-line instances only at the six controlled crossings. |
| Plane trees A/B | 30 | 12 in chunks 8-9 on the park side, 6 in chunks 12-13 around Parliament Square (alternate sides), 12 in chunks 14-19 on the river side. Alternate A/B and keep crowns outside the road envelope. |
| Railing modules | 308 | 3 m modules: park edge 640-800 m on the park-facing side (54), Parliament Square 980-1,100 m on its perimeter (40), Thames edge 1,120-1,640 m on the river side (174), Tower Bridge approaches 1,650-1,770 m on both parapets (40). Follow the kerb and leave crossing breaks. |
| Fence modules | 135 | 3 m modules around the impound in chunk 5 (8), film-set yard in chunks 28-29 (40), rail yard in chunks 30-31 (44), and Adrian's yard in chunks 35-36 (43). Place at the story-yard boundary, not on the sidewalk. |
| Benches | 12 | Four in chunks 8-9 on the park side, two in chunks 12-13 on the square edge, six in chunks 14-19 on the river side; about one per 50-70 m. Face toward the park or river. |
| Parked city cars | 107 | Usually 2-3 per 80 m chunk, in kerbside bays only. Use two on the longer/safer curb and one on the opposite curb, then alternate the dominant side next chunk. Rotate tones charcoal/grey/oxblood. Keep the full race line and crossings open. |
| Shop sign and awning sets | 142 | One combined set every 24 m on both sides of active shopfronts: 0-244, 262-404, 416-470, 492-640, 770-985, 1,770-2,200, 2,620-2,800 and 2,960-3,280 m. No shop props in park, bridge, tunnel, or yard gaps. |
| Chimney stacks | about 120 | One per second terrace roof bay, with a 12 m minimum gap; use stone cap and two pots. Reduce to silhouette LOD outside 350 m. |
| Window sills | about 480 | One per street-facing window bay on occupied terrace and shop blocks; fit to the existing window width and omit where a shop canopy or sign overlaps. |
| Cornice modules | about 150 | One per 3 m frontage span under each roof/parapet line; snap endpoints and use LOD1 beyond 120 m. |

All tree, railing, fence, bench and parked-car chunks are listed in the following
42-row table. Within each listed chunk, alternate the two tree variants and the
three car tones in the order A/B/A and charcoal/grey/oxblood. Use the mapped
story side for the first placement; use the opposite side only where the row
calls for both sides or the street frontage exists on both sides.

The asset counts above are build targets. The placement job must report actual
counts after it resolves building gaps and junction keep-outs. No new record may
push a chunk over 5,000 records, 80,000 LOD0 building/detail triangles, or the
existing 4-family draw target (6 hard cap).

## Per-chunk street character and new-asset targets

`T` = tree count; `R` = railing modules; `F` = fence modules; `B` = benches;
`C` = parked cars. Counts for facade detail and shop sets are driven by actual
frontage width using the loop-wide spacing above.

| Chunk | Distance (m) | Street character / story spot | T | R | F | B | C |
| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 0 | 0-80 | Half Light start/finish and pub | 0 | 0 | 0 | 0 | 3 |
| 1 | 80-160 | Half Light terrace | 0 | 0 | 0 | 0 | 3 |
| 2 | 160-240 | Half Light terrace | 0 | 0 | 0 | 0 | 3 |
| 3 | 240-320 | Daniel's garage mews opening | 0 | 0 | 0 | 0 | 3 |
| 4 | 320-400 | Terrace street | 0 | 0 | 0 | 0 | 3 |
| 5 | 400-480 | Side street / impound approach | 0 | 0 | 8 | 0 | 3 |
| 6 | 480-560 | Impound gate / Camden join | 0 | 0 | 0 | 0 | 3 |
| 7 | 560-640 | Westminster street transition | 0 | 0 | 0 | 0 | 2 |
| 8 | 640-720 | Park strip, north edge | 6 | 27 | 0 | 2 | 2 |
| 9 | 720-800 | Park strip, south edge | 6 | 27 | 0 | 2 | 2 |
| 10 | 800-880 | Stucco terrace return | 0 | 0 | 0 | 0 | 2 |
| 11 | 880-960 | Westminster approach | 0 | 0 | 0 | 0 | 2 |
| 12 | 960-1,040 | Parliament Square approach | 3 | 20 | 0 | 1 | 2 |
| 13 | 1,040-1,120 | Parliament range and tower | 3 | 20 | 0 | 1 | 2 |
| 14 | 1,120-1,200 | South Bank entry | 2 | 26 | 0 | 1 | 3 |
| 15 | 1,200-1,280 | Thames embankment | 2 | 27 | 0 | 1 | 3 |
| 16 | 1,280-1,360 | Thames embankment | 2 | 27 | 0 | 1 | 3 |
| 17 | 1,360-1,440 | London Eye sightline | 2 | 26 | 0 | 1 | 3 |
| 18 | 1,440-1,520 | South Bank street | 2 | 27 | 0 | 1 | 3 |
| 19 | 1,520-1,600 | South Bank bridge approach | 2 | 27 | 0 | 1 | 3 |
| 20 | 1,600-1,680 | Tower Bridge approach | 0 | 24 | 0 | 0 | 3 |
| 21 | 1,680-1,760 | Tower Bridge and City entry | 0 | 30 | 0 | 0 | 2 |
| 22 | 1,760-1,840 | City street / tower frontage | 0 | 0 | 0 | 0 | 2 |
| 23 | 1,840-1,920 | City street | 0 | 0 | 0 | 0 | 2 |
| 24 | 1,920-2,000 | City street | 0 | 0 | 0 | 0 | 2 |
| 25 | 2,000-2,080 | City street | 0 | 0 | 0 | 0 | 2 |
| 26 | 2,080-2,160 | City tunnel / portal | 0 | 0 | 0 | 0 | 2 |
| 27 | 2,160-2,240 | Tunnel exit / film-set approach | 0 | 0 | 0 | 0 | 2 |
| 28 | 2,240-2,320 | Film-set warehouse and yard | 0 | 0 | 18 | 0 | 3 |
| 29 | 2,320-2,400 | Film-set / rail-yard transition | 0 | 0 | 22 | 0 | 3 |
| 30 | 2,400-2,480 | Rail yard shed and fence | 0 | 0 | 22 | 0 | 3 |
| 31 | 2,480-2,560 | Rail yard / dock gate | 0 | 0 | 22 | 0 | 3 |
| 32 | 2,560-2,640 | Dock basin and crane view | 0 | 0 | 0 | 0 | 2 |
| 33 | 2,640-2,720 | Canary Wharf towers | 0 | 0 | 0 | 0 | 2 |
| 34 | 2,720-2,800 | Service-road entry | 0 | 0 | 0 | 0 | 2 |
| 35 | 2,800-2,880 | Service-road exit / Adrian's yard | 0 | 0 | 21 | 0 | 3 |
| 36 | 2,880-2,960 | Adrian's yard boundary | 0 | 0 | 22 | 0 | 3 |
| 37 | 2,960-3,040 | Viaduct return | 0 | 0 | 0 | 0 | 3 |
| 38 | 3,040-3,120 | Viaduct and rail cut | 0 | 0 | 0 | 0 | 3 |
| 39 | 3,120-3,200 | Camden return | 0 | 0 | 0 | 0 | 3 |
| 40 | 3,200-3,280 | Half Light return approach | 0 | 0 | 0 | 0 | 3 |
| 41 | 3,280-3,300 | Finish-line wrap to chunk 0 | 0 | 0 | 0 | 0 | 1 |

The total of the per-chunk table is 30 trees, 308 railings, 135 fence modules,
12 benches, and 107 cars. Chunks 0 and 41 share the finish-line visual boundary;
do not duplicate an asset across the wrap.

## Format and acceptance checks for the placement job

1. Keep all source meshes in `v004/london_street_kit_v004.blend`; exports are in
   `v004/exports/`, and the deterministic build script is in `v004/src/`.
2. Import GLBs through the existing LDN1 importer in a scratch copy only after
   the game checkout is clear. This task did not run the importer.
3. Confirm the exported bounds preserve the dimensions in metres, base pivots
   sit on y=0 in game space, and the GLTF scene reports +Y up.
4. Add a source/licence row for this original kit before importing it into the
   runtime pack. Do not claim external rights or use external textures.
5. LOD0-to-LOD1 swaps share the same pivot and silhouette. Repeated props must
   be merged/instanced by the runtime path, not drawn as individual scene calls.
6. After the full placement pass, record actual per-chunk counts and budgets,
   check the street view and mid-loop screenshots, and run the London perf gate.

## Blender workflow

Built in Blender 5.3.1 headless. This Codex session exposed no Blender-specific
skill package. The build follows the repository's documented Blender modeling,
materials, GLB export, and repeatable build-script conventions. No external
asset or licence was used.
