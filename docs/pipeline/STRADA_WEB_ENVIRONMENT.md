# STRADA web — environment investigation

Date: 2026-12-21. Author: Freebuff (Buffy). Read-only study. No game code was changed. No Unreal file was touched.

Code base studied: `game` (commit `49c6e86`, branch `overdrive`). All paths below are relative to `game\` unless they are marked as absolute paths.

Goal of the next work: build a NEW track for Project Overdrive, a London street circuit. This doc says how the STRADA (Passo Sera) environment works today, what can be reused for London, and what is missing.

## 0. Short answer

- STRADA's world is **one procedural 24 km mountain road**. There is no track file, no editor, no second track and no junctions. The road is defined in code in `src\route.js`.
- Everything else hangs off the road: terrain height is a function of distance along the road `d` and offset from the centre `l` (`terrainHeight(d,l)`). The road mesh, terrain banks, guardrails, signs, trees, rocks, villages, bridges and tunnels all ask this one function or the road survey where to be.
- Streamed scenery is built by **one web worker in 80 m chunks** (`src\scatter-worker.js`, `src\landscape.js`, `src\road.js`, `src\scatter.js`). The renderer keeps a window of chunks around the car and frees the rest (`src\renderer.js`).
- For a London street circuit, the physics, streaming, instancing, road shader, wet reflection, light, weather and LOD systems are reusable. The **route tables, terrain shape, scatter rules, Italian landmarks, signs, kits and map plate** need new work or new assets. A closed loop and city blocks do not exist in any form.

Numbers marked "measured" were checked by running the game's own modules with Node on 2026-12-21 (`scratch/strada_web/count_env.mjs`) or come from our Chrome run of the game (`docs\pipeline\STRADA_WEB_RUN.md`).

---

## 1. Road generation

### 1.1 Route data (`src\route.js`)

All in metres. Constants (`route.js:5`):

| Name | Value | Meaning |
| --- | --- | --- |
| `LENGTH` | 24000 | total road length |
| `STAGE` | 4000 | one region / sector / time-trial split |
| `CHUNK` | 80 | streaming packet length |
| `PAVE` | 4.25 | paved half-width from the centre line |
| `RAIL` | 4.68 | guardrail offset from the centre line |

Key points:

- Position is one number: `d` = arc length along the road from the start (0..24000). Side offset is `l` (positive = uphill/right, negative = lake/left).
- At module load, `buildPath()` (`route.js:77-114`) fills lookup tables for X, Z, Y (height), A (heading), K (curvature), S (grade), B (bank), indexed by `d` with a 1,600 m pad on both sides.
  - Elevation: 57 hand-set key points `elevation[]` from d = -1700 to 25700 (11 m to 354 m high), spline-interpolated, plus three sine waves (`route.js:100`).
  - Heading: 17 hand-set points `initHeading[]` at the start, then seeded random bends per stage: twist `[.9,.93,.84,1.04,1.16,.90]` and span base `[118,107,132,100,86,111]` per region (`route.js:86-107`). Seed `0xd66e21`.
  - X and Z are integrated from heading and grade. The road is moved so that d = 0 is at world X = 0, Z = 0; the start height is 62 m. North is -Z.
- Query functions (`route.js:116-130`): `heading(d)`, `grade(d)`, `altitude(d)`, `curve(d)`, `bank(d)`, `roadPoint(d,l,h)`, `sidePoint(d,l,h)`, `direction(d)`. `d` and `l` are all that driving, traffic, race scoring, HUD and audio use.
- Authored distance lists in the same file: `sections` (6), `tunnels` (10), `bridges` (11), `towns` (10), `creeks` (2), `forests` (17) (`route.js:6-19`). See section 3.
- The path generator is procedural random, not authored. Nothing reads a track file.

### 1.2 Road mesh (`src\road.js`)

- One ribbon per 80 m chunk, built in `roadData(start)` (`road.js:214-250`).
- 7 lateral vertices at l = -4.585, -3.96, -2.36, 0, 2.36, 3.96, 4.585 m; one row every 2 m along d. That is 41 rows × 7 = 287 vertices and 480 triangles per chunk.
- Camber (crown): `y = -0.00117 * l^2` (`road.js:217`). At the edge (4.585 m) it drops 24.6 mm. Normals are computed from the road survey (`crownNormals`, `road.js:176-189`) so wet highlights match at chunk joins.
- Banking: `bank(d) = clamp((heading(d+15) - heading(d-15)) * -0.114, -0.065, 0.065)` (`route.js:109`). Measured range: 0 to 0.058 rad (3.3°). The terrain follows the bank up to l = ±32 m (`gradeBias`, `route.js:157`).
- Vertex attribute `tone` is only the tunnel lamp colour, blended in over 3-4 m at tunnel mouths (`road.js:220-231`). Paint is not geometry.
- Layers: `road` mesh is layer 1, renderOrder -3; `hill` (terrain bank) renderOrder 8; `hard` (furniture); `sign`; `stream` (creek) layer 4 (`road.js:252-301`).
- 5 consecutive chunks (400 m) are merged into one mesh per surface while driving (`src\road-bands.js`), so 18-27 chunk groups cost about 4-6 draw calls. Damaged rails stay in single chunks.

### 1.3 Road surface and markings (`src\surface.js`)

- One shader, `roadFrag` (`surface.js:74-261`), material from `surfaceMaterials(u)` (`surface.js:525`).
- **Lane markings are drawn in the shader, not as geometry or textures:**
  - edge lines at |l| = 3.937 m, about 11 cm wide (`surface.js:165-173`);
  - broken centre line: |l| < 0.055 m, dashes 3.42 m long every 9 m (`mod(d+5, 9)`);
  - paint colour `(0.812, 0.79, 0.719)` with wear noise.
- In timed runs and races (`timedRun > 0.5`) the shader adds gold/white transponder stripes at every 4000 m boundary and a chequered flag at d = 23995..24005 (`surface.js:175-198`).
- Other layers in the same shader: asphalt grain (`chip.png`, `fields.png`), wheel-track wear, shoulder gutter blend, wetness (`damp`), puddles, rain ring ripples, **planar reflection of the scene** (`mirrorMap` render target, strongest in puddles, fading 75-201 m), sun highlight, tunnel lamp tint, car head/tail lights and crash light, bridge deck joint combs (`surface.js:200-218`).
- Textures used by the road shader: `public\surface\chip.png`, `weather.png`, `fields.png`; the reflection map is a runtime render target.
- Result: you can change the road width or route and the shader still works, because the shader only uses `(l, d)` coordinates. New paint types (zebra, box junction, arrows, double yellow) do not exist and need new shader code.

### 1.4 Kerbs, shoulder and verge furniture

- **Kerb**: one type only. Four concrete ribbons on the **uphill (+) side only**, from l = 4.35 to 4.625 m, height -0.061 to +0.124 m (`road.js:166-170`). Colour `concrete = (0.507, 0.478, 0.421)` in `road.js:14`. Not built inside tunnels or on bridges. The lake side has no kerb.
- No pavement, no footpath, no raised sidewalk, no dropped kerb, no tactile paving.
- Furniture, stamped into the `hard` mesh (no extra draw calls):
  - drain grates at l = 4.187 m, every 46 m from d = 22 (`src\road-detail.js:5-11`, `src\roadworks.js:79`);
  - road studs at l = ±4.056 m, every 16 m from d = 10;
  - roadside bollards at l = 4.854 m, every 44 m on the right (not in villages, bridges, rail runs) (`roadworks.js:83-97`);
  - snow poles on the pass, d 16040..18336, every 34 m, both sides (`src\alpine.js:39-67`).

### 1.5 Guardrails and handrails (`src\road.js:81-136`, `src\rails.js`)

- `railKind(d, side)` (`rails.js:5-11`) picks the barrier:
  - inside tunnels: none;
  - left (lake) side: steel guardrail, except no rail in villages without a bridge and the last 80 m (d ≥ 23920);
  - right side: timber handrail where `creekExtent(d) > 0.413` (the creek, about 3686-5296 m); else steel guardrail on bridges or in forest and not in a village; else none.
- Measured over 24 km, both sides: **steel guardrail 27,396 m, timber handrail 1,320 m, no rail 19,288 m**.
- Steel guardrail: W-beam profile `beamProfile` with 13 points (`src\road-hardware.js` from `art\stradali.py`), height 0.452..0.806 m, 12 ribbon strips; post every 4 m (0.128 × 0.971 × 0.096 m), spacer, two bolts; reflector "cat's eye" every 12 m; end shoe and brace at each run end (`roadworks.js:48-63`).
- Timber handrail: larch parapet at l = 4.675 m, rails 0.384..0.533 m, post every 4 m, iron shoe, zinc cap, black/red reflector plate every 8 m.
- LOD: every chunk keeps a second, smaller index (`contour`) with only post and beam silhouettes. `renderer.visible()` (`renderer.js:330-352`) switches the draw range when a chunk is more than 230 m away and small on screen. Sign plates switch at 71 m × `view.verge`.
- Damage: `RailHistory` (`rails.js:14-73`) bends struck 2 m bays and adds scrapes; `BarrierMeshes` applies it per chunk.

### 1.6 Signs and chevrons (`src\sign-sites.js`, `src\signage.js`, `src\sign-kits.js`, `src\placards.js`)

- Placement is computed at runtime from the route: `roadSigns()` (`sign-sites.js:104`).
- Measured: **447 sign sites**: 381 chevrons, 6 direction boards, 10 tunnel boards, 49 warning boards, 29 speed discs, 15 distance plates (some sites carry two boards).
- Rules: tunnel warning 68-216 m before each tunnel; a destination board before each 4 km section end; warnings and speed discs at most every 275 m where |curve| ≥ 0.00565 or on the pass; speed 60/80 by curvature; chevrons every 14 m where |curve(d+3)| ≥ 0.00671, on the inside of the bend.
- Meshes: `src\sign-kits.js` (Blender-built chevron, warning, speed, tunnel, direction, distance, post, base; from `art\Segnali.blend`, `art\segni.py`). Face atlas 1536 px drawn at runtime with canvas 2D (`signage.js:129-158`), layout in `src\sign-layout.js`. Text is Italian: section names, "PUNTA STELLA", tunnel lengths.
- Placed into the chunk by `erect()` (`src\placards.js:27-56`) with a near and a far triangle set.

### 1.7 Junctions, side roads and crossings

**None exist.** A search of all 172 files in `src\` found no junction, side road, turnoff, driveway, roundabout or crossing mesh. Traffic, driving and scenery all use one arc length `d` and one lateral offset `l`. The closest things are the 32 m bridge deck joints (`src\bays.js`, `nearestJoint`) and the six 4 km section starts (no physical break).

For a London street circuit this is the biggest gap: a real circuit has corners but can be a single closed loop without junctions. A city street look needs at least cross streets, pavements and buildings on both sides, which means new systems.

### 1.8 Bridges and tunnel road parts

- Bridge deck joints every 32 m from span start + 18 m (`src\bays.js`); the road shader draws the joint combs, and `tone = -1` marks a seam.
- Tunnel mouths: `tunnelShade(d)` (`route.js:236-240`) and lamp colour in `tone`. Tunnel geometry is authored (section 3.3).
- Creek strip (d 3688..5296): `creekMesh` (`src\creek.js:19-77`) makes a 19-column water ribbon from l = 5.272 m outward, 0.5 m steps, separate `stream` packet and shader (`src\creek-shaders.js`).

### 1.9 Road streaming

- `Renderer.stream(d)` (`renderer.js:312-329`): current chunk `c = floor(d/80)`. It warms the worker through `landscape.warm(c)`, frees chunks outside `c - rear .. c + road`, builds missing chunks with `corridor(i*80, materials, landscape.get('road', i))`, and updates the strip merge (`bands.sync`).
- Draw window `visible(d, back, ahead)` (`renderer.js:330-352`) shows a chunk when `offset < ahead && offset + 80 > -back`. Window size comes from the quality preset (section 5).
- Chunk geometry is owned and disposed when it leaves the window (`release`, `renderer.js:73-76`).

---

## 2. Terrain, landscape streaming and foliage

### 2.1 Height model (`src\route.js:140-240`)

- There is **no heightmap**. Height is the analytic function `terrainHeight(d, l)`:
  - l > 0 (uphill): rock noise, slope 0.78-1.14 × strength, +11.6 m cliff near tunnels, flattened bench in towns, creek channel at 3686-5296 m, snow drift undulation at 16732-18344 m.
  - l < 0 (downhill): falls at slope about 1.09 to water level -7 m; softer in forests; flattened in towns; cove noise and ribs on the lake shore; bridge notch `min(-3, y-51)` under spans; far rise from l > 25 m; beyond l = -32 m it runs down to the shore (`route.js:140-206`).
- `sidePoint(d, l)` keeps the terrain row aligned to the road frame up to |l| = 32 m and then extends straight along world X/Z (`route.js:125-130`).
- `groundPoint(d,l,h)` = `sidePoint` + `terrainHeight`. All placement (scatter, signs, rocks, soil) uses it.
- The only stored terrain data file is `public\models\crinale.bin` (130,512 bytes, Int16) for the far mountain silhouette (section 2.3). `public\surface\relief.webp` is a top-down map plate for menus, not the 3D terrain.

### 2.2 The 80 m worker stream (`src\landscape.js`, `src\scatter-worker.js`)

- One inline Vite worker (`scatter-worker.js?worker&inline`) does all scenery building, for both the road and the vegetation. Jobs are `{kind, index}` with `kind` = `road` (`roadData`), `grove` (`scatter`) or `soil` (`soilTile`) (`scatter-worker.js:12-29`). One job in flight at a time (`busy` flag, `landscape.js:61-69`). Results come back as typed arrays (transferable buffers).
- `Landscape.configure(view)` (`landscape.js:29-38`):
  - road chunks kept: `min(19, view.road + 3)` ahead and `view.rear + 1` behind;
  - grove chunks kept: `min(19, 2 + ceil((view.forest + 14)/80))` ahead and the same rear;
  - soil tiles: ±1 (3 tiles).
- Terrain bank mesh per 80 m chunk (`road.js:228-234`, `src\verge-ground.js`):
  - 33 lateral offsets `cuts[]`: 4.235, 4.54, 4.97 … 32 … 202, 331, 468 m from the centre line;
  - one row every 2 m along d (41 rows);
  - per side 33 × 41 = 1,353 vertices, 2,560 triangles; both sides 2,706 vertices, 5,120 triangles per chunk, plus the road's 480 triangles.
  - normals at the chunk ends are recomputed from the neighbour points (`joinBanks`, `road.js:191-212`) so lighting matches at joins.
- Soil contact field: one 432 × 432 RGBA texture tile per chunk group (3 px per metre, `SOIL_SIZE=432, SOIL_RES=3`, `src\soil.js:8`), built on the worker on the same world lattice as the rendered triangles. It stores shoulder height and rock/plant occlusion for ground contact shading (`src\soil-view.js`). `tools\survey.mjs` asserts seam vertices and cache limits.

### 2.3 Terrain material and backdrop

- Ground material `groundFrag` (`surface.js:263-378`): sandstone/soil base, granite rock (`schist.png`), slate (`slate.png`), strata (`fields.png`), moss, grass, shale, leaf duff from `bosco.bin` (2-layer 512 × 512 DataArrayTexture, near 10-27 m), snow (world z -14460..-18890, height > 291 m, `src\alpine.js:7-32`), wet glints, far colour from `groves.png`, aerial fog. Fragments below y = 0.3 are discarded (water line).
- Textures: `public\surface\`: `schist.png`, `slate.png` (7.3 MB), `chip.png`, `fields.png`, `groves.png`, `weather.png`, `bosco.bin` (2.1 MB). UVs are world metres across/along the road.
- Far backdrop `Crinale` (`src\crinale.js`): a low-frequency copy of the mountain. 10 m pitch from d = -1590 to LENGTH + 1590 (2,719 rows) × 24 lateral offsets (-182 to +468 m) = 65,256 vertices. Elevations come from `public\models\crinale.bin`, regenerated by `node tools\crinale.mjs`. Only a 3,710 m slice around the car is drawn (`setDrawRange`). The detailed bank fades into the same far colour.
- Water: level 0, sea/lake plane and shore in `src\basin.js`, `src\riva.js`, `public\models\lago.bin` (34 km shore, islands, sailboats). Lake bottom is -7 m.
- Sky dome in `src\light.js` (`makeSky`), camera far plane 6,600 m.

### 2.4 Foliage scattering (`src\scatter.js`, `src\nature.js`, `src\nature-lod.js`, `src\vegetation.js`)

- `scatter(index)` runs on the worker for one 80 m chunk and returns a `Float32Array` of records, `STRIDE = 20`: 16 floats instance matrix (+ phase, kind/tile, far flag, station), 3 colour floats, 1 id. **Maximum 3,600 records per chunk** (buffer `3600*STRIDE`; throws "Too many habitat instances" above).
- Placement samples the same `cuts` triangles as the terrain mesh (`sampler()`, `scatter.js:25-47`), so plants sit on the rendered ground. Seeds are per purpose (`random(index*359+7878)` etc.) so one type can change without moving the trees.
- 34 ids: 0-4 near 3D trees (Oak, Maple, Birch, Fir, Cypress), 5-8 rocks, 9-10 scree, 11-16 card plants (Fern, Grass, Wildflower, Shrub, Spurge, Leaf litter), 17 far tree-line crowns, 18-22 middle crown meshes, 23 verge meadow, 24-26 3D understory (Fern, Bramble, Willowherb), 27-30 bedding stones, 31-33 footholds.
- Rules: forest ranges raise tree and understory chance; towns lower plants; pass sector drops trees; exclusions near bridges (±27 m), tunnels (±12 m), towns (±5 m), the creek channel, the finish plaza, sign sight pockets, the waterfall clearing (`scatter.js`, about 700 lines of rules specific to this route).
- Instancing: one `THREE.InstancedMesh` per id (`nature.js:106-122`), dynamic matrix and colour buffers. Fixed capacities per id (trees 162, rocks 932, card plants 2,260, tree line 9,670, middle crowns 320, meadow 640, etc.). Selection buffer holds 28,400 instances.
- `Nature.populate(d, ...)` (`nature.js:157`) rebuilds when the car moved 5.5 m or the view/density/orbit changed. It scans the grove chunks in the window and culls by distance and view cone. `GroveView` (`src\grove-view.js`) re-culls only after 2.3 m or 0.054 rad.
- Tree LOD chain (`nature-lod.js`, `nature.js:207-232`):
  1. hero trunk + forks (ids 0-4) below `limbs + 9` m (17.5 m at Auto, 37.5 m Ultra);
  2. middle crown mesh (ids 18-22) below `crown + 13` m (57 m Auto, 126 m Ultra);
  3. 8-triangle camera-facing skyline card (id 17) using `treeline.webp` below `forest + 11` m (734 m Auto, 1,235 m Ultra).
  Soft dissolve between steps in the shader (`vegetation.js`).
- Wind: vertex sway in the plant shader. Drifting leaves: `src\leaves.js` (16 airborne + 11 litter), pooled.
- Assets: `public\models\pass.bin` (11 geometries: 5 trees 1,256-5,480 triangles each, 4 rocks 392-458 triangles, 2 scree 76-120), `sottobosco.bin`, `pietra.bin`, `argine.bin`, `riva.bin`; textures `botany.webp` (atlas), `treeline.webp`, `bark.png`, `schist.png`, `slate.png`, `fields.png`, `groves.png`, `chip.png`.

### 2.5 Measured foliage load (whole route, all 300 chunks)

| id | Type | Instances on the 24 km route |
| --- | --- | --- |
| 0-4 | Oak, Maple, Birch, Fir, Cypress (near 3D trees) | 8,413 (Fir 3,670, Oak 1,465, Birch 1,440, Maple 1,426, Cypress 412) |
| 5-8 | Rocks | 12,621 |
| 9-10 | Scree | 55,648 |
| 11-16 | Fern, Grass, Wildflower, Shrub, Spurge, Leaf litter | 36,401 / 46,202 / 15,076 / 63,152 / 22,745 / 22,924 |
| 17 | Far tree-line crowns | 61,582 (one per tree site) |
| 23 | Verge meadow | 42,976 |
| 24-26 | 3D understory | 9,859 / 10,766 / 14,257 |
| 27-30 | Bedding stones | 7,323 / 1,627 / 30,019 / 860 |
| 31-33 | Footholds | 48,537 / 20,706 / 10,067 |
| | **Total** | **541,761** |

Average 1,806 records per chunk. Maximum 3,304 in chunk 94 (near the pass), close to the hard cap of 3,600.

---

## 3. The six regions: how they are authored and where the data lives

### 3.1 What a region is

A region is only a **name + start distance** in `sections[]` (`route.js:6-13`): 6 entries at 0, 4000, 8000, 12000, 16000, 20000 m. `stageAt(d)` = `floor(d / 4000)` (`route.js:64`).

The character of a region comes from four things:

1. the elevation key points and the bend generator constants (twist/span per stage) in `route.js`;
2. fixed world or station-anchored landmarks (section 3.3);
3. per-distance range lists in `route.js`: `tunnels, bridges, towns, creeks, forests`;
4. climate bands in `src\climate.js:9-33` (rain fronts 4440-5310, 5760-6900, 12370-14310, 18510-19660; dry bands 7800-12520, 14370-18670) and the sky ramp in `src\light.js:50` (dusk from 12500 to 23500 m).

Other per-distance tables: lookouts (10 stops, `src\lookouts.js:6-15`), sign overrides (`src\sign-sites.js:11-22`), alpine snow zone (`src\alpine.js:9-10,34`), placement limits in `src\ivy.js`, `src\argine-sites.js`, `src\riva-sites.js`, `src\funivia.js:320`.

Weather and sky are player choices (`prefs.weather` 0-3 = Changing / After rain / Rain / Dry; `prefs.sky` 0-2 = journey / afternoon / sunset), not per-region data. Only "Changing" shifts rain by distance band.

### 3.2 Region by region

| Region (d) | Look in the game | Main set pieces and their data |
| --- | --- | --- |
| Lago di Sera 0-4000 | Lake road, long viaducts, island fortress | Lake (`lago.bin`, `basin.js`), shore planting (`riva.bin`, `riva.js`, `riva-sites.js`), Rocca dell'Airone fortress (`forte.bin` + `forte.webp`, world-fixed at (-54, 3172), visible 1688-4992, `forte.js`), towns 2096-2392 and 3248-3520 (`villages.bin`), first viaduct 712-1032 (`bridges.bin`) |
| Bosco Verde 4000-8000 | Waterfall, woodland creek, rock shelters | Forests 3696-5312, 5528-5856, 6224-7056 (`forests[]`), creek 3720-4676 and 4968-5264 (`creeks[]`, `creek.js`), Cascata dei Faggi waterfall at d = 4114 (`cascata.bin`, `falls-site.js`, `cascata.js`), tunnels 5352-5512 and 7112-7352, bridge 5896-6080, town 7792-8544, timber handrail along the creek |
| San Luca 8000-12000 | Harbour, footbridge, villages | Porto di San Luca island, bridge and 9 boats (`porto.bin`, placed near d = 8912, visible 8380-9320, `porto.js`), towns 9632-9920 and 10720-11112, tunnel 10400-10560, bridges 8936-9312 and 11304-11576 |
| Val di Rocca 12000-16000 | Upper valley, tunnels, high bridge | Town 12128-12400, tunnels 12912-13128 and 14800-14944, big rain band 12370-14310, long viaduct 14104-14456 (High viaduct lookout at 14068), glacier snow starts about 14460, town 15304-15648 |
| Passo delle Aquile 16000-20000 | Cable cars and the observatory | Snow, snow poles 16040-18336 (`alpine.js`), tunnel 16312-16720, gondola `funivia.bin` (origin 17242, `funivia.js`, visible 16455-17761), high bridge 17832-18144, observatory at d = 18234 (`osservatorio.bin`, visible 17720-18720, `osservatorio.js`), cliff relief `falesia.bin` (6 outcrops, `falesia.js`), town 18640-18840, tunnel 19040-19144, bridge 19712-19928 |
| Costa d'Oro 20000-24000 | Clifftop villages, sunset run to Punta Stella | Bridges 20600-20976 (cable-stayed, Sunset crossing lookout 20813), 22520-22704, 23592-23792, tunnels 21136-21336 and 22960-23152, towns 21456-21920 and 23232-23472, final headland `promontorio.bin` (`basin.js`), Punta Stella lighthouse and finish plaza (`stella.bin` + `stella.webp`, finish at d = 24000, `stella.js`), finish gantry `cronometro.bin` (`cronometro.js`) |

Finish: `src\drive.js:258-274` sets `finished` at `d >= LENGTH` and fires `event('finish')`; the menu shows the finish page.

### 3.3 Authored landmarks: how data is made

| Landmark | Station | Loader | Asset | Built by | Placement |
| --- | --- | --- | --- | --- | --- |
| Lake + islands | 34 km shore | `basin.js:254` | `lago.bin` (2.4 MB) | `art\lago.py` | world-fixed |
| Final headland | 24320 tile | `basin.js:254` | `promontorio.bin` | `art\promontorio.py` | world-fixed |
| Fortress | 1688-4992 | `forte.js` | `forte.bin` + `.webp` | `art\forte.py` | world-fixed (-54, 3172) |
| Harbour | 8380-9320 | `porto.js` | `porto.bin` | `art\porto.py` | road survey near d 8912 |
| Waterfall | 4114 | `cascata.js` | `cascata.bin` | `art\cascata.py` | road-relative (`falls-site.js`: FALL 4114, IMPACT 8.61) |
| Cable car | 16455-17761 | `funivia.js` | `funivia.bin` | `art\funivia.py` | road-relative, origin 17242 |
| Observatory | 17720-18720 | `osservatorio.js` | `osservatorio.bin` | `art\osservatorio.py` | road-relative, d 18234 |
| Punta Stella | from 23227 | `stella.js` | `stella.bin` + `.webp` | `art\stella.py` | local tangent frame at d 24000 |
| 10 tunnels | `tunnels[]` | `tunnels.js` | `tunnels.bin` + `.webp` | `art\tunnels.py` (Blender) | road survey (l, d, h) |
| 11 bridges | `bridges[]` | `bridges.js` | `bridges.bin` + `.webp` | `art\bridges.py` (Blender) | road survey |
| 10 towns | `towns[]` | `villages.js` | `villages.bin` + `.webp` | `art\villages.py`, `art\Villages.blend` | generated per range, merged on demand |
| Forest / rock props | scatter | `nature.js` | `pass.bin` | `art\wayside.py`, `art\bosco.py` | worker scatter |
| Cliff relief | pass | `falesia.js` | `falesia.bin` | `art\falesia.py` | worker scatter |
| Bank beds, stones | scatter | `argine.js`, `pietra.js` | `argine.bin`, `pietra.bin` | `art\argine.py`, `art\pietra.py` | worker scatter |
| Understory, ivy, boughs | scatter | `sottobosco.js`, `ivy.js`, `sprigs.js` | `sottobosco.bin`, `ivy.bin`, `rami.bin` | `art\*.py` | scatter |
| Signs | runtime | `placards.js` | `sign-kits.js` (JS) | `art\segni.py` | runtime from curves |
| Far mountain | -1590..25590 | `crinale.js` | `crinale.bin` | `node tools\crinale.mjs` | generated from `terrainHeight` |
| Map plate | whole route | `chart.js` | `relief.webp` | `node tools\relief.mjs` (needs ffmpeg) | generated |
| Shore scatter | shore | `riva.js` | `riva.bin` | `node tools\riva.mjs` | generated |

All `art\*.py` generators need Blender 5.2 (`bpy`) and/or a Python environment with NumPy, SciPy, Pillow, Numba, ModernGL or FFmpeg (README, "Editing the world"). They are **not needed to play or build**: every `.bin`, `.webp` and `sign-kits.js` output is committed in `public\` (56 files, git tracked).

What is on this PC today (checked 2026-12-21):

| Tool | State |
| --- | --- |
| Blender | Installed: `blender` (5.3.1). README was written for 5.2. New geometry from Blender is possible. |
| Python `numpy`, `PIL` | Not installed for the default `python` (3.15) or Python 3.13. Needed for the texture generators (`surface.py`, `botany.py`, `slate.py`, `bosco.py`, `villages.py` atlas). `pip install` would be needed. |
| `ffmpeg` | Not on PATH. Playwright has a private copy at `%LOCALAPPDATA%\ms-playwright\ffmpeg-1010\ffmpeg-win64.exe`; `tools\relief.mjs` spawns `ffmpeg` from PATH, so it would need a PATH entry or an install. |
| `glslangValidator` | Not on PATH (`npm run verify:shaders` would skip or fail). Not needed for normal work. |

How the authored meshes are stored: binary files with a 4-byte magic and fixed-point tables, for example `GAL1` for tunnels (`tunnels.js:2-6`), `STL1` for Punta Stella, `ALQ1` for the gondola, `FAL1` for cliff relief. Tunnels, bridges and the gondola store their geometry in **(lateral, station, height) against the road survey**, so they follow the road in world space when the survey is sampled at runtime. A new track with new survey tables would move them, not reshape them.

### 3.4 World coordinates and bounds

- Road d = 0 is world (0, 0), height 62 m. North = -Z. Highest point about 354 m near d = 17440.
- Road-relative terrain covers ±468 m sideways along the streamed window.
- Map plate extent (`src\chart-extent.js`): west -944, north -23936, 3.2 m per pixel, 640 × 7808 pixels (about 2048 × 24986 m). Route chart: `src\chart.js` draws contour slices from `route.js` + `cuts`.
- `tools\terrain-query.mjs` converts a world point back to (d, l).

### 3.5 Where the six-region / 24 km assumption is hard-coded

| Place | Value |
| --- | --- |
| `src\route.js:5-14` | `LENGTH=24000`, `STAGE=4000`, `sections` (6 entries), `finishName` |
| `src\route.js` lists | `elevation`, `initHeading`, twist/span arrays (6 values), `tunnels`, `bridges`, `towns`, `creeks`, `forests` |
| `src\main.js:269` | `Math.min(5, s.sector)` (photo file name) |
| `src\menu.js:262-264, 293` | `km(24)`, `km(i*4)`, text "Six sectors" |
| `src\sectors.js` | `full = sections.length`, split at `(i+1)*STAGE` |
| `src\hud.js:115`, `src\cockpit-dials.js:504`, `src\cronometro.js:9` | section splits by `STAGE`, finish = `LENGTH/STAGE` |
| `src\stella.js:9` | `FINISH = 24000` |
| `src\crinale.js:11` | `LENGTH ± 1590` |
| `src\sign-sites.js:104` | `LENGTH - 176` |
| `src\journey.js`, `src\contact.js:32`, `src\drive.js` | clamp to `0..LENGTH`, no loop |
| `server\index.js:22` | `allowed(s.sector, 6)` (private drive only) |
| `src\alpine.js`, `src\ivy.js`, `src\riva-sites.js`, `src\argine-sites.js`, `src\funivia.js`, `src\forte.js`, `src\porto.js`, `src\osservatorio.js`, `src\cascata.js` / `falls-site.js`, `src\climate.js`, `src\lookouts.js`, `src\sign-sites.js`, `src\light.js:50`, `tools\relief.mjs` + `chart-extent.js` | absolute metre values for this route |
| `art\*.py` | absolute stations (e.g. `funivia.py:12`, `porto.py:270`, `bridges.py:650`, `lago.py`, `promontorio.py:19`) |
| `tests\*.test.js` (63 files; 34 import `route.js`) | assert the current route's numbers |

---

## 4. What it takes to build a NEW track (London street circuit)

Today the only way to make a track is to edit the Passo Sera route in place. A London track needs a **track definition** that can be switched in, or a separate branch of the world modules. The order below uses the real files and tools that exist.

### Step 1 — Decide the track shape and target

- Open street circuit (point to point, like today) or closed loop? Today only point to point is supported (finish at `LENGTH`). A loop needs new code in `drive.js`/`route.js` (wrap `d`), sector logic, finish logic and a start/finish line that is crossed once.
- Length, sectors, road width (today 8.5 m paved, 2 lanes), speed range, kerb/sidewalk profile.

### Step 2 — Route survey (new `route.js` data)

- Replace `buildPath()` input tables: `elevation[]`, `initHeading[]` or a new heading table; drop the seeded mountain generator and the stage twist/span arrays.
- Replace the range lists: `tunnels` (empty or new), `bridges`, `towns` (new "streets/blocks" ranges), `creeks` (empty), `forests` (empty or parks).
- Make `LENGTH`, `STAGE` and `sections` read from a track object, or edit the constants and every place in section 3.5. `sections` drives menu names, time-trial splits, sign destinations (`sign-layout.js:21`), HUD and `sectors.js`.
- Keep the query API unchanged: `heading, grade, altitude, curve, bank, roadPoint, sidePoint, groundPoint, terrainHeight`. Every other module calls only these.

### Step 3 — Terrain cross-section

- Rewrite `terrainHeight(d, l)` for a city: flat ground or gentle grades, pavement strip beside the kerb, embankment or nothing, no lake drop to -7 m, no cliffs, no snow, no forest rules.
- The terrain bank mesh builder (`cuts[]` in `verge-ground.js`, 33 offsets to 468 m) stays, but the offsets and the material change (section 2.2, 2.3).
- Update `alpine.js` snow (off), `basin.js` water (only if a river or dock is wanted).

### Step 4 — Road cross-section and roadside (`road.js`, `rails.js`, `surface.js`)

- Road mesh and camber stay (`road.js:217`). Add: kerbs on both sides (today right only, `road.js:166`), pavement ribbons, dropped kerbs, sidewalk objects.
- Replace the mountain shader paint with UK road markings: double yellow lines, white dashes with UK lengths, give-way lines, zebra crossings, box junctions, lane arrows, bus lane text. All of this is new code in `roadFrag` (`surface.js:165-198`) or new decal geometry.
- Barriers: steel W-beam (`guardrail()`), timber handrail (`handrail()`) and the furniture stamps stay as generic tools. London wants different pieces: pedestrian railings, bollards, lamp posts, traffic lights, bus stops, post boxes, bins, benches. New `house`-style builders in `road.js` or instantiated props.
- Signs: new UK kit (roundels, mph plates, street name plates, direction signs) in `sign-kits.js` + `signage.js` atlas + `sign-layout.js`, plus new placement rules in `sign-sites.js` (no curvature-based chevrons).

### Step 5 — Buildings and set pieces (new assets)

- Today only the Italian village kit exists (`villages.bin` + `villages.webp` 2048 × 4096, `art\villages.py`, `art\Villages.blend`; blocks generated per town range by `villages.js`, merged on demand, one draw per block per pass).
- London needs new kits: terraced houses, shops and sign fronts, offices, landmarks (e.g. Big Ben, Tower Bridge, London Eye equivalents as allowed), street lights, parked cars (car models exist: `public\models\0..5*.car`, three player cars + traffic variants), bus, black cab.
- Authoring path that exists: Blender scene → Python export (`art\*.py`) → `.bin` + `.webp` in `public\models` / `public\surface` → a loader module like `villages.js` / `bridges.js`, registered in `renderer.js` `prepare()` (`renderer.js:145-180`). There is no importer for glTF/OBJ and no asset pipeline other than these scripts.
- Building LOD: none exists except "merge a town block on demand". A dense city needs its own LOD and merge strategy (section 6).

### Step 6 — Scatter and street dressing

- Replace the Italian scatter rules (`scatter.js`) with city rules: street trees (the 5 tree types and card plants in `pass.bin` can stay for parks), parked cars, street furniture, puddles, bins, road signs.
- Keep the worker pipeline (`landscape.js`, `scatter-worker.js`), the record format (`STRIDE 20`) and the instancing in `nature.js`; raise or replace the 3,600-record chunk cap and the 24 instance sets.

### Step 7 — Map plate, lookouts, text, UI

- New map extent in `src\chart-extent.js` and a new plate from `node tools\relief.mjs` (needs ffmpeg with libwebp; the relief colours are tuned to lake/forest/snow).
- New `lookouts.js` entries, menu strings ("Passo Sera", "Punta Stella" in `menu.js`, `index.html`, `sign-layout.js`), climate bands in `climate.js`, sky ramp in `light.js:50`, `server\index.js` sector count.

### Step 8 — Regenerate and test (tools that exist)

Run from `game\`:

```sh
node tools/crinale.mjs      # far mountain grid from terrainHeight (or disable for a flat city)
node tools/relief.mjs       # map plate (needs ffmpeg)
node tools/riva.mjs         # shore scatter (or drop for a city)
node tools/pace.mjs         # reference ghost for time trial
npm test                    # 63 test files, node --test
node tools/survey.mjs       # verify:route — full 24 km CPU sweep, seams, caches, capacities
node tools/check-canopy.mjs # tree LOD pops per profile
node tools/check-signs.mjs  # sign visibility
node tools/verify-overdrive.mjs   # our Chrome check (Stage 2-4)
```

If `route.js` changes and the generated files are not rebuilt: `crinale.bin` shows the old mountain, `relief.webp` the old map, `riva.bin` the old shore, `pace.bin` the old ghost. `tests\crinale.test.js` asserts `crinale.bin` matches `terrainHeight` to 16 mm.

### Step 9 — What is missing (must be built)

| Missing | Evidence |
| --- | --- |
| Track file / format / loader. One global `route.js`; every module imports it directly | all of `src\`, `route.js:5-19` |
| Multi-track switch (menu, save, records, server) | `main.js`, `journey.js`, `sectors.js`, `trial.js` |
| Closed-loop route (wrap `d`, lap timing, start/finish crossing) | `drive.js:258-274`, `contact.js:32`, `journey.js` |
| Junction, side street, crossing, roundabout geometry and traffic paths | none in `src\`; traffic uses one `(d, l)` line |
| City ground mode / imported heightmap | `terrainHeight` is mountain-only; no heightmap import |
| Pavement, raised sidewalk, dropped kerb | only a 4-ribbon kerb on the right |
| UK road paint, traffic lights, zebra and box junctions | `surface.js:165-198` only has edge, centre dashes, transponder stripes, finish flag |
| UK signs and units (mph, UK font, street plates) | `signage.js`, `sign-layout.js`, `sign-sites.js` are Italian and curvature-driven |
| London building kit and generator, landmark assets | only `villages.py` / `Villages.blend` |
| Building LOD / merge for dense blocks | only per-town merge on demand (`villages.js:2-4`); village mesh and atlas are 2048 × 4096 |
| Street furniture props (lamps, lights, bus stops, railings) | only guardrail, handrail, bollard, studs, drains, signs |
| A world editor or glTF importer | everything is code + Blender scripts |
| Left-hand traffic rules and UK AI driving behaviour | `traffic.js` follows `sign` for lane side; not checked for UK |
| Per-track asset manifest / lazy loading | all assets load at start (`renderer.js:130-180`) |

---

## 5. Reuse for London: as-is, new assets, or Italian-look

### 5.1 Reuse as-is (engine, no Italian look)

- Route model and queries `roadPoint/heading/curve/grade/bank/altitude` and `(d, l)` coordinates (`route.js:116-130`). Driving, traffic, race scoring, HUD, audio all use them.
- 80 m chunk streaming and worker pool (`landscape.js`, `scatter-worker.js`), chunk dispose, transferable buffers.
- Road mesh builder `Batch` / `corridor` / `strip`, seam normals (`road.js:17-60, 176-212`).
- Road surface shader core: wetness, puddles, planar reflection, wheel-track wear, car and tunnel lights, bridge combs (`surface.js:74-261`). New paint layer goes inside it.
- Strip merge (`road-bands.js`), adaptive resolution and budgets (`fidelity.js`), quality presets.
- Instancing and scatter pipeline: record format, `Nature.populate`, `GroveView` frustum cull, tree LOD chain, wind (`nature.js`, `nature-lod.js`, `grove-view.js`, `vegetation.js`). Good for parks and street trees.
- Soil contact field (`soil.js`, `soil-view.js`), ground-contact shading.
- Generic roadside builders: guardrail W-beam, handrail, posts, reflectors, bollards, drains, studs (`road.js:81-174`, `roadworks.js`, `road-hardware.js`). The W-beam and posts fit UK motorways and dual carriageways too.
- Sky dome, sun, weather, rain, cloud, wetness uniforms (`light.js`, `weather.js`, `climate.js` as a system).
- Map/route chart engine (`chart.js`) with a new extent.
- Dogfood tools: `crinale.mjs` style bakers, `survey.mjs`, `check-*.mjs`, `tools\verify-overdrive.mjs`.

### 5.2 Reusable but needs new data or a new variant

| Piece | Why |
| --- | --- |
| `route.js` tables (`sections`, `tunnels`, `bridges`, `towns`, `elevation`, `initHeading`) | replace with London values; format can stay |
| `terrainHeight(d,l)` | keep the function shape, rewrite the branches (city ground, pavements, embankments) |
| `roadFrag` paint layer | add UK markings; keep wetness/reflection |
| `railKind` / roadside choice | new rules: pavements, pedestrian railings, street lamps, red routes |
| `sign-kits.js`, `signage.js`, `sign-layout.js`, `sign-sites.js` | new meshes, atlas cells and placement rules |
| `villages.js` placement | the merge-on-demand idea fits terraces, but needs a new kit and LOD |
| `crinale.js` / `relief.webp` / `chart-extent.js` | new numbers and colour tuning |
| `climate.js`, `light.js` sky ramp, `lookouts.js`, menu strings | London weather and place names |
| `scatter.js` | city rules (street trees, parked cars, furniture) instead of forest rules |
| `basin.js` water | only if the track has the Thames or docks |

### 5.3 Italian-look dependent (replace or disable)

- `villages.js` / `villages.bin` / `villages.webp` ("lime, timber and masonry" towns), `forte`, `porto`, `promontorio`, `osservatorio`, `funivia`, `cascata`, `stella`, `lago`, `riva`.
- Forest, rock, scree, alpine snow, snow poles, bergschrund, `alpine.js`, `falesia.js`, `pietra.js`, `argine.js`, `sottobosco.js` (understory), `ivy.js`, `sprigs.js`.
- Sign drawings and text (chevrons, "PASSO SERA", section names, Italian speed discs).
- `relief.webp` colours, lookouts descriptions, `climate.js` rain fronts and the dusk ramp (sunset coast).
- Trees species mix, `botany.webp` leaf atlas (generic foliage, still usable for park trees).

---

## 6. Performance notes for the environment

### 6.1 Quality presets (`src\fidelity.js:14-21`)

| Preset | Scale | Pixel cap | Mirror | Cube probe | Sun shadow map | Density | Ahead m | Back m | Forest (tree line) m | Crown (mid 3D) m | Limbs (hero) m | Stone m | Verge |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Auto | adaptive (cap 1.0, 0.87 start) | 2.10 M | dynamic | 256 | adaptive | 0.87 | 930 | 467 | 734 | 57 | 17.5 | 174 | 1.07 |
| Low | 0.74 | 1.63 M | 0.344 | 192 | 1280 | 0.68 | 774 | 467 | 568 | 43 | 13.2 | 127 | 0.81 |
| Medium | 0.935 | 2.35 M | 0.487 | 256 | 1792 | 0.935 | 935 | 467 | 754 | 64 | 18.3 | 188 | 1.16 |
| High | 1 | 4.02 M | 0.64 | 320 | 2304 | 1 | 1088 | 549 | 924 | 81 | 23.5 | 226 | 1.37 |
| X-High | 1.067 | 5.12 M | 0.763 | 384 | 3072 | 1.18 | 1250 | 625 | 1082 | 102 | 31.0 | 282 | 1.58 |
| Ultra | 1.17 | 6.72 M | 0.875 | 512 | 3840 | 1.38 | 1410 | 709 | 1235 | 126 | 37.5 | 336 | 1.83 |

Rules that go with the table:

- Only pixel density reacts to frame time. World distances, density and LODs never change when the GPU gets busy (`fidelity.js:1-2`, `main.js` `measure()`). Staying inside frame time costs resolution (adaptive internal scale), not scenery.
- Adaptive resolution lowers the shadow atlas, cube probe and detail further at low scale (`effectPlan`, `fidelity.js:40-50`).
- Parked views and Photo mode get the full pixel budget; driving uses the adaptive scale.
- Handheld pixel caps: 1.28 M (Auto) and 0.96 M (Low).

### 6.2 Streaming distances and what is live

- Road chunks visible: `ahead + back` metres from the table → Auto 12 ahead + 6 behind = 18 chunks of 80 m; High 14 + 7 = 21; Ultra 18 + 9 = 27.
- Road packets kept in memory: road `min(19, road + 3)` ahead + `rear + 1` behind (Auto 15 + 7 = 22). Grove packets: `min(19, 2 + ceil((forest + 14)/80))` + rear (Auto 12 + 7 = 19; Ultra reaches the 19 + 10 cap). Soil tiles: 3.
- Four passes reuse the same chunks: main camera, sun shadow (ortho camera 110 m × 66 m, 238 m deep, placed 116 m back along the sun; shows chunks `visible(anchor, 77, 162)`), road mirror (a planar reflection of the scene, 79-267 m window, drawn to a 720 × 405 mip-mapped target scaled by the preset), and a cube probe (256-512 px, refreshed partly each frame/anchor).
- Camera far plane 6,600 m. Far backdrop: `crinale.bin` slice (3,710 m either side, 10 m pitch, up to 24 lateral offsets), drawn with `setDrawRange`. Beyond 230 m guardrails switch to their contour index (silhouette only). Sign plates switch to their far set at 71 m × `verge`.
- Load time at start in our Chrome run: 13.5 s, 250 requests, ~86.6 MB (dev server, uncompressed).

### 6.3 Foliage load

- Whole route: 541,761 scatter records, average 1,806 per 80 m chunk, max 3,304 (chunk 94). Hard cap 3,600 per chunk.
- 24 instanced sets with fixed capacities (trees 162 each, tree line 9,670, card plants 2,260 each, meadow 640 …). Worst-case total instance slots about 21,000.
- Per-tree geometry: hero tree 1,256-5,480 triangles; middle crown `0.59×`; tree-line card 8 triangles. Each visible 3D tree is drawn in the main pass and, when in range, also in the shadow and mirror passes.
- Selection work is amortised: `Nature.populate` rebuilds when the car moved ≥ 5.5 m or the view changes; `GroveView` re-culls after 2.3 m or 0.054 rad; soil tile re-uploads once per 80 m; shader/effect plan amortises shadow and probe refresh over frames.
- Measured in our Chrome run (1440 × 810, Radeon Pro 5300M, default Auto): parked 132 draw calls / 767k triangles; road race 211 calls / 1.15 M triangles; free-drive cruise 60 fps (median 16.7 ms, 0 stalls), 174 calls / 1.31 M triangles at 94 km/h.

### 6.4 What a dense city would cost instead of a valley

The following are code limits, not measured city numbers (no city exists yet).

| Area | Valley today | Dense city consequence |
| --- | --- | --- |
| Terrain | 5,120-triangle bank mesh per chunk + 480 road, heavy ground shader (rock, moss, duff, snow) + `crinale` | Flat ground can be cheaper (plane + kerb + pavement ribbons). Keep a simple ground shader; the 468 m lateral terrain is wasted. |
| Scenery budget per 80 m | ≤ 3,600 scatter records, 24 instanced sets. Max seen 3,304 | A city street needs many more objects per 80 m: buildings, lamps, lights, parked cars, signs, railings. The 3,600 cap and 24-set layout will not hold. Raise caps, add sets, or generate buildings per chunk. |
| Geometry per object | Tree 1.3-5.5k tris (hero), 8-tri card far; rock 400; plant card | A detailed building facade is thousands of triangles, with unique textures. Since every building is near, the "far card" trick does not apply. Expect 10-100× the geometry per visible chunk unless buildings get their own LOD and merging. |
| Instancing | One InstancedMesh per plant type, 1 material family | Buildings need per-building textures (atlas) or merged blocks, as `villages.js` does. `villages.js` already merges a whole town block on demand: that model fits terraces; the cost is that a whole block must be ready when it enters range. |
| Draw calls | 18-27 chunk groups merged to 4-6 strip blocks by `road-bands.js`; 132-211 calls measured | Each new material (facade atlases, signs, lamps, cars) adds calls. Draw call count, not triangles, is the first risk. |
| Passes | Main + shadow + mirror + cube probe all draw the scenery | Town scenery inside the 110 × 66 m shadow box and the 79-267 m mirror window is drawn 2-4 times. Buildings casting shadows over a street are wanted; mirror reflection of buildings in wet roads is wanted and costly. |
| Streaming window | Trees fade out by 734 m (Auto) / 1,235 m (Ultra); chunks 18-27 visible | Cities need buildings visible along a long street and across a skyline: a distant backdrop layer (like `crinale`, e.g. a skyline card or bake) plus building LODs, or draw distance shrinks and the city looks empty. |
| Cache caps | 19 road packets, 19 grove packets, 3 soil tiles | At High/Ultra the 19 cap is already reached; more content per chunk means more memory and more worker time. One worker job at a time; a big jump (sector travel) fills the queue serially. |
| Shadow | 110 × 66 m ortho, 1,280-3,840 px | Tall buildings need a larger shadow range or lighting is lost down the street. Bigger shadow map = more cost per pixel or cascades (not present). |
| Sky/atmosphere | Aerial fog, sunset, snow; camera far 6,600 m | London needs overcast/street-light lighting presets and a skyline far layer; the sky dome and weather uniforms are reusable. |

Practical summary: keep the streamer, the road ribbon and the instancing. Expect to add (1) a city ground and pavement model, (2) a building kit with LOD and block merging, (3) a higher scenery cap or a second scatter pass for street furniture, (4) a skyline backdrop layer, (5) a wider shadow plan, and (6) new draw-call budgets measured in the browser (`tools\profile.mjs`, `tools\budget.mjs`).

---

## 7. Open questions and what I need from Aryan

1. Closed loop or point-to-point for the London circuit? This decides how much of `drive.js`, sector and finish logic must change (section 4, step 1).
2. Track length and sector count (today 6 × 4 km is hard-coded in many places).
3. Style target: a real London street circuit look (terraces, shops, landmarks) or a simpler closed-course look first? A small slice (one street, one landmark) may be the best first test.
4. Are landmarks with real names and shapes (Big Ben, Tower Bridge) wanted, or generic London-style buildings to avoid likeness issues?
5. Left-hand traffic: should existing AI traffic drive on the left for London?
6. New building assets: Blender 5.3.1 is on this PC, but the Python texture libraries (numpy, PIL) and ffmpeg are not. Do we install the free Python libraries for the texture generators, or build new buildings in code/Blender only?

## 8. Notes on method

- Read-only this turn. No file under `game` was changed. No Unreal file was touched. No tests were run in `game`.
- Measured numbers were produced with Node from the game's own modules (`scatter.js`, `rails.js`, `route.js`) through `scratch/strada_web/count_env.mjs`.
- File and line references were taken from the source on 2026-12-21.
