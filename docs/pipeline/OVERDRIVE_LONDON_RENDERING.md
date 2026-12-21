# Project Overdrive — London slice rendering design

Date: 2026-12-21. Author: Freebuff (Buffy). **Design only.** No game code changed. No shader changed. No Unreal file touched. Unreal stays frozen.

Read with: [OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md), [OVERDRIVE_LONDON_TRACK.md](OVERDRIVE_LONDON_TRACK.md), [OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md), [STRADA_WEB_RENDERING.md](STRADA_WEB_RENDERING.md), [STRADA_WEB_ENVIRONMENT.md](STRADA_WEB_ENVIRONMENT.md).

Game source read (read-only): `game/src` (`route.js`, `road.js`, `surface.js`, `renderer.js`, `light.js`, `climate.js`, `weather.js`, `fidelity.js`, `villages.js`, `nature.js`, `scatter.js`, `landscape.js`, `soil.js`, `verge-ground.js`, `lamp-field.js`, `optics.js`). Code facts below were read from that source on 2026-12-21. Numbers marked **measured** come from `OVERDRIVE_PERF_BASELINE.md`; all other numbers are design targets. Names of new files are proposals, marked "(new)".

Slice assets that exist today: `assets/london/slice/v001`, `v002`, `v003` (GLB + Blender, own work). They are not imported. The game importer for London (`.bin` + atlas) does not exist yet. Look work waits until the assets and the importer exist (section 6).

## 0. Short answer and key numbers

- The London slice uses the **same renderer, same 80 m chunk stream, same road shader, same wet-road mirror, same cube probe, same rain and same post grade**. New are: a London map profile (route + flat city ground), merged building blocks per chunk with 3 LODs and one skyline layer, city ground material built from the existing `hard` shader, a bounded street-lamp pool light list, and a London light style.
- Road stays `roadFrag` (`surface.js`). No shader change is needed to put London on flat ground.
- Buildings are **not scatter records**. They are merged block meshes per chunk (like `villages.js`). Scatter records carry street props, lamps and street trees only. Record cap rises from 3,600 to 5,000 per 80 m chunk.
- Shadows: keep the 110 x 66 x 238 m sun box for the slice. In London dusk rain the sun key is about 0.067, so sun shadow is faint. The readable shadows come from the **4 nearest street lamp pools**. Total local light pools in view: **8**. Car lamps stay analytic (1 player + up to 6 nearby cars in `u.cars[6]`).
- Weather: reuse `climate.js` mode 2 (`Rain`): `rain = 1`, `cover = 0.974`, `damp = 1`. Grade: reuse the `optics.js` develop chain with the Art Bible London values (`contrast 0.10`, `saturation -0.05`, `tint 214,222,238`, `bloom 0.5`, `threshold 1.4`, shafts off in rain, grain `0.0073`).

| Item | Target | Hard cap | Source |
| --- | ---: | ---: | --- |
| LENGTH / sectors | 3,300 m / 6 x 550 m | +-5 m | Track doc L-02 |
| Chunks | 42 x 80 m (chunk 41 is 20 m) | no gap or overlap | Track doc, `route.js` `CHUNK = 80` |
| Chunks visible (Auto / High / Ultra) | 18 / 21 / 27 | same as valley | `fidelity.js` |
| Scatter records per chunk | <= 4,000 typical | 5,000 | Track doc 6.2, `scatter.js` |
| Instanced sets (London) | 28 | 32 | Track doc 6.2 |
| Building LOD0 / LOD1 / LOD2 / skyline tris per chunk | 30-60k / ~6k / <= 500 / 60k total | 80k LOD0; 60k skyline | Track doc 6.2 |
| Building draw calls per chunk per pass | <= 4 | 6 | Track doc 6.2 |
| LOD bands | LOD0 < 120 m, LOD1 120-350 m, LOD2 350-900 m, skyline > 900 m | - | Track doc 6.2 |
| Street lamp pools in view | 8 | 8 | Art Bible 4, 9 |
| Lamp pools that cast shadows | 4 nearest | 4 | Art Bible 4, 9 |
| Texture memory at High | ~445 MB (London on, valley-only atlases off) | 520 MB | Perf gate |
| Frame gate at High | 60 fps, p95 <= 20 ms, p99 <= 25 ms, 0 stalls | see Perf doc | Perf gate |

## 1. How the London city assets plug into the renderer

### 1.1 The 80 m chunk stream (keep as it is)

Today:

- `route.js` sets `CHUNK = 80`. `renderer.js` `stream(d)` takes `c = floor(d / 80)`. It keeps road chunks `[c - rear, c + road]` and drops the rest. `visible(d, back, ahead)` shows a chunk when `offset < ahead && offset + 80 > -back`. Windows from `fidelity.js`: Auto 12 ahead + 6 behind (18), High 14 + 7 (21), Ultra 18 + 9 (27).
- `landscape.js` runs **one worker** (`scatter-worker.js`) with jobs `{kind, index}` for `road`, `grove`, `soil`. It keeps up to 19 packets per kind ahead and `rear + 1` behind. One job in flight.
- `road.js` `corridor(start, materials, packet)` builds one `THREE.Group` per chunk from a packet. Chunks are built on the main thread when the packet is ready. `road-bands.js` merges 5 chunks (400 m) of road strip into 4-6 draws per surface.

London changes (all inside the map profile and chunk loader, no change to the window sizes):

1. **Loop addressing.** `wrap(d) = ((d % 3300) + 3300) % 3300`. Chunk index `i = floor(wrap(d) / 80)`, 42 chunks. Chunk 41 covers 3280..3300 (20 m) and chunk 0 starts at 0. The window is taken modulo 42: rear chunks `c-7..c-1` wrap to `35..41`. A block that sits on the finish line (The Half Light at d = 0) is anchored to one chunk only (see 1.2) so it is never drawn twice at the wrap.
2. **New packet kinds.** `building` (merged block meshes per chunk) and `lamp`/prop instance lists. Add to `Landscape` as `kind` values beside `road` and `grove`; `soil` is off for London (section 2). Worker job order: `road`, then `building`, then `props`.
3. **Building packet.** One packet per chunk holds the merged geometry for LOD0, LOD1 and LOD2 for that chunk, plus bounds. `corridor()` adds one `Group` with child meshes per material family and per LOD. The child meshes use the chunk's world matrix (identity, geometry already in world space, as with road chunks). `release()` disposes buffers.
4. **Draw-window test for blocks.** A block is assigned to the chunk of its **front-left anchor** (`d_anchor`). Geometry may extend past the chunk seam (a 24.4 m terrace on a 80 m grid). Chunk bounds are expanded by 30 m for culling and LOD distance, and `visible()` uses the expanded bounds. No block is split at a seam.
5. **Chunk packet size.** Worker returns transferable typed arrays (position, normal, uv, tone, index, material id per primitive) the same way `road.js` `Batch.packet()` does today. Packet build time target: same as the current Passo Sera road packet (track task L-04/L-06). First 3 chunks around the start grid are pre-built during the London load.

