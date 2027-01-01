# STRADA (Passo Sera) feasibility audit for Project Overdrive

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: **investigation only, for Aryan's decision**. Date 2026-12-19.
Scope: can the open-source WebGL racing game STRADA be a technical and visual
foundation for Project Overdrive (Unreal Engine 4.27.2, Blueprint, £0 budget)?

Repo: https://github.com/Leonxlnx/Strada, branch `main`, commit `49c6e86`
(4 commits, 13–15 Dec 2026, author Leonxlnx). Clone kept at
`scratch/strada/repo`. Nothing under `Content/`, the Unreal project, the Story
Bible or any existing asset was touched. No files were downloaded into the
project. No game run, no UE import, no test run.

Read with [UNREAL-PIPELINE.md](UNREAL-PIPELINE.md) and
[BLENDER-PIPELINE.md](BLENDER-PIPELINE.md).

## 0. How this audit was done

- Cloned the repo into `scratch/strada/repo` and read the source tree.
- Read README, LICENSE, THREE-LICENSE.txt, QR-LICENSE.txt, FILMS.md, package.json,
  server code and the headers/comments of all `src/*.js` and `art/*.py` files.
- Opened all 26 `art/*.blend` files headless in Blender 5.3.1 (scripts saved with
  Blender 5.2.45) and recorded objects, tris, UVs, materials, images, scale and
  parents (`scratch/strada/blend_report.json`).
- Parsed the binary `.car` vehicle files and `.bin` kit headers.
- Measured every image in `public/surface`, `public/plates` and `media`, and read
  the ID3 tags of both MP3 tracks.
- Looked at `public/plates/2.webp` (in-game capture). Could not run WebGL.

Limits of this audit:
- The game was not played. Frame rate, feel and on-screen quality are not
  measured.
- The test suite (63 files) was not run. No `npm ci` was done.
- Blender tri counts are raw scene totals. They include hidden or inspection
  copies in some files.
- UE 4.27 vehicle facts come from Epic's 4.27 docs (see section 3).

## 1. Complete asset inventory

Repo size: 289 MB. `art/` 54 MB (26 `.blend` + 42 Python generators, 27,187
lines). `public/models/` 32 MB. `public/surface/` 48 MB. `public/sound/` 6.6 MB.
`public/plates/` 3.6 MB. `media/` 1.9 MB.

### 1.1 Source code size

| Part | Files | Lines |
| --- | --- | --- |
| `src/*.js` runtime | 169 | 32,468 |
| `tests/*.js` | 63 | 12,100 |
| `tools/*` (Node film/browser tools) | 82 | 12,070 |
| `art/*.py` generators | 42 | 27,187 |
| `server/index.js` + SQL (two-player relay) | 2 | ~142 |
| GLSL embedded in JS strings (approx.) | ~40 files | ~7,400 |

The largest GLSL blocks: `cockpit.js` ~888 lines, `surface.js` ~505,
`vegetation.js` ~455, `motor.js` ~328, `glazing.js` ~296, `tunnels.js` ~287,
`optics.js` ~272, `light.js` ~251.

### 1.2 Original 3D models (Blender)

All 26 files are metric, unit scale 1.0, original scenes. Total raw tris across
all 26 files: **2,210,905**. Almost no image textures are stored in the blends;
six files reference one packed atlas each (listed below).

| `.blend` | Tris | Meshes | Materials | Image | Notes |
| --- | ---: | ---: | ---: | --- | --- |
| `Verona.blend` | 465,898 | 2,497 | 21 | none | 3 player cars, see 1.3 |
| `Cockpits.blend` | 370,739 | 140 | 231 | none | 3 interiors + gloves + wheels + gauges |
| `Lampglass.blend` | 16,368 | 12 | 3 | none | head/tail lamp covers, 3 cars |
| `Viaggio.blend` | 44,828 | 102 | 20 | none | 3 traffic vehicles |
| `Viaducts.blend` | 379,990 | 79 | 47 | `bridges.webp` 1536² | 11 bridges, max 408 m |
| `Tunnels.blend` | 352,436 | 155 | 88 | `tunnels.webp` 2048² | 10 tunnels, max 398 m |
| `Lago.blend` | 219,056 | 172 | 10 | none | 34 km far shore, islands, boats; max 3.5 km |
| `Promontorio.blend` | 66,734 | 22 | 10 | none | cliffs/headlands; max 2.8 km |
| `Villages.blend` | 61,596 | 75 | 2 | `villages.webp` 3072² | 21 buildings (47.8k tris) + 16 furniture pieces, 74/75 UV'd |
| `Funivia.blend` | 51,222 | 84 | 30 | none | gondola lift, 709 m rope |
| `Stella.blend` | 39,713 | 16 | 2 | `stella.webp` 2048² | lighthouse belvedere finish, 187 m |
| `Passo.blend` | 24,116 | 11 | 4 | `botany.webp` 2048² | 5 tree types + 6 schist rocks |
| `Forte.blend` | 20,980 | 24 | 29 | `forte.webp` 1536² | island fortress |
| `Cascata.blend` | 20,250 | 182 | 7 | none | waterfall meshes |
| `Cronometro.blend` | 12,918 | 12 | 0 | none | timing gantry |
| `Osservatorio.blend` | 12,265 | 14 | 12 | none | mountain observatory |
| `Ivy.blend` | 12,269 | 48 | 7 | none | ivy/stonecrop on 4 boulders |
| `Porto.blend` | 11,475 | 18 | 1 | none | harbour quay, boats |
| `Falesia.blend` | 10,978 | 6 | 0 | none | 6 schist outcrops (shape keys) |
| `Sottobosco.blend` | 8,644 | 4 | 7 | none | 3 roadside plants |
| `Segnali.blend` | 3,058 | 116 | 7 | none | 6 families of road signs |
| `Stradali.blend` | 2,012 | 66 | 17 | none | steel road furniture |
| `Ali.blend` | 1,660 | 2 | 2 | none | gull + eagle |
| `Pietra.blend` | 902 | 4 | 1 | none | rock strata pieces |
| `Argine.blend` | 446 | 3 | 5 | none | bank rushes/timber/scree |
| `Rami.blend` | 352 | 2 | 4 | none | 2 bough meshes |