### 1.2 Instanced sets (props, lamps, trees)

Reuse the `nature.js` / `scatter.js` pipeline for repeating objects. One `THREE.InstancedMesh` per set. Per-instance matrix + colour + `info` float + id as today (`STRIDE = 20`). In London, valley-only sets are off.

| Set group | London sets | Geometry | Notes |
| --- | --- | ---: | --- |
| Street trees | 3 (hero, middle crown, far card) | reuse tree ids 0-4, 18-22, 17 | Park strip and Parliament Square only; same LOD chain as the valley |
| Street lamp (Victorian / modern) | 2 (LOD0, LOD1) or 1 set with dither LOD | `street_lamp_london_v001.glb` (562 tris, LOD1 102 tris) | One lamp = one pool origin at the `LampPoint` empty (0, 0, 4.78 m); glass is emissive in the kit atlas |
| Pavement / kerb kit | not instanced | merged into chunk `hard` mesh | `pavement_kit_v001.glb` 1,700 tris, or ribbon strip built in `road.js` (section 2) |
| Flat furniture (bollard, bin, bench, railings, phone box, post box, bus stop, traffic light) | 5-6 sets by family (or one set per family with shared kit atlas) | v002 LOD0/LOD1 meshes, 44-420 tris each | One kit atlas (flat colours + 3 small 512 pages: signs, bus flag, phone strip) |
| Parked cars | 2 sets (near, far lite) | traffic LITE meshes (12-15k tris) | Static cars along the kerb; not `Motor` instances |
| Park ground cover (grass, low plants) | off for slice | - | Keep valley ids 11-16 only for the park strip if needed |

- **Set count.** Valley uses 24 sets (34 ids, some unused on a track). London enables: 3 tree sets + 2 lamp sets + 6 furniture sets + 2 parked car sets = 13 sets, plus up to 8 valley sets if the park strip needs them. Total 21-28, inside target 28 / cap 32.
- **Selection and culling.** `Nature.populate(d, ...)` rebuilds when the car moved 5.5 m or the view/density/orbit changed. It scans the chunk window and frustum-culls (`grove-view.js`). Each instanced set has fixed capacity. London caps: lamps 240, railings 400, bollards/bins/benches 300, phone/post/bus/signal 60, parked cars 120, street trees same as valley. A survey assert checks total instances per chunk <= 5,000 records.
- **Lamp pool metadata.** The instanced lamp set carries the pool origin in its instance data (`LampPoint`). The renderer reads the nearest 8 instances from the selected lamp set each frame (section 3.3). An instanced lamp with no selected slot still shows its emissive glass; it gets no pool.
- **Emissive and shadow.** Lamp glass, signal red lens and window glass are not shadow casters (Art Bible: no shadow pass on transparent FX; emissive-only parts are skipped in the `MeshDepthMaterial` shadow pass). Lamp posts, bins and railings do cast.

### 1.3 Scatter record cap: 3,600 to 5,000

- Today `scatter.js` allocates `records = new Float32Array(3600 * STRIDE)` and throws `"Too many habitat instances"` above 3,600. Max seen in the valley is 3,304 (chunk 94).
- London raises the cap to **5,000** records per 80 m chunk for the city pack (track doc 6.2). The buffer size comes from the track profile (`recordsPerChunk`), not a constant; Passo Sera keeps 3,600.
- Expected load per London slice chunk: about 6-10 terraces (2 sides), 12-20 lamps, 20-40 furniture pieces, 4-8 parked cars, 0-6 street trees = about 60-120 records per chunk. The lift of the cap is for the dense sectors (Docklands, City props) and for park foliage, not for the slice street. Buildings are **not** in records.
- Cost check: 5,000 x 20 floats x 4 bytes = 400 kB per chunk packet; 19 packets ahead + rear = about 9 MB of worker memory. Same order as today.

### 1.4 Draw call merging per chunk and per material

Rule: **one merged mesh per material family per 80 m chunk per pass.** Never one draw per window, cornice or house.

Material families for London buildings (from the slice asset READMEs):

| Family | Contents | Atlas | Draws per chunk (LOD0) |
| --- | --- | --- | ---: |
| Masonry | 7 facade tones (dark brick, stock brick, render, stone, portland, concrete, slate) and shopfront brick/wood | one masonry atlas, <= 2,048 px sRGB, tone regions | 1 |
| Trim / flat kit | portland trim, cream trim, charcoal wood, oxblood door, slate roof, terracotta, iron; furniture flat colours | one trim atlas, 1,024 px (can share the props kit atlas) | 1 |
| Lit glass / emissive | window panes, lit panes, Half Light glow panels, lamp glass, sign cores | data map from the masonry atlas alpha or a 2,048 px data atlas | 1 |
| Hero unique (optional) | The Half Light front (3 maps) and any landmark with its own 2,048 texture in the chunk | own texture | 1-2 per chunk where present |

- LOD0: 3 draws per chunk normally, 4 with a hero front. Cap 4, hard 6.
- LOD1: 2 draws (masonry + trim/glass merged; no normal-map trick, same atlas).
- LOD2: 1 draw (one merged silhouette mesh, one flat atlas or no texture).
- **Same merge rule for the whole track**: 42 chunks x 4 draws at LOD0 if all were near. Only 3 chunks are ever LOD0 at once (120 m band), so the building budget in view is small.
- The importer splits the GLB primitives by material and bakes them into the three families (see section 6). The 16 materials on the v001 terrace and the 7 materials on v002 props do not become game materials.

### 1.5 Building LOD bands and the 120 m swap

Per chunk keep three child meshes per material family: LOD0, LOD1, LOD2. One merged skyline layer is a single world-fixed mesh outside the chunk system.

| Band | Distance camera to chunk bounds | Geometry | Drawn in |
| --- | --- | ---: | --- |
| LOD0 | < 120 m | full facade: bays, frames, sills, cornices, chimneys, pots, shop fronts (target 30-60k tris per chunk, cap 80k) | main, shadow |
| LOD1 | 120-350 m | boxes + flat window / door / shop quads; same 7 tone tiles; 392 tris per 24.4 m parade | main, mirror |
| LOD2 | 350-900 m | merged silhouette per chunk: roof line, parapet, chimney blocks, tower masses; no small trim | main, probe |
| Skyline | > 900 m | 1-2 meshes: own landmark silhouettes + distant tower blocks; <= 60k tris; 1 draw | main, probe |

**The 120 m swap.**

- Distance is measured from the active pass camera to the chunk's expanded bounding box (nearest point, not centre). Per pass:
  - Main: bands as the table.
  - Shadow: LOD0 only inside the sun box window (chunk window `visible(anchor, 77, 162)`).
  - Mirror: LOD1 only for every chunk whose geometry is within 267 m of the car. Never LOD0 in the mirror (wet road mirror is 720 x 405 mip-mapped and blurred; LOD0 detail is invisible). Never skyline in the mirror (the road reflection fades to zero at 201 m, `surface.js` `roadFrag`). LOD2 is not needed in the mirror either: use LOD1 from 0 to 267 m, but only for chunks inside the mirror's forward 267 m and rear 79 m.
  - Probe: LOD2 and the skyline only (cube faces are 256-512 px, blurred in paint and glass).