### 1.3 Vehicles and interiors

Player cars (`art/Verona.blend`, exported as `public/models/{0,1,2}.car`):

| Car | Blender tris | Export body + wheel ×4 | L × W × H (m) | Wheelbase | Power / mass | Gears |
| --- | ---: | ---: | --- | ---: | --- | ---: |
| Corsa 6S | 148,660 | 114,140 + 4×10,072 = 154,428 | 4.52 × 2.20 × 1.21 | 2.54 m | 518 hp / 1,510 kg | 7 |
| Falco R | 157,630 | 122,582 + 4×10,140 = 163,142 | 4.69 × 2.25 × 1.20 | 2.77 m | 702 hp / 1,430 kg | 7 |
| Strale 82 | 159,608 | 121,576 + 4×9,880 = 161,096 | 4.48 × 2.14 × 1.17 | 2.49 m | 362 hp / 1,150 kg | 5 |

- Files: binary `STR1` format, metres at 1/12000 precision. Body and wheel are
  two vertex groups per car. 389 KB–3.3 MB each.
- Mesh parts are separate objects: continuous skin 29–36k tris, canopy, doors,
  glazing, lights, plates, seats, splitter, wheels, calipers, aerofoil.
- Empty pivots exist per corner: `Knuckle` (e.g. Front L at [-0.842, 1.202,
  0.34] m) and child `Spin`; one `Sprung body` empty at Z 0.402.
- No UV maps on any car mesh. 21 Principled colour materials only. No images.
  42 meshes carry Bevel + Weighted Normal modifiers. 222 objects have non-unit
  scale (tyre beads etc.).
- Traffic (≈ 7–12k tris in `3-lite`…`5-lite.car`):
  Livia Turismo 11,992 + 4×710 tris; Rocca Q4 12,352 + 4×724; Borgo Furgone
  11,844 + 4×726 (`art/Viaggio.blend`, 20 colour materials, no UVs, no images).

Cockpits (`art/Cockpits.blend`, exported as `cockpit.bin`, CKP3, 6.1 MB
unpacked, 3.6 MB gz):

| Car | Cabin | Gloves | Instruments | Wheel | Glass | Total tris |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Corsa 6S | 81,734 | 15,756 | 4,083 | 20,318 | 876 | 122,767 |
| Falco R | 83,046 | 15,756 | 2,382 | 21,152 | 876 | 123,212 |
| Strale 82 | 85,916 | 15,500 | 3,822 | 18,646 | 876 | 124,760 |

- 140 meshes, all with a UV layer; 231 Principled materials (per-car names);
  no image textures. 146 curve objects and font objects hold gauge legends.
- Runtime look comes from `cockpit.js`, `cockpit-dials.js` (644 lines),
  `instrument-type.js` (163, original vector legend drawings), `glazing.js`
  (351), `cockpit-weather.js` (394), `cockpit-grain.js`, `cockpit-hands.js`.

Lamp glass: 12 meshes, 16,368 tris, head/tail covers for the three cars.

### 1.4 Environment geometry, generators, signs, props, vegetation

- **Road and terrain**: `src/route.js` (240 lines) builds one fixed 24 km
  spline from hard-coded elevation and heading tables, with 6 sections,
  10 tunnels, 11 bridges, 10 towns, 17 forest ranges, 2 creeks. `terrainHeight`
  and `drift` shape the ground. `road.js` (301 lines) builds the road strips,
  lines, kerbs, guardrails, posts and markers. `scatter.js` (262) places
  vegetation and rocks. `landscape.js` (79) streams 80 m chunks through a Web
  Worker (`scatter-worker.js`, 29 lines). `road-hardware.js` (4 lines),
  `sign-kits.js` (2 lines) and `sign-type.js` hold generated sign data.
  `crinale.js`, `riva.js`, `relief` tables hold far ridge and coast data.
- **Tunnels/bridges**: `Tunnels.blend` and `Viaducts.blend` geometry; runtime
  shaders `tunnels.js` (488), `bridges.js` (345), `funivia.js` (478).
- **Signs**: `Segnali.blend` (116 meshes, 3,058 tris, 6 sign families) and the
  runtime atlas `sign-kits.js` / `signage.js` (159) / `sign-sites.js` (200) /
  `sign-type.js` (49) / `sign-layout.js` (31).
- **Props/landmarks**: `Osservatorio`, `Porto`, `Forte`, `Stella`, `Cascata`,
  `Cronometro`, `Stradali`, `Segnali` (see table).
- **Vegetation**: `Passo.blend` 5 trees (16–22 m) + 6 rocks, with
  `botany.webp` leaf atlas; `Sottobosco.blend` plants; `Ivy.blend`;
  `Argine.blend`; `Rami.blend`; runtime `vegetation.js` (477), `nature.js`
  (300), `ivy.js` (406), `sottobosco.js` (286), `sprigs.js` (242),
  `underplant.js` (158), wind shaders.
- **Sky and lighting**: no HDRI. `light.js` (346 lines) has a procedural sky
  shader (`makeSky`), mountain silhouette ring, lake shader, 3 light styles
  (journey/afternoon/sunset), sun/key/bounce/mist colours, analytic aerial
  fog, a cached sun-shadow atlas (`sun-cache.js`), a cube probe, a planar road
  mirror and a sky lookup texture pair. `climate.js` (32) gives 4 weather
  modes by route distance. `weather.js` (92) draws 17,736 rain streaks.
  `optic.js`/`optics.js` (433) does temporal reprojection, upscaling and
  lens/DOF effects.

### 1.5 Textures and material data (`public/surface/`, 19 images + 2 data tables, 48 MB)

All are generated by Python scripts from seeded maths. No photos, no scans.

| File | Size | Use |
| --- | --- | --- |
| `aretes.webp` | 8192 × 768 | distant mountain ring |
| `luce.webp`, `tramonto.webp` | 6144 × 1536 each | sky LUT pair (day/sunset) |
| `villages.webp` | 3072 × 3072 | town building atlas |
| `treeline.webp` | 2048 × 2560 | distant tree band |
| `botany.webp` | 2048 × 2048 | leaf/branch atlas |
| `stella.webp`, `tunnels.webp` | 2048 × 2048 each | landmark / tunnel atlas |
| `bridges.webp`, `forte.webp` | 1536 × 1536 each | bridge / fortress atlas |
| `slate.png` | 1536 × 1536 | rock data |
| `bark.png`, `beads.png`, `chip.png`, `fields.png`, `groves.png`, `schist.png`, `weather.png` | 1024 × 1024 each | bark, rain beads, aggregate, noise, groves, schist, weather masks |
| `relief.webp` | 640 × 7808 | relief height table |
| `bosco.bin`, `onda.bin` | 2.1 MB / 1.0 MB | duff/schist and wave tables |

These are packed scalar masks for Strada's own shaders. They are not standard
albedo/normal/roughness textures and do not drop into UE materials as-is.