- Hysteresis: switch LOD0 -> LOD1 when the camera passes 120 m, switch back at 114 m. LOD1 -> LOD2 at 350 m, back at 340 m. LOD2 -> skyline at 900 m, back at 880 m. Hysteresis stops flicker when the camera sits at a band edge.
- No cross-fade on buildings. Opaque facades dissolve badly in a dither and cost a second mesh in the pass. Pop is prevented by: LOD1 bounds = LOD0 bounds within 0.15 m on roofline and wall planes, same origin, same tone atlas (so colour and UV match), and the swap distance is far enough (120 m at 60 fps and 51-85 degree FOV puts a 10 m wall under about 55 px).
- Swap work is two `visible` flags on cached child meshes. Cost is negligible. Evaluate in `visible()` or once per chunk change, not by rebuilding geometry.
- In full London rain, fog thickness is `0.00082 + 0.00581 * rainCloud`; at cover 0.974 it is about `0.00648 / m` (e-folding 154 m). LOD2 and skyline are mostly seen through fog in rain and clear in After rain / Dry. Both bands are still built and tested in Dry.

## 2. City ground versus the valley terrain

### 2.1 What the valley does today

- Height is one analytic function `terrainHeight(d, l)` in `route.js`. `groundPoint(d, l, h)` = `sidePoint(d, l, h)` + `terrainHeight`. Road, terrain bank, scatter, soil, signs, rocks and sites all call it.
- `verge-ground.js` `cuts[]` has 33 lateral offsets from 4.235 to 468 m. `road.js` builds a bank mesh per 80 m chunk: 33 x 41 vertices per side, 2,560 triangles per side, **5,120 triangles per chunk** plus 480 road triangles.
- The bank uses `groundFrag` (`surface.js`): sandstone, rock (`schist.png`), slate, strata, moss, duff from `bosco.bin`, snow zone, far colour from `groves.png`, water discard at y < 0.3.
- `soil.js` builds a 432 x 432 contact field per chunk group (3 px/m) from `cuts` and `scatter` casters.
- `crinale.js` draws the far mountain; `basin.js` / `riva.js` the lake and shore; `alpine.js` snow poles and snow material. `renderer.js` also updates `forte`, `cascade`, `observatory`, `porto`, `wings`, `funivia`, `stella` every frame.

### 2.2 How to switch terrain and scatter off for London without touching the shader

Use a **map profile** selected at map load (the map pack in `src/maps/london/`, track doc L-02). No shader edit.

1. **Route profile.** The map pack exports the same API as `route.js`: `LENGTH`, `STAGE`, `CHUNK`, `PAVE`, `sections`, `roadPoint`, `sidePoint`, `groundPoint`, `terrainHeight`, `heading`, `grade`, `altitude`, `bank`, `curve`, lists (`tunnels`, `bridges`, `towns`, `creeks`, `forests` = empty for London, plus new `blocks`, `yard`, `sideStreets`, `lamps`). Valley `route.js` stays as `src/maps/passo-sera.js` with its tables unchanged.
2. **London `terrainHeight(d, l)`** (replaces the mountain branch for the London profile):
   - `|l| <= 4.585 m`: road ribbon (handled by `road.js`; `terrainHeight` returns `altitude(d) + bank(d) * l - 0.00117 * l * l`, the same camber as today).
   - `4.585 < |l| <= 4.785 m`: kerb, rises to `+0.12 m` (0.2 m kerb stone).
   - `4.785 < |l| <= 9.0 m`: pavement at `+0.12 m` (4.2 m wide), flat crossfall (or 1:40 fall away from the building line for drainage, max 0.04 m).
   - `9.0 < |l| <= 60 m`: yard / ground behind the building line at `+0.12 m`, flat, hidden by buildings. No hill, no lake drop to -7 m, no cliff, no snow, no forest bank.
   - Exceptions inside the slice: dropped kerbs at Daniel's garage mews (d ~ 250 m) and the impound gate (d ~ 480 m) drop the kerb to `+0.03 m` over 4 m; side-street mouth at d ~ 410 m has a 12 m wide dropped kerb. No water or bridge in the slice (0-1,100 m).
3. **City `cuts[]`.** Replace the 33 valley offsets with 10: `[4.585, 4.685, 4.785, 6.0, 7.5, 9.0, 12, 20, 40, 60]`. Bank mesh per chunk drops from 5,120 triangles to 1,440 (2 sides x 9 quads x 40 rows x 2 tris). Geometry beyond 60 m is not built for the slice (buildings and fog hide it). Outside the slice (Phase F) add a river wall cut at 11 m and a water plane where needed.
4. **Ground material: use the existing `hard` shader, not `groundFrag`.** `surface.js` `hardFrag` is a general opaque surface shader on the same `worldVertex` + `common` block. It takes base colour in `paint` (`tone` attribute), a specular amount in `coord.x`, a glow in `coord.y`, adds `chip.png` grain, ambient light, key light, sky bounce specular and `aerial()` fog. The London profile assigns the `hill` slot to the existing `hard` material and builds the pavement, kerb and yard ground into it:
   - Kerb: `paint = (164, 162, 154) / 255` (v002 kit colour), `coord.x = 0.32`.
   - Pavement flags: `paint = (146, 144, 138) / 255` and the second flag tone `(136, 134, 128) / 255` in a 2 m checker like the v002 kit, `coord.x = 0.30`. In rain the pavement gets the sky/bounce specular from `hardFrag`, which gives a cool wet sheen without any shader change.
   - Yard / tarmac behind the building line: `paint = wet asphalt base (0.321, 0.317, 0.318)` in shader units, `coord.x = 0.22`.
   - **No `groundFrag`, no `schist.png`, no `slate.png`, no `bosco.bin`, no `groves.png`, no snow.** The heavy mountain ground shader and its textures are not loaded for London.
5. **Puddles and standing water on the pavement.** `hardFrag` has no puddle formula. Standing water on flags and yards comes from flat decal quads (own `SM_London_Decal_*` puddle/damp meshes, 0.005 m above the ground) placed by the importer/scatter, plus the road's own puddles. A later shader task (L-05, not this one) can add a damp term to `hardFrag` or a pavement material; the slice does not depend on it.
6. **Scatter off for the valley systems.** The London profile returns empty `forests`, `creeks`, `tunnels`, `bridges`, `towns` and sets a flag `city = true`. Then:
   - `scatter.js` London branch emits only London sets (section 1.2): no rocks, scree, ferns, meadow, understory or footholds.
   - `soil.js` / `soil-view.js` off (`Landscape` skips `soil` jobs, `renderer.soil.update` no-op). Contact darkening comes from the sun shadow and `hardFrag` ambient; puddles come from decals.
   - `alpine.js`, `basin.js`, `riva.js`, `crinale.js`, `ivy.js`, `sprigs.js`, `understory.js`, `forte`, `cascade`, `observatory`, `porto`, `funivia`, `stella`, `villages` are not constructed or not updated for London. Their textures are not loaded (saves texture memory, section 3.5).
   - `nature.js` still runs for street trees and the park strip, with the London profile's set list.
7. **Road paint.** `roadFrag` draws only Italian edge lines and centre dashes today (`surface.js`, l = +-3.937 m, 9 m centre cycle). In the slice, UK paint (double yellow, zebra, stop line, give way, box junction, bus stop box, arrows) is a separate later shader task (L-05) inside `roadFrag` or as flat paint quads from `uk_road_paint_set_v001.glb` (43 tris) laid 0.006 m over the road. This design assumes the quads for the first import (no shader change), then the in-shader UK layer in L-05. The wet-road look does not change either way.
8. **Kerb detail.** The kerb ribbon and gutter grates are part of the chunk `hard` mesh, like today's right-side kerb and drains (`road.js`, `roadworks.js`). Both sides in London.

Check target (task L-04): no hole at the road edge along 0-1,100 m; pavement top flush with kerb top (+-5 mm); contact shadow works; no mountain or snow texture anywhere; London worker packet builds in under the Passo Sera packet time.

## 3. Shadows and light

### 3.1 The 110 x 66 m shadow box versus a city street

Today (`renderer.js` `shadow()`):

- `shadowCamera = OrthographicCamera(-55, 55, 33, -33, 1, 238)`: a **110 m wide x 66 m tall** box in light space, 238 m deep (near 1). It is centred at `roadPoint(anchor + 28, 0, 3.8)`, placed 116 m back along the sun direction. `dir.y = mix(.537, .354, dusk)`: a sun 20-32 degrees up.
- The `SunCache` atlas is 1,280-3,840 px by preset (2,304 at High), two maps cross-faded, refreshed every ~19.65 m of travel and split over two frames. The shadow pass renders chunks `visible(anchor, 77, 162)` with `MeshDepthMaterial` and a vegetation depth pass.
- In London dusk rain the weather `cover = 0.974` multiplies `keyLight` by `1 - 0.933 * 0.974 = 0.091` in `light.js` (Art Bible target key x 0.067 after the London style trim). There is no sun disc. So the sun shadow map is nearly invisible on London (it reads as soft contact darkening under cars and awnings only).

Design decision for the slice: **keep the sun shadow box at 110 x 66 x 238 m.** Do not enlarge it to 140 x 90 x 260 m for the first slice (the earlier track doc estimate in section 6.3). With key x ~0.067, a bigger sun box costs shadow-pass pixels and draw calls for no visible gain. Revisit only if London gets a dry golden-hour or sunset preset with a visible sun. The shadow box still matters for: (1) the car and prop contact shadows under the low sky key, (2) `air.js` cavity sampling (ambient occlusion from `shadeDepth`), (3) `meaning` of lit faces. Buildings inside the 110 x 66 m box around the car cast under the sky key; that is enough.

- Shadow pass content in London: chunks in the box at **LOD0 only**, emissive glass and lamp glass skipped, street props and cars included, ground not drawn (hard ground receives). Target: <= 40 draw calls, <= 400k triangles (track doc 6.2). With 2-3 chunks in the box at 4 calls each + props 6 + cars 4-6, this is about 20-25 calls.
- The block grid: 110 m width covers both rows of a street and the roofs of 4-6 storey buildings (about 14-19 m tall) at sun elevation 20-32 degrees. In the slice street (road 9.2 m + 2 pavements 8.4 m + buildings 7.2-9 m deep each side = about 32-36 m wall to wall) the whole street section fits the 66 m box height in light space; along the street the box covers about 110 m. That is one and a half chunks. Good enough for the contact shadows we want at dusk.

### 3.2 Light caps: 4 shadow casters and 8 pool caps

Art Bible rules (sections 4 and 9): one sun shadow; **max 4 shadow casters total**; **max 8 local light pools in view**; only the **4 nearest** lamp pools cast shadows; far lamps analytic only.

Design:

1. **The 8 street pools.** One bounded array `lampPools[8]` (vec4 position + radius, vec3 colour + intensity as needed) in the shared uniform block. Each frame `renderer.js` (new `collectPools()` beside `collectLamps()` in `lamp-field.js`) takes the nearest 8 pool origins from the selected lamp sets and wall/shop fixtures, weighted by distance to the camera and in the view cone. Each slot holds: world position (from `LampPoint` or fixture anchor), colour, intensity, radius, kind (sodium, LED, shop spill, wall lamp), and a flag "shadow". Empty slots sit at (0, 0, 1e4) intensity 0, like `u.cars[6]` does today.
2. **The 4 shadow casters.** The 4 nearest pools with the flag get a shadow tile. One depth atlas of 2 x 2 tiles (512 x 512 each at High, smaller at Auto), `DepthTexture` with `compareFunction = LessEqualCompare`, same technique as `SunCache`. Each tile is a spot view from the lamp head (`LampPoint`, 4.78 m up) down and outward onto the pavement and road (cone about 75-90 degrees, range 24 m). Refreshed when the pool set changes or the car moved 5 m; capped at 2 tile redraws per frame. Total shadow-casting lights = 1 sun shadow + 4 lamp spot tiles; total shadow casters = 4 (the rule's meaning: 4 local casters; the sun shadow is the one sun map).
3. **Cost.** 4 tiles x a few casters (cars 4-6, props, 1-2 near walls) = about 8-14 small draw calls per frame only when a tile refreshes, about 512 x 512 depth raster each. Small next to the 2304 x 2304 sun map.
4. **Far lamps, analytic only.** Lamps beyond the 8 pools show only the emissive glass (instanced lamp mesh) and no pool light. Between 80 and 200 m the road still picks them up as bright glass specks in the wet mirror; this is cheap and reads as a street of lamps. No dynamic light is created per lamp; no `THREE.PointLight` or `SpotLight` objects (same principle as car lamps today: analytic, not light objects). Use the same uniform path for `hardFrag`-based ground, the London facade material, the sign and car shaders.
5. **Car headlights stay separate and bounded.** Today `glint` / `localLight` in `surface.js` computes 1 player light pair + `u.cars[6]` local car positions (up to 6 nearby traffic/rival cars, filled in `renderer.js` `updateTraffic`), tail brake mask, road-fog cone. Keep exactly this. Car lamps are analytic and do not count against the 8 street pools. Cap: 1 player + 6 nearby cars, as today. Traffic drawn only within +-278 m of the car (`updateTraffic`); rival cars in a race use the same pool.

### 3.3 Street lamp pools

- **Fixtures.** `street_lamp_london_v001.glb` (Victorian, 562 tris, LOD1 102) and modern lamps, both with an empty `LampPoint` at (0, 0, 4.78 m). One lamp = one pool origin (v002 README). Plus the Half Light's two wall lamps and its shop-window spill (fixtures in the hero asset) and the garage strip light in the mews.
- **Colours (Art Bible):** sodium lamps `255,196,120`; LED white `235,240,255`; shop windows `255,214,170`; garage work lamp warm `255,228,196`. Pool colour in shader units = RGB / 255, multiplied by `dusk` and `lampsOn` (same inputs as today's sign and car lamp logic) so the pools are off in daylight presets.
- **Placement.** Lamps every ~25-30 m per side in the slice street, alternating sides where the street is narrow; three Victorian lamps outside The Half Light (v002 placement rule, track doc 4.2 item 8); modern lamps further down. Keep the count such that at most 8 are within about 45 m of the camera (a pool radius of about 14-18 m). Survey asserts: no more than 8 pools within the radius sum.
- **Shape.** A pool is a soft radial/elliptical warm wash on the road (in the `glint`/road lighting) and on the pavement and lower facade (hardFrag and London facade material). No new geometry: a lamp pool is light, not a glow quad. The fixture glass is the only bright source (no glow without a lamp, Art Bible).
- **Puddles.** Pools are strongest in puddle areas because the wet road mirrors the bright lamp glass and lit windows (mirror pass) and adds the specular lobe. That is the "warm sodium pools on cool wet streets" look without any new road shader.
- **Window glow.** The London building material adds warm windows, not a pool light: each pane samples a lit mask from the data atlas. About **30% of panes lit**, per pane, fixed pattern per house (Art Bible; v001 fixed 3/10). Lit colour `255,214,170` at emission 2.2 (slice asset value; Half Light glow `255,230,184` / `255,192,120` at 1.6 / 3.2). Formula follows the existing `villages.js` shader pattern: `inside = warm * (lit) * (dusk * 0.65 + lampsOn * 0.35)` added to the glass base, then `aerial()`. Lit windows are in the main, mirror and probe passes so they reflect in the wet road. They are not in the shadow pass. No full row lit, no full row dark.
- **Half Light glow panels.** The 4 glow nodes are emissive-only (sign, hanging sign, two wall lamps), 598 tris of flat quads. Draw them in the lit-glass/emissive family, no shadow pass. The sign text is readable at 20 m and legible as a warm sign at 80 m.

### 3.4 Mirror and probe passes for wet streets

- **Mirror (`renderer.js` `mirror()`).** Planar camera reflected about the road plane (`roadPoint`, grade, bank normal), 4 degrees wider FOV, target 720 x 405 scaled by `mirrorScale` (High 0.64, Auto adaptive <= 0.712 parked), `passId = 1`. Adaptive mode scissors to the screen rows the road covers (`reflectionBand`). It runs when `damp > 0.001` (always in London Rain) or on a reframe. London changes:
  - Buildings: **LOD1 only**, chunks within 267 m forward and 79 m rear of the car. No LOD0, no LOD2, no skyline (road reflection fades out at 201 m in `roadFrag`).
  - Lit windows, lamp glass, Half Light glow, signs and street props: drawn. This is what makes wet London read.
  - Emissive ground FX (rain streaks layer 2) are not in mirror layers (mirror camera enables layers 3, 4, 5, 8 plus default 0; rain is layer 2). Keep it so.
  - Budget: <= 80 calls, <= 300k triangles (track doc 6.2). Estimate: buildings 4 chunks x 2 calls (LOD1 masonry + trim/glass) = 8, road strips 4-6, props 6-10, traffic 4-8, player reflector 1-2, sky 1-2: about 25-40 calls.
- **Cube probe (`renderer.js` `reflections()`).** Cube camera at car position + 1.224 m, 256-512 px per preset (320 High), 6 faces mip-mapped, full update when the car moved > 10 m or on force/cuts, else one face per 8-frame order (`[2,4,0,5,2,1,4,3]`), `passId = 2`. London changes:
  - Buildings: **LOD2 + skyline only** (2-3 draws), plus road, props, lamp glass and lit windows. LOD0/LOD1 are wasted in a 320 px blurred cube.
  - `roadFrag` passId > 1.5 fills the lower hemisphere with local pavement; keep.
  - Budget: <= 20 calls per probe face; typical one face per frame = <= 20 calls, full update once per 10 m.
- **Wet street look.** No change to the road shader's wet logic: `wet = damp * (1 - inside * .442)`, `puddle = smoothstep(.643, .783, water + .029 * rain) * wet`, mirror mix reflectivity formula, rings in rain, all stay. Puddles sit at the road crown edges, not on the driving line (Art Bible 1), because `water` comes from the existing `weather.png` G + `fields.png` + shoulder term. New street decals (grated drains at the gutters, damp patches) sit flush at +0.005 m and use the existing hard material.
- **Mirror refresh cadence.** Keep `reflectionSchedule()` in `fidelity.js`. At High with scale 1.0 the mirror redraws every frame or every other frame by movement (`roadTravel > 1.636` or heading change > 0.072). Do not add a London special case.

### 3.5 Texture memory with London on

- London atlases (decoded RGBA + mip chain, estimate): masonry 2,048^2 = 22.4 MB; data/emissive 2,048^2 = 22.4 MB; trim + props kit 1,024^2 = 5.6 MB; sign sheet 1,024^2 = 5.6 MB; bus flag + phone strip 512^2 x 2 = 2.8 MB; skyline/ground helper 1,024^2 = 5.6 MB. Total about **64 MB**.
- London does **not** load the valley-only atlases: `villages.webp` (about 50 MB decoded), `tunnels`, `bridges`, `forte`, `stella`, `luce`/`tramonto`/`aretes` can stay (sky: London sky uses sky LUTs `luce`/`tramonto`; `aretes` mountain panorama is not needed but is in the shared surface set). The measured High baseline is 436.6 MB with all valley textures (442.2 MB cockpit). London = valley shared set minus valley sites plus 64 MB = about **445-460 MB** at High, inside the 520 MB gate. Auto and High texture numbers must be re-measured with the probe (texture gate is per milestone).

## 4. Night and rain on London

### 4.1 Values reused from the existing code and Art Bible

| Item | Value | Where it lives now / what to do |
| --- | --- | --- |
| Weather | `Rain` (prefs `weather = 2`) | `climate.js` mode 2: `rain = 1`, `cover = 0.974`, `damp = 1`. No change. London default preset selects it. |
| Sky / time | London dusk-into-night, 19:05, sun hidden, overcast | New LightRig style `'london'` (or a map preset) instead of `journey`/`afternoon`/`sunset`. Sets `dusk` near 1 (use 0.90-1.0; tune in look work, not now). |
| Sky cover | `cover = 0.974` | `light.js` cover branch already cuts key and shifts bounce/mist; London style trims the result to the Art Bible numbers below. |
| Key light | sky only, about `0.067` of base | Art Bible London dusk rain. `light.js` gives `1 - 0.933 * 0.974 = 0.091`; London style scale 0.74 on key to reach ~0.067. No shader change. |
| Bounce / ambient | `66, 72, 86` | Art Bible table. Set in the London style (`0.259, 0.282, 0.337` shader units). |
| Mist / fog tint | `118, 126, 144`; thickness `0.00082 + 0.00581 * rain` | `light.js` mist uniform; `common` `aerial = 1 - exp(-dist * thick)`. No change. |
| Specular scale | `0.9` | London style / optics input. |
| Grade | contrast `0.10`, saturation `-0.05`, tint `214, 222, 238` | `optics.js` develop chain. Keep the fixed display-referred equation (`c=(c-.345)*1.087+.351`, shoulder above .746, grain .0073). Set the London style constants (sat offset, tint, contrast trim) through the existing uniform block, not by a new post shader. |
| Bloom | `0.5`, threshold `1.4` | `optics.js` isolate/final uniforms; London style sets these. Tail-light red mask stays. |
| Sun shafts | off | Already disabled when `rain > 0.945` and in tunnel; London Rain reaches it. Overcast gets soft haze, not shafts. |
| Rain geometry | 17,736 instanced streak quads in a 32 x 16 x 32 m cell | `weather.js` `Rainfall`. Keep cap and density; in London the `canopy` uniform (today `u.forest`, a blend over forest ranges) is driven by the London cover map instead: 0 on open street, up to 0.35 under street trees and the park strip, so streaks thin under trees. No shader change. |
| Wet road | `roadFrag` wet, puddles, rings, mirror | Unchanged. `damp = 1`, `rain = 1` as measured in the v2 baseline rain cell (60.0 fps, p95 17.3 ms at High). |
| Tunnel shade | `under` 0.452 rule | Not needed in the slice; keep for the City tunnel in Phase F. |
| Car lamps | headlight `255,241,214`, tail `255,48,44` + red bloom | Existing analytic lights; unchanged. |
| Lamp colours | sodium `255,196,120`, LED `235,240,255`, windows `255,214,170` | Art Bible; shared by lamp pools and window glow. |
| Tonemapping | none; display-referred sRGB-like; no auto exposure | Keep. Fixed exposure per preset. |

### 4.2 What the first London shots must show

1. **One wet black road** takes most of the lower frame and mirrors the real scene: warm lamp glass, lit windows, red tail bar, the Half Light sign. Puddles at the crown edges; lane paint readable through the water; rain streaks visible but never hide the lane lines or the car silhouette.
2. **One clear key light per frame:** cool overcast sky, one warm sodium pool as the key on the road, warm windows above. Never two equal warm keys from both sides.
3. **Grey, muted frame, one warm or red accent:** slate, gunmetal, wet black road, brick tones from the 7 facade tones; the accent is a sodium pool, a lit window, the Half Light oxblood, or the red tail bar. No rainbow neon, no coloured fog.
4. **The car reads first**, then the road ahead. Paint reflects the street through the probe; taillights bloom red but do not tint the brick.
5. **London reads as London in one frame:** terrace roofline with chimneys and pots, sash windows about 30% lit, shopfronts and sign, wet pavements with kerbs, street lamps with visible fixtures, no Italian texture or mountain shape anywhere.
6. **The landmark reads:** Elizabeth Tower and the Parliament range as a silhouette with a lit clock dial at 400 m through haze, and with stone/brick detail and a warm dial at 150 m. No sun disc. The skyline layer shows distant towers in Dry / After rain, soft shapes in Rain.
7. **No flat light and no black crush:** facade shadow sides keep form (ambient 66,72,86); car paint keeps a highlight; blacks in coats and walls stay above about 18,18,20.
8. **Money shot target:** the Half Light street at d ~ 60-100 m, half-light pub front on the right, terrace rows, lamps receding, wet road with warm pools and reflected windows, the tower faint at the end of the street. This is the London answer to `Strada.png`.

## 5. Visual acceptance checklist for the slice

Every shot on the target laptop: Chrome for Testing (headless), **1440 x 810, DPR 1**, **High** preset, dynamic resolution on, London default preset (Rain, dusk-rain, 19:05), HUD hidden for comparison shots, fresh page. Save PNG and JSON metrics under `reviews/london_slice/v004_<shot>.png` (or the next version folder). Use `tools/strada/perf-probe.mjs` for the frame numbers and a still capture (same Playwright setup; the probe needs a London `--case` entry when the map exists).

### 5.1 The five required shots

| # | Shot | Camera / place | Sample | What it must show |
| --- | --- | --- | ---: | --- |
| S1 | **Street level still** | Photo/parked camera on the pavement outside The Half Light, eye 1.7 m, looking along Sector 1 toward the tower, d ~ 40 m, car in the left foreground, photo mode full resolution | 1 still (frame metrics from 3 s still sample) | Half Light sign readable, 30% windows lit, 2-3 lamp pools, wet road mirror, tower silhouette at the end, no HUD |
| S2 | **Chase** | Default chase camera (12-15 m back, 4.5 m high, FOV 70) driving d = 0 to 250 m at 50-60 km/h, throttle held, rain | 8 s, ~400 m | Car reads first, road ahead, lamp pools passing, rain streaks not hiding lines, mirror shows street |
| S3 | **Overhead** | Orbit camera above the street: d = 120 m, l = 0, height 45 m, pitch 35 degrees down, camera yaw along the street, Photo camera with sweep off (still) | 3 s still, 3 s sample | Roofscape, chimneys, terrace rhythm, street width, pavement and kerb both sides, pools on wet road, no gaps or floating blocks, no LOD pop in the still |
| S4 | **Rain night** | Chase camera at d = 60 m, heavy Rain, 3/4 rear view into a lamp pool and a lit shopfront, car stationary (lamps on, brake light on) and a second take rolling at 80 km/h | 8 s | Puddles with lamp and window reflections, rings, red tail bloom with red accent rule, wet pavement sheen, darkest shadows keep detail, rain arc visible |
| S5 | **Landmark** | Two stills: (a) road at d = 700 m looking ahead to Elizabeth Tower at about 400 m; (b) Parliament Square at d = 1,000 m, tower and palace at about 150 m, lit dial | 1 still each | Silhouette at 400 m through haze; stone, dial, windows and roof detail at 150 m; no pop between LODs in a 5 s push-in |

### 5.2 Numbers each shot must pass

The pass/fail gate is `OVERDRIVE_PERF_BASELINE.md` section 4, High column (slice milestone):

| Check | Limit | Notes |
| --- | ---: | --- |
| Median frame time | <= 16.7 ms | from presented frame intervals |
| P95 frame time | <= 20.0 ms | |
| P99 frame time | <= 25.0 ms | |
| Average FPS | >= 58.0 | |
| Frames over 33 ms | <= 1% of frames | 0 for cinematic shots |
| Stalls over 150 ms | 0 | |
| Draw calls, median / max | <= 250 / <= 350 | S2/S4 main pass; S3 overhead and S5 same limit |
| Triangles, median / max | <= 1.5M / <= 2.0M | S3 overhead must not break it; if it does, raise LOD thresholds or cut LOD0 distance, never the shader |
| Texture memory estimate | <= 520 MB | probe WebGL texture hook |
| JS heap used | <= 350 MB | |

Per-shot content numbers (look checks, pass/fail by a human reviewer using a colour picker / pixel count on the PNG):

| Check | Target | Tolerance |
| --- | ---: | ---: |
| Road share of lower frame, S1/S2/S4 | >= 35% of image height in the lower frame | -5% |
| Lit window panes on visible facades | about 30% | 20-40% per terrace row |
| Visible lamp pools | <= 8 in view at once, <= 4 casting shadows | hard |
| Lamps with a visible fixture | 100% (no glow without a lamp) | hard |
| Warm pool colour (road hit, unclipped) | around 255, 196, 120 sodium | +-12 per channel under the grade |
| Window glow colour | 255, 214, 170 | +-12 |
| Wet asphalt sample (road, no mirror) | 28, 29, 33 base, darker in shadow | read from shader base; check no pink/blue cast beyond grade tint |
| Bounce / ambient in shadows | cool, around 66, 72, 86 feel | no crushed black; shadow detail visible |
| Clipped whites on road, facade, sky | 0% outside the sunless sky and lamp cores | < 0.2% of pixels |
| Console errors, failed requests | 0 | hard |
| LOD pop in S2 | 0 visible swaps at 120 m (record 10 s clip at 60 fps and step frames) | hard |
| Ground seam holes along d = 0-250 m | 0 | hard |
| Italian assets or textures in frame | 0 (no `villages`, `tunnels`, `crinale` mountain, snow) | hard |
| Coloured fog, rainbow bloom, lens flare, sun disc/shafts | 0 | hard |

### 5.3 How shots are compared with `Strada.png` and the Art Bible

- **Reference picture:** `scratch/strada/repo/media/Strada.png` (target copy also `game/media/Strada.png`). It is the look bar, not a pixel-match target: the London road has city walls and lamps instead of trees and sun shafts.
- **Blind side-by-side, 100% zoom, 1440 x 810:** S1 and S4 are placed beside `Strada.png`. Reviewer scores the four Art Bible identity points (wet black road mirrors the scene; one clear key light; grey muted frame with one warm/red accent; car reads first) as pass or fail per shot. All four must pass for S1, S2, S4 (car must read in S3/S5 too if in frame).
- **Art Bible checklist (section 11):** run all 10 quick checks on every shot. Any fail is a bug with a named shot and reason.
- **Art Bible London rules (section 4):** 7 facade tones only, 30% windows, lamp colours, max 8 pools / 4 casters, oxblood Half Light front, the one-accent rule, glass towers only at Canary Wharf (none in the slice), no brand or real symbol.
- **Art Bible values (section 6):** compare the render against the London dusk-rain column (key x 0.067, bounce 66,72,86, mist 118,126,144, grade contrast 0.10, sat -0.05, tint 214,222,238, bloom 0.5 threshold 1.4, shafts off). Check by shader uniform readout (probe can print uniforms) and by pixel samples, not by eye alone.
- **Lens and camera:** S2 uses the default chase camera (Art Bible 7: 12-15 m back, 4.5 m high, FOV 70-85, no blur, no chromatic aberration, no vignette beyond the grade). S1/S3/S5 are Photo mode stills, full resolution, no crop.
- **Record:** one table row per shot with: file, preset, sample length, fps, median/p95/p99, >33 ms count, calls med/max, tris med/max, texture MB, heap MB, pass/fail per check, reviewer and date. No number, no pass.

## 6. Integration order

Design only now. Look work waits until the London assets and the importer exist (Aryan rule).

### 6.1 Must be true before the first London asset is imported into the game

In order:

1. **Map pack L-02 exists in a branch.** `src/maps/london/` with route tables (heading, elevation, bank, curve, `LENGTH = 3300`, 6 sectors x 550 m, `wrap(d)`), 42 chunks of 80 m with no gap, Passo Sera moved to its own pack with its API unchanged. Survey (`tools/survey.mjs`) passes on the loop. Rendering cannot anchor a chunk or a block without this.
2. **London ground profile works with placeholders.** `terrainHeight` city branch, city `cuts`, kerb/pavement/ground built into the `hard` material, valley `groundFrag`/`crinale`/`basin`/`alpine`/`soil`/valley sites off for London, scatter records from London rules. A grey-box drive at 60 km/h shows a flat wet road, kerbs, pavements and empty ground with no holes and 0 console errors. Camera far and fog still work. This is track tasks L-04 to L-05 (ground part).
3. **London material set and building draw path exist.** Building material variant (facade atlas + data/emissive atlas, lit windows, lamp pool and window glow inputs, `hardFrag`-based ground), three material families, 3 LODs per chunk + skyline layer, the 120 m swap with hysteresis, instanced lamp/prop sets, lamp pool uniform array with the 8/4 caps. `npm run verify:shaders` (or shader compile check) clean. `tools/budget.mjs` confirms calls and triangles inside the London budget on the placeholder street.
4. **Importer/exporter exists (Chat 7) and the pack contract is agreed.** GLB in, game `.bin` + `.webp/.png` + manifest out, with the fields in 6.2. One test block (the v001 terrace parade) imports through the real importer and draws in the engine on a test chunk at 60 fps with 0 errors. Licence rows exist in `docs/knowledge/assets/licences.md` (original work; CC0 / CC BY rows for any external source) before any file enters the game pack.
5. **Assets exist at slice quality.** v001 (Half Light front, terrace block LOD0/LOD1), v002 (pavement/kerb kit, street lamp LOD0/LOD1, furniture LOD0/LOD1, UK paint and signs), v003 (city ground tiles, Elizabeth Tower LOD0/1/2, Parliament riverside LOD0/1, skyline towers) — as GLB today. Missing for the slice: LOD2 for the terrace/parliament kit, a merged LOD2 skyline pass, the masonry atlas, window data map (lit mask), puddle decals, and the UK paint in `roadFrag` (L-05) if paint is not quads.
6. **Performance probe supports the London pack.** `perf-probe.mjs` can select the London map, select the Rain preset and the London style, drive the 5 shot positions and take the four stress cases on London. The baseline JSON then has the London cells beside the Passo Sera cells.
7. **Frozen-build rule.** Run the probe on a quiet game folder (no other chat editing `game`) and record the commit measured, as in the v2 baseline.

### 6.2 What the importer must emit

Input: slice GLBs (v001-v003, Blender 5.3.1) + placement table. Output: one London pack under `public/london/` (or the pack asset base): binary geometry, atlases, JSON manifest. Not Unreal. Not glTF at runtime. Loaded only when London is active.

**Geometry packet (per asset, and/or merged per chunk per LOD):**

- Header magic `LDN1`, version, counts.
- Attributes: `position` (float32 or int16 quantised with scale), `normal` (int8/int16), `uv` (float32 or uint16), `tone`/`paint` (8-bit RGB), `info` (material family id, tone id, emissive flag, LOD id). Index uint16/uint32.
- Bounds: local min/max and sphere per LOD. LOD0, LOD1, LOD2 share one origin and bounds within 0.15 m.
- One primitive per material family: masonry, trim/flat, emissive/lit glass, hero unique. No 16-material primitives in the runtime.
- No cameras, no lights, no animations. Metres, +Y up in game space. Blender Z-up / -Y front converted once by the importer.
- Anchor per placed block: chunk index `floor(wrap(d) / 80)`, `d_anchor`, side (+1 / -1), lateral offset (front line at `l = +-9.0 m`), heading, scale (1). Geometry baked in chunk world space or in a local frame + per-chunk matrix (pick one; local frame + one matrix per block keeps the packet reusable, chunk merge bakes it at build time).

**LODs:**

- LOD0, LOD1, LOD2 meshes per kit piece (LOD2 as merged silhouette per chunk); skyline list as world-fixed entries (name, transform, mesh, bounds).
- Per LOD: triangle count, vertex count, primitive count, material family list.

**Materials / textures:**

- Masonry atlas: <= 2,048 px sRGB. The 7 tone tiles (1,024 each) into tone regions, 2.0 m world tile, UV in metres. Shopfront/brick/wood in the same page or the trim page.
- Data atlas: <= 2,048 px linear. R = window pane mask, G = lit-pane mask (fixed ~30% pattern, per house), B = dirt/roughness, A = metal/flat id. The lit mask is a fixed pattern, not random per frame.
- Trim/props kit atlas: <= 1,024 px (flat colours, iron, red paint, cream, glass, signal lenses; emissive ids in alpha).
- Small pages: UK signs sheet 1,024; bus stop flag 512; phone strip 512 (from v002). Total London decoded texture budget about 64 MB (section 3.5).
- Emissive: map glTF `KHR_materials_emissive_strength` to (colour, strength) in an emissive table: window warm `255,214,170` x 2.2; Half Light sign `255,230,184` x 1.6; lamp glass `255,192,120` x 3.2; lamp post warm `255,196,120` x 3.0; signal red `255,48,44`. Emissive parts are flagged "no shadow".
- No sidecar textures at runtime paths outside the pack base. Licence id per asset in the manifest.

**Instances and pools (per 80 m chunk):**

- Props: asset id, set id (lamp / bollard / bin / railing / phone / post / bus / signal / tree / parked car), `d`, `l`, heading, scale, variant, LOD id. Lamp entries carry `LampPoint` local offset (0, 0, 4.78 m), pool colour kind (sodium / LED / warm wall / shop) and pool radius.
- Counts per chunk: total records <= 5,000; per-set instance counts <= set capacity; lamps <= 240, etc. Emit these counts for the survey assert.
- For hero wall/shop fixtures (Half Light wall lamps, shop spill, garage strip): fixture position, colour, radius.

**Manifest JSON (one file for the pack):**

- Pack id, date, commit, licence summary.
- Assets: name, path(s), LOD paths, triangle counts per LOD, bounds, material list, texture list, licence row, source (own work / CC0 / CC BY with credit line).
- Chunk table (0..41): blocks, props, lamp fixtures, cumulative tris per LOD, primitive count per material family.
- Placement list: d, side, lateral, heading, chunk.
- Build asserts in the importer: fail the export if any chunk exceeds LOD0 80k tris, 4 draws per pass per material family (6 hard), 5,000 records, atlas > 2,048 px, a LOD missing, or a material not in the pack's material table. Print the per-chunk budget table into the build log.

**Importer also writes (for the reviews):**

- A budget table per chunk (tris LOD0/1/2, draw calls per family, records, texture total).
- A list of any asset with a licence row missing (block import; do not skip).

## 7. Risks and open points

1. **Fog in full rain hides LOD2 and the skyline.** Thickness about 0.00648 / m at cover 0.974 (e-folding 154 m). That is right for the grey wet look and cheap for draw calls, but the skyline will only read in After rain or Dry. If Aryan wants the skyline visible in rain, tune mist (Art Bible rule) — not the shader.
2. **Sun shadow box stays small.** With key 0.067 the sun shadow is subtle. If a later London preset has a visible sun or golden hour, re-open the 140 x 90 x 260 m box proposal and measure the shadow pass.
3. **Lamp pools are new work.** `lamp-field.js` today handles car lamp health only; `lampOutput[7]` and `u.cars[6]` are car lights. The 8-pool array and 4-tile lamp shadow atlas are new uniforms and a new pass to build in the renderer task; they are not in the current code.
4. **`hardFrag` pavement is a first step.** It gives grain, ambient/key light and sky-bounce specular, not puddles or damp darkening. Standing water on flags needs the decal quads or the L-05 shader addition. Judge S1 and S4 with that in mind.
5. **Draw-call risk is in the props, not the buildings.** Merged buildings cost 3-4 draws per chunk. Lamp/furniture sets, traffic and car each add. The mirror and shadow passes multiply them. `tools/budget.mjs` per point is the check.
6. **Atlas size vs Art Bible.** Rule: new London atlas <= 2,048 px. Two 2,048 pages (masonry + data) plus small pages fit the 64 MB estimate. Do not go to 4,096 without the HEADMASTER.
7. **Windshield and UI are out of scope.** Cockpit view is not in the first build (Art Bible / design docs). HUD, map plate and subtitles are other tasks.

## 8. Method and sources

- Design only. No file under `game` was changed. No Unreal file was touched. Look work was not started.
- Code facts read from `game/src` on 2026-12-21 (read-only): `route.js` (`CHUNK = 80`, `terrainHeight`, `cuts`), `road.js` (`corridor`, `Batch`, kerb/drain builders), `surface.js` (`roadFrag`, `groundFrag`, `hardFrag`, `glint`/`localLight`, `surfaceMaterials`), `renderer.js` (`stream`, `visible`, `shadow`, `mirror`, `reflections`, `draw`, `updateTraffic`, `shadowCamera`), `light.js` (`LightRig`, `common`, `aerial`), `climate.js` (Rain mode), `weather.js` (`Rainfall`, 17,736 quads), `fidelity.js` (presets, `reflectionSchedule`, `effectPlan`), `villages.js` (merged block + atlas shader pattern), `nature.js` / `scatter.js` / `landscape.js` / `soil.js` (instancing, 3,600 records, 33 cuts, 432 soil tile), `lamp-field.js` (`lampCount = 6`), `optics.js` (post chain).
- Look sources: `OVERDRIVE_ART_BIBLE.md` (sections 1, 4, 5, 6, 9, 10, 11), `OVERDRIVE_LONDON_TRACK.md` (sections 2-6), `STRADA_WEB_RENDERING.md`, `STRADA_WEB_ENVIRONMENT.md`.
- Slice asset facts: `assets/london/slice/README.md` and `v002\README.md` (tris, materials, `LampPoint`, glow strengths, LODs).
- Performance numbers: `OVERDRIVE_PERF_BASELINE.md` (v2, commit `4809ba9` tree), measured as High 60.0 fps in full rain, race, cockpit and photo mode; texture 436.6 MB High.
- Licence rules: `docs/knowledge/assets/licences.md` and Art Bible section 10 (own work, CC0, CC BY 4.0 with credit; no AI images or textures; no paid assets).