Other media: `public/plates/1..9.webp` = nine 2429 × 1518 in-game Photo mode
captures (owner's own pictures, in-game branding on some). `media/Strada.png` =
1440 × 810 README hero image. `brand/*.svg` = logo mark, wordmark, favicon.

### 1.6 Audio

- Two music tracks: `public/sound/Afterglow.mp3`, `Highline.mp3` (3.4 MB each,
  160 kbps 44.1 kHz stereo, ID3 artist "Strada", encoder Lavf62.3.100). Made by
  `art/score.py` (NumPy/SciPy synthesis + FFmpeg). Original.
- No sound-effect files. Engine, turbo, exhaust, tyre, road, rain, wind,
  traffic, birds, impacts and reverb are synthesised live in JS
  (`engine.js` 161 + `sonic-*.js` 2,404 + `audio.js` 412 lines).

## 2. Gameplay systems inventory and UE 4.27.2 verdict

All runtime logic is JavaScript for Three.js. In Unreal, code must be rebuilt
in Blueprint, C++, UE materials, UMG and UE audio. The maths, data tables and
design can be reused. "Port" below means recreate the design/data; no JS line
runs in UE 4.27.

| # | System | Strada files (lines) | What it does | UE 4.27.2 verdict | Effort (solo) |
| --- | --- | --- | --- | --- | --- |
| 1 | Vehicle handling | `chassis.js` 375, `drive.js` 277, `ride.js` 212, `flex.js` 204, `aero.js` 152, `thermals.js` 139, `wishbone.js` 51, `rolling.js` 179 | 120 Hz fixed step; per-wheel friction circle, load transfer, downforce, active wing, engine/gearbox with paddles, ABS/TCS, assists (Tour/Sport), banked/sloped road, tyre pressure/heat/flex, brakes | **Adapt data + Rebuild.** Keep the `setup[]` tables (wheelbase, mass, CG, gears, power, grip, downforce), power/gear curves and test cases. Rebuild physics in UE: first the standard 4.27 Wheeled Vehicle Blueprint (PhysX); Chaos Vehicles is Experimental in 4.27 (Epic docs). A custom raycast model in Blueprint/C++ is the fallback if feel is not good | 2–4 weeks |
| 2 | Cameras | `renderer.js` `defaultViews`/`positionCamera`, `glance.js` 63, `orbit.js` 67, `photo-views.js` 54, `lens.js` 70, `incident.js` 42 | 5 driving views (chase, wide, hood, bumper, cockpit), look left/right/behind, crash cutaway, photo-mode orbit/aperture | **Rebuild.** Numbers are reusable: offsets (z 5.39–7.8, y 0.76–3.34), tilt, FOV 49–65°, speed stretch. Build with SpringArm + 4 extra cameras + photo mode | 4–8 days |
| 3 | Customisation / garage | `livery.js` 131, `rim.js` 80, `machining.js` 175, `motor.js` `colours` | 8 paint colours, 3 finishes (gloss/satin/pearl), 4 rims, 4 liveries, race numbers 24/68/82, saved per car. All procedural shader, no decal textures | **Rebuild.** Recreate in UE as Material Instances plus mask textures or mesh swaps. UI garage new | 5–10 days |
| 4 | Road and terrain generation | `route.js` 240, `road.js` 301, `scatter.js` 262, `landscape.js` 79, `scatter-worker.js` 29, `road-hardware.js`, `sign-*.js` | Fixed 24 km spline + terrain + road strips + guardrails/signs + vegetation streaming | **Rebuild (mostly not reusable).** Hard-coded to one alpine road. Project Overdrive has separate London/Paris/Italy tracks. Spline + cross-section + scatter idea is useful later. In UE use Spline Mesh, HISM/Foliage, static meshes, World Composition | 2–4 weeks for this route; 4–8 weeks generic |
| 5 | Weather and lighting | `renderer.js` 670, `light.js` 346, `climate.js` 32, `weather.js` 92, `surface.js` 534, `cockpit-weather.js` 394, `sun-cache.js` 80, `optics.js` 433, `air.js` 162 | 4 weather modes, wet road, puddles, rain, windscreen droplets + wipers, 3 sun styles, procedural sky, shadow atlas, probe/mirror reflections, fog, temporal AA | **Rebuild.** Keep design values (wet thresholds, rough values, sun colours, rain bands). Use UE 4.27 sky/sun/sky light/fog, wet material functions, reflection captures/planar reflection, rain particles or Niagara | 2–4 weeks |
| 6 | AI opponents | `race.js` 370, `traffic.js` 301, `rival.js` 82 | 5 named drivers on the same chassis sim with driver profiles (reaction, power, grip, brake, top speed); curvature lookahead pace, lane choice, overtaking, self-repair; plus free-drive traffic and cruise autopilot | **Rebuild.** Keep driver profile table, lookahead idea, lane rules. In UE build spline-based racing AI (racing line + speed profile + avoidance). Traffic AI separate | 2–4 weeks race AI; +2–3 weeks traffic |
| 7 | Damage | `damage.js` 650, `damage-core.js` 414, `crash-*.js` ~2,085, `dent-*.js` 208, `contact*.js` 568 | Worker-based vertex dent solver (512² wear mask built in code), panel dents, scratches, cracked glass, broken lamps/trim, tyre cuts/blowouts, debris, sparks, smoke | **Rebuild, reduced scope.** Full port is a research project. In UE: damage material layers + detachable parts + Niagara particles + sound; optional C++ mesh deformation later | 2–3 weeks simplified; 6–10 weeks full |
| 8 | Racing and time trials | `trial.js` 197, `race.js` 370, `classification.js` 33, `sectors.js` 68, `journey.js` 51 | Time trial with 4 km sector splits, +1/+3/+8 s penalties, binary ghost (12 Hz, 16 bytes/sample) in localStorage, pace-car rival; 5-car grid race, Club/Pro | **Rebuild logic, reuse format idea.** Hidden: ghost in UE can use SaveGame + spline sample replay. Race rules must be replaced by Overdrive mission rules | 1–2 weeks |
| 9 | Audio | `engine.js` 161, `sonic-*.js` 2,404, `audio.js` 412, `feedback.js` 69 | AudioWorklet synth for 3 engine models, exhaust/runner response, turbo, tyre/road/rain/traffic/wind/birds/impacts, cabin glass filter, reflections, ducking; 2 MP3 music tracks; gamepad vibration | **Cannot port. Rebuild.** Use UE 4.27 sample-based layered engine loops, sound cues, attenuation, reverb. No sound files ship in Strada. Free CC0 sample sourcing and editing is extra work | 4–8 weeks |
| 10 | HUD and menus | `hud.js` 209, `cockpit-dials.js` 644, `instrument-type.js` 163, `instruments.js` 69, `menu.js` 528, `settings.js` 98, `chart.js` 151, `navigation.js` 114, `touch.js` 117, `style.css` 27 KB | Speed/gear/RPM HUD, live cockpit dials, route minimap/compass, tyre/repair warnings, pause/garage/photo/settings/route menus, results | **Rebuild in UMG.** Reuse layout, legend drawings (redraw as vector/UMG art), texts and settings list. DOM/CSS/SVG code is not portable | 1–2 weeks core HUD; 3–6 weeks full menus |

Extra systems in the repo, not in the requested order:
- **Private two-player drive**:   `duo.js` 357, `private-link.js` 326, `road-pair.js`
  244, `server/index.js` 139 + D1 SQL. WebRTC + Cloudflare Worker
  relay + QR invites. Browser/Cloudflare only. Overdrive is single-player story.
  Skip; rebuild multiplayer in UE online later if ever needed.
- **Input**: `input.js` 119, `touch.js` 117, `feedback.js` 69. Rebuild in UE
  input/UMG (3–5 days).
- **Photo mode**: `orbit.js`, `lens.js`, `photo-views.js`, `main.js` `photo()`.
  UE has its own photo/scene capture, or reuse camera code (3–5 days).
- **Performance presets**: `fidelity.js` 69, `driving-resolution.js` 89. Use UE
  scalability settings instead.

## 3. Blender-to-Unreal assessment

Blender 5.3.1 opened all 26 `.blend` files with no missing images (all atlases
are packed). Files are metric, unit scale 1.0, Blender 5.2 originals.

### 3.1 Player cars (Verona.blend)

- **Tri counts** (tris): Corsa 148,660; Falco 157,630; Strale 159,608 in the
  scene. The export packet has 154k / 163k / 161k tris with four wheels.
  For a UE 4.27 hero car this is heavy but workable; plan LODs (LOD0 ~60–80k,
  LOD1 ~30k, LOD2 ~8k) and a simple collision hull.
- **Topology**: dense triangulated surfaces, 721–935 separate mesh objects per
  car, 42 parts with un-applied Bevel + Weighted Normal; 222 parts with
  non-unit scale (tyres/beads). No armature. No shape keys.
- **UVs**: none. The continuous skin alone is 29–36k tris and has no UV map.
  UE needs lightmap UVs and UVs for materials/decals.
- **Materials**: 21 Principled colour materials (paint, smoked crystal, satin
  black, ceramic, billet, chrome, rubber, red lens, stop/tail lamps, enamel,
  cobalt, amber, carbon weave, forged graphite, callipers, silencer, accent).
  No textures, no images. The game's good looks come from `motor.js`/`livery.js`
  shaders (clearcoat, livery stripes, forged-rim tint, water beads, probe
  reflections, glass cabin view) and `machining.js`/`rolling.js`/`flex.js`.
  None of that shading imports. In UE every car needs new PBR materials
  (paint with clearcoat, glass, chrome, rubber, emissive lamps, carbon).
- **Scale and origins**: metric 1.0. Root at ground centre, ground Z = 0.
  Car origin and bounding boxes match: e.g. Corsa 4.52 × 2.20 × 1.21 m.
  Wheel pivots are separate Knuckle empties at the hub (e.g. Front L
  -0.842, 1.202, 0.34 m) with Spin child; body parts parent to `Sprung body`
  at Z 0.402. This is usable for a UE wheel setup after applying transforms.
  Note: model axes are X across, +Y forward, Z up (Blender). Rotate to UE
  axes and apply transforms per the accepted FBX rule.
- **Do they work as UE 4.27 vehicle assets?** Geometrically yes, all three.
  But they are not ready-made UE vehicles. Work needed: join/clean parts,
  apply scale, remove hidden/duplicate parts, UV unwrap, LODs, physics asset
  or collision, separate wheel meshes with pivots, new materials, and lights.
- **Chaos Vehicles or Wheeled Vehicle Blueprint?** Epic's 4.27 docs call Chaos
  Vehicles "Experimental" (and "Beta" for Chaos Physics generally, with the
  note that Chaos Vehicles will replace PhysX in a future release). The
  4.27 Vehicle User Guide and template use the standard **Wheeled Vehicle
  Blueprint** (PhysX; skeletal mesh + physics asset). Recommendation: start
  with the standard Wheeled Vehicle Blueprint, keep Chaos as a trial only.
- **Best first car**: **Corsa 6S**. Lowest tri count, fewest parts, analogue
  cluster is the simplest gauge set, and it is the "default" car (index 0).
  Then Falco R, then Strale 82.

### 3.2 Traffic vehicles (Viaggio.blend)

Livia Turismo 11,992 + 4×710 tris, Rocca Q4 12,352 + 4×724, Borgo Furgone
11,844 + 4×726; 20 colour materials, no UVs, no images. Lowest-poly vehicles
in the pack. Good for background traffic or cheap AI cars after the same
cleanup (UVs, materials, LOD, pivots).

### 3.3 Cockpits (Cockpits.blend)

- Tri counts: 122,767 / 123,212 / 124,760 per car (table 1.3), including
  gloves (~15.7k), steering wheel (~18.6–21.2k), gauges (~2.4–4.1k), glass
  (876). Heavy for real-time; target 40–60k per cabin with LODs.
- 140 meshes, all with a UV layer, 231 Principled materials, no image
  textures. Geometry is in metres at 1.0 scale, fits the car interior (max
  part 2.32 m). 146 curve objects and font objects hold instrument legends.
- **Reconstructability: good for the static cabin and steering wheel.** The
  dashboard, wheel, seats, door cards, vents and displays are real meshes.
  Gauges need new life: analogue needles and LCD readouts are driven by
  `cockpit-dials.js` and `instrument-type.js` in the browser. In UE rebuild
  them as UMG on a Widget Component, or as material-driven needle meshes, or
  a hybrid. Glove models exist, but hand/finger grip animation and paddle
  pulls are a custom vertex shader; use a simple steering-wheel rotation in
  Blueprint/AnimBP, or hide hands (setting exists in Strada too).
- Dials should be created as textures once (export from Blender or redraw) and
  animated in UE; blind import of the curve/font text is extra work.

### 3.4 Environment assets

- **Easiest to transfer first**: `Segnali.blend` (signs, 3k tris), `Stradali.blend`
  (road furniture, 2k), `Osservatorio.blend` (12k), `Porto.blend` (11.5k),
  `Villages.blend` (61.6k tris, 74/75 meshes already UV-mapped with a 3K
  atlas — the most UE-ready environment set), `Forte.blend`, `Stella.blend`.
- **Harder**: `Tunnels.blend` (352k tris, 88 materials) and `Viaducts.blend`
  (380k tris, 47 materials) are route-specific, heavy, multi-material sets
  that need merging, decimation and atlasing. `Lago.blend`/`Promontorio.blend`
  are huge distant backdrops (3.5 km / 2.8 km) with no textures.
- **Not useful for London**: all environment art is Italian alpine coast
  (lakeside towns, viaducts, tunnels, cable car, lighthouse). None of it is a
  British building, street, sign or vehicle. It can serve a future Italy
  stage, not London or Paris.

## 4. UE 4.27.2 compatibility report

### 4.1 What cannot move

| Strada technology | Where | Why it cannot move | UE 4.27 replacement |
| --- | --- | --- | --- |
| WebGL 2 / Three.js runtime | all `src/*.js` (32,468 lines) | JS/browser API | Blueprint/C++, UE renderer |
| ~7,400 lines of custom GLSL | `surface.js`, `motor.js`, `cockpit.js`, `light.js`, `optics.js`, `glazing.js`, `vegetation.js`, `tunnels.js`, `bridges.js`, `funivia.js`, `stella.js`, etc. | WebGL GLSL shaders | UE Material Graph + HLSL custom nodes; rewrite |
| Custom G-buffer, temporal reprojection, jitter, upscaling, lens/DOF, screen-space AO/light shafts | `optics.js`, `reconstruct.js`, `air.js`, `lens.js` | engine-specific render passes | UE 4.27 built-in TAA, post process, SSAO, DOF; no ray tracing |
| Own shadow atlas, cube probe, road mirror, dynamic resolution | `renderer.js`, `sun-cache.js`, `light.js`, `fidelity.js`, `driving-resolution.js` | custom renderer | Cascade/static shadows, reflection captures, planar reflection, scalability |
| Web Workers (scatter, damage deformation) | `scatter-worker.js`, `damage-worker.js`, `landscape.js` | browser workers | build assets offline; runtime in C++/Blueprint |
| AudioWorklet synth, 2,404-line JS DSP | `engine.js`, `sonic-*.js`, `audio.js` | Web Audio | sample-based engine/tyres/SFX in UE audio; C++ synth possible but large |
| WebRTC + Cloudflare Worker + D1 | `duo.js`, `private-link.js`, `server/index.js` | browser + Cloudflare | UE networking later (not needed now) |
| HTML/CSS/SVG/Canvas UI + touch UI | `hud.js`, `menu.js`, `style.css`, `chart.js`, `navigation.js` | DOM | UMG widgets |
| localStorage saves, ghost, bookmarks; Blob/DecompressionStream packing; copy-to-clipboard | `main.js`, `trial.js`, `journey.js`, `asset.js` | browser storage | UE SaveGame |
| Node tests and browser film tools | `tests/`, `tools/` | Node/Playwright/Chrome | not applicable |

### 4.2 Why Strada looks good, and UE 4.27 answers

| Quality | How Strada does it | UE 4.27.2 route (free) | Holds at London street level? |
| --- | --- | --- | --- |
| Road surface | one shader: asphalt grain, wear, wet film, mirror-like puddles, ripples, lines, decals, 6-car headlights | PBR road materials (our London textures or free CC0), roughness/puddle masks, decals, dynamic light; planar reflection or SSR | Yes, and we can beat it with real London road textures. Needs our own material work |
| Reflections | cube probe for paint, road planar mirror, sky reflection in lake | Reflection captures, SSR, planar reflection actor, sphere captures | Yes, at a cost. 4.27 has no Lumen/ray tracing |
| Lighting/atmosphere | procedural sky LUT, 3 sun styles, fog, soft shadow atlas, light shafts | Directional light, SkyAtmosphere/SkyLight, height/volumetric fog, post-process volumes, free CC0 HDRI (e.g. Poly Haven London skies) | Yes, can beat it |
| Density / vegetation | instanced grass, trees, ivy, wind shaders, distance LODs | Foliage/HISM + wind material; free Megascans/Poly Haven plants | Mountain look yes; London needs urban props instead |
| Mountains/terrain | analytic terrain mesh + far ridge ring + sky silhouette | Landscape/static meshes + backdrop; not needed for London | Not relevant to London |
| Car detail | 154–163k tris + procedural paint/clearcoat/glass/beads/shadows on paint | Geometry ports; rebuild PBR materials (clearcoat, glass, emissive). Rain beads optional | Yes with new materials and LODs |
| Cockpit | 123k-tri cabin + procedural glass, droplets, wipers, live dials, shader-animated gloves | Studio/imported cabin, UMG or material dials, AnimBP wheel/hands, wipers as mesh animation | Yes, with 1–2 weeks polish per car |
| Camera/post | motion blur via reprojection, DOF, photo mode, crash slow-mo camera | UE post-process motion blur, DOF, photo mode, time dilation | Yes |

### 4.3 Does the look hold at London street level?

**No, not as-is.** Strada's look is built from procedural nature and road
shaders plus a fictional alpine coast. It has:
- no real building facades (only 21 stylised hill-town buildings of 1.6–3.8k
  tris on one 3K atlas plus 16 furniture pieces),
- no UK signage, modern shopfronts, street furniture, traffic lights;
- no pedestrians, no city traffic (cars are fictional GT/SUV/van);
- no dense urban reflections, shop lighting, clutter or street-level detail.

A dense London street is judged on close-up facades, signs, shopfronts and
varied props. Strada supplies none of these and its techniques do not replace
them. The useful lessons for London are atmosphere, camera/lens handling, wet
road response and car material direction, and those must be rebuilt in UE
materials anyway. Our existing London work (facades, textures, street life)
stays the visual base for the London stage.

## 5. Licensing assessment

Read: `LICENSE`, `README.md`, `THREE-LICENSE.txt`, `QR-LICENSE.txt`,
`FILMS.md`, `package.json`, `package-lock.json`, source headers and art script
headers/docstrings.

| Item | Licence / owner | Commercial use in a paid game? | Conditions / flags |
| --- | --- | --- | --- |
| Game code (`src/`, `server/`, `tools/`) | MIT, © 2026 Leonxlnx and Strada contributors | Yes | Include copyright + MIT text |
| Original models, `.blend` scenes, `public/models` | MIT per README ("game code, original assets, procedural generators and Blender scenes ... MIT") | Yes | Include copyright + MIT text |
| Procedural generators (`art/*.py`, `public/surface` textures) | MIT; README covers "procedural generators". Docstrings say all textures are synthesised, no photos | Yes | Include notice. Python tools (NumPy/SciPy/Pillow/Numba/ModernGL/FFmpeg) are dev tools only, not shipped |
| Music `Afterglow.mp3`, `Highline.mp3` | MIT as part of the repo's original assets; made by `art/score.py`; ID3 artist "Strada". README: "The game already includes its own two playable tracks" | Yes | No separate licence file for audio; keep README/LICENSE with the files. "Original" claim only comes from author |
| Photo plates `public/plates/1..9.webp` | In-game captures made by the owner | Yes as game imagery | They show Strada brand/car names. Do not reuse them as art if we rename everything; no need anyway |
| Three.js 0.180.0 | MIT (THREE-LICENSE.txt) | Yes | Only needed if JS code/shader text is reused; keep notice if so |
| qrcode-generator 2.0.4 | MIT (QR-LICENSE.txt, © 2009 Kazuhiko Arase) | Yes | Only for JS invite QR; not needed in UE |
| Dev dependencies: vite 7.3.8, playwright 1.66.0, linkedom 0.18.15 | MIT / Apache-2.0 / ISC | Dev only | Not in builds |
| Film and trailer music: "A Dangerous Gravity" (Nihilore), "Race The Sun" (Scott Buckley) | CC BY 4.0 | Only if films are posted | **Not bundled in the repo.** Credit lines are in `FILMS.md`. Not needed for the game |
| Brand: `brand/*.svg`, `STRADA`, `Passo Sera`, car names `Verona Corsa 6S / Falco R / Strale 82`, wordmarks | Not a copyright matter; MIT does not grant trademark rights | Do not use | Rename cars/brands in Overdrive; do not use logos or "Strada" |
| Fonts | No font files in repo; UI uses system fonts in CSS; Blender legend text uses Blender objects | Low risk | Before export, convert legend text to meshes/curves; check font when exporting |
| External assets | None found: no photo textures, no sound libraries, no HDRI, no downloads in code (URLs are only local dev servers and film credits) | — | Clean |

Findings:
- The repo is **MIT throughout** for original content. MIT permits use,
  modification, redistribution and sale in a paid game, provided the copyright
  notice and permission text are included ("Copyright (c) 2026 Leonxlnx and
  Strada contributors").
- Third-party licences (Three.js, QR) are MIT too; they do not contaminate the
  art assets. No GPL, no CC BY-NC, no "personal use only" items found.
- Two flags: (1) **trademark/brand**: rename cars, cars' scripts, track and
  studio; (2) **audio/plates lack their own licence file**: rely on README's
  "original assets" MIT wording; record the credit "3D models, interiors and
  audio from Strada by Leonxlnx, MIT licence" in our credits file.
- This audit is not legal advice. Get owner sign-off before shipping.

## 6. Estimated implementation time (solo, realistic)

Assumes Aryan works alone, Blueprint-first, with Blender for cleanup. Does not
include building London art, story, missions or characters.

| System | Solo effort | Note |
| --- | --- | --- |
| 1 Vehicle handling, one car | 2–4 weeks | 1–2 weeks if tuned on UE's Wheeled Vehicle template; +1–2 weeks per extra car |
| 2 Cameras + photo mode | 1–2 weeks | Data is directly reusable |
| 3 Customisation / garage | 1–2 weeks logic + 1–2 weeks UI | Material work is the bulk |
| 4 Road/terrain generation | 2–4 weeks (this route) / 4–8 weeks generic | Not needed for London; future Italy stage only |
| 5 Weather + lighting | 2–4 weeks | 1 week for basic overcast/wet London lighting |
| 6 AI opponents | 2–4 weeks race AI; +2–3 weeks traffic | Spline racing AI |
| 7 Damage | 2–3 weeks simplified; 6–10 weeks Strada-level | Recommend simplified first |
| 8 Racing + time trials | 1–2 weeks | Overdrive rules replace Strada rules |
| 9 Audio | 4–8 weeks | No sound files included; sourcing/free CC0 sounds extra |
| 10 HUD + menus | 3–6 weeks | Core HUD 1–2 weeks |

Whole-path estimates for a "Strada-like" Unreal foundation:
- **Art-only transfer** (Corsa 6S + cockpit, cleanup, materials, UE vehicle
  blueprint, cameras, basic HUD): **4–7 weeks**.
- **One car, all 10 systems at a good prototype level** (simplified damage,
  sample-based audio, one track): **3–5 months** full-time solo.
- **All 3 hero cars + 3 interiors + customisation + full damage + AI + audio,
  Strada parity**: **7–10 months** full-time solo.
- **London visual parity with real facades and street life**: not counted
  above; separate work using our London pipeline.

Saving by using Strada talent/art instead of making it: three hero car bodies
and three fully modelled cabins are ready as geometry; a comparable bespoke
car + interior usually costs 2–4 weeks each with free assets. Rough art
saving: **4–8 weeks**.

## 7. Recommended migration strategy

Rules: use assets and numbers, not code. Keep MIT notice. Rename cars/brand.

1. **Decision gate.** Aryan approves the MIT use, credit line and renames.
   Freeze `scratch/strada/repo` at commit `49c6e86` as the reference; do not
   port JS.
2. **Corsa 6S first, in UE 4.27.2.** Copy the `.blend` to a working copy. Join
   and clean parts, apply all scales and modifiers, delete duplicates, UV
   unwrap, decimate to LOD0/LOD1/LOD2, split wheels with hub pivots, export
   binary FBX per [UNREAL-PIPELINE.md](UNREAL-PIPELINE.md). Build new PBR
   materials (paint, glass, trim, rubber, chrome, lights). Use the standard
   4.27 Wheeled Vehicle Blueprint. Port the `chassis.js` setup numbers (2.54 m
   wheelbase, 1,510 kg, 518 hp, 7 gears, grip, CG, aero) and tune.
3. **Corsa cockpit.** Import the Cabin/Instruments/Wheel meshes, decimate,
   assign materials, attach a steering wheel with pivot and simple needle
   logic. Hide or simplify gloves until later. Rebuild gauges in UMG/material.
4. **Cameras, HUD and race skeleton on the existing London stage.** Five
   camera offsets from `defaultViews`; UMG core HUD; race/time-trial
   checkpoints and ghost on the London track spline using SaveGame. This is
   where work meets current London assets; Strada's route and map do not
   replace them.
5. **Prove one full race loop** (load → drive → checkpoints → results) before
   importing more Strada art.
6. **Then transfer in waves**: Falco R and Strale 82 exteriors and interiors;
   traffic vehicles (`Viaggio.blend`); `Lampglass.blend`; the optional Italian
   stage kit (`Villages`, `Stella`, `Viaducts`, `Segnali`,
   `Osservatorio`, `Porto`) only when the Paris/Italy stage work starts.
7. **Systems in order**: customisation materials → simplified damage → AI
   opponents → wet London lighting/weather in UE materials → sample-based
   vehicle audio → full menus/photo mode.
8. **Do not carry over**: JS runtime, GLSL, procedural sky/terrain, route
   tables, WebRTC/Cloudflare private drive, HTML/CSS UI, browser tests/film
   tools, Strada names/logos.
9. Keep the fixed Story Bible, London buildings, story, missions and
   characters untouched. Strada has no London content, no mission logic and
   no characters.

## 8. First 10 things to transfer or recreate (priority order)

1. Corsa 6S exterior mesh, cleaned, decimated, new UE PBR materials, LODs.
2. `chassis.js` `setup[]` data + power/gear tables and drivetrain design →
   UE Wheeled Vehicle Blueprint configuration (recreated, not code).
3. Corsa 6S cockpit (cabin + wheel + gauge faces), UMG/material dials,
   steering wheel rotation.
4. Five camera offsets/FOV/tilt from `renderer.js` → UE camera rig.
5. Core HUD set (speed, gear, RPM, timer, position, warnings) → UMG.
6. Race/time-trial skeleton: 4 km sector idea, +1/+3/+8 s penalties, ghost
   replay as SaveGame (adapt to Overdrive rules).
7. Paint/rims/livery definitions from `livery.js`, `motor.js` colours → UE
   material instances and mask/decal textures.
8. Traffic vehicles from `Viaggio.blend` (Livia, Rocca, Borgo) + `Lampglass`
   covers, after the first car pipeline works.
9. Falco R and Strale 82 exteriors + interiors (race numbers 24/68/82).
10. Best Italian-stage pieces for the future Italy stage only
    (`Villages.blend` with its 3K atlas, `Stella.blend`, `Viaducts.blend`,
    `Segnali.blend`, `Osservatorio.blend`, `Porto.blend`).

## 9. Bottom line

**Strada is a good donor of car art, cockpit art and design notes, not a
technical foundation for Project Overdrive.**

- It does not save months. Almost none of its runtime runs in Unreal 4.27.2:
  32,468 lines of Three.js JS, ~7,400 lines of WebGL GLSL shaders, AudioWorklet
  synthesis, Web Workers, and a WebRTC/Cloudflare relay all stay behind.
  Every one of the 10 systems must be rebuilt in Blueprint/C++, materials,
  UMG and UE audio.
- It does not make Overdrive look photoreal. Strada's look is a smart mountain
  scenery shader package; it has no London facades, signs, shopfronts, crowds
  or British street detail, so the look does not hold at London street level.
- What is genuinely useful and free (MIT, commercial OK with credit):
  three detailed fictional sports cars (154–163k tris each), three complete
  interiors (123k tris each), three light traffic vehicles, one lamp-glass
  set, a 21-building Italian hill-town kit with furniture, and strong design data for
  handling, cameras, race rules, HUD and damage ideas.
- Sensible use: **rebuild one UE 4.27 car from Strada art first** (Corsa 6S +
  cockpit + handling numbers on the existing London track), keep credit and
  rename the cars. If that prototype is good, bring the other two cars and
  interiors. Leave the WebGL code, the mountain route and the online mode
  behind. If we instead tried to rebuild Strada's tech in Unreal, we would
  spend more time than it takes to build a normal UE racing prototype.

Savings estimate: art **4–8 weeks**; systems **none by code** (design
reference only); prototype with one car driveable in UE: **4–7 weeks solo**.

Key evidence paths inside `scratch/strada/repo/`: `LICENSE`, `README.md`,
`FILMS.md`, `package.json`, `src/route.js`, `src/chassis.js`, `src/motor.js`,
`src/livery.js`, `src/renderer.js`, `src/light.js`, `src/surface.js`,
`src/optics.js`, `src/engine.js`, `src/audio.js`, `src/race.js`, `src/trial.js`,
`src/damage.js`, `src/cockpit.js`, `src/hud.js`, `src/menu.js`, `src/duo.js`,
`server/index.js`, `art/Verona.blend`, `art/Cockpits.blend`,
`art/Viaggio.blend`, `art/Villages.blend`, `art/Viaducts.blend`,
`art/Tunnels.blend`, `public/surface/`, `public/models/`, `tests/`, `tools/`.
Inspection data: `scratch/strada/blend_report.json`, `scratch/strada/media_scan.json`.
UE 4.27 vehicle status source:
- https://dev.epicgames.com/documentation/unreal-engine/chaos-vehicles?application_version=4.27
- https://dev.epicgames.com/documentation/unreal-engine/how-to-set-up-vehicles-in-unreal-engine
- https://dev.epicgames.com/documentation/unreal-engine/vehicle-user-guide?application_version=4.27
