# STRADA Web Rendering - graphics investigation for Project Overdrive

Status: read-only investigation. Date 2026-12-21. Author: Chat 13.
Source: `https://github.com/Leonxlnx/Strada`, branch `main`, commit `49c6e86`
(clone `--depth 1`). Licence: MIT (`LICENSE`, "Leonxlnx and Strada contributors").
Scratch copy: `scratch/c_tmp/strada_web_chat13`.
The original repo was not edited. `UnrealProject` (Unreal) and the
London map were not touched. Nothing was bought, installed, built or deployed.
No feature was built.

How this was done: read `package.json`, `README.md`, `LICENSE`,
`THREE-LICENSE.txt`, `QR-LICENSE.txt`, `FILMS.md`, the headers and shader
blocks of the files named below, and measured every image in
`public/surface` and `public/plates` with Pillow. The game was not run in a
browser. Frame rates are not measured here.

Read with [STRADA_SHADER_PORT.md](STRADA_SHADER_PORT.md) (the earlier
GLSL-to-Unreal port, same clone) and [STRADA_FEASIBILITY_AUDIT.md](STRADA_FEASIBILITY_AUDIT.md).

---

## 0. Short answer

Yes. The original STRADA look can be kept exactly in a browser-first
Project Overdrive. The look is not engine magic. It is about 7.5k lines of
hand-written GLSL in `src/*.js` (MIT), drawn with Three.js 0.180.0 (MIT),
plus procedural MIT assets (textures, meshes, cars) made by scripts in `art/`.
No paid asset, subscription or external service is used by the renderer.
To keep the look, Project Overdrive must keep these shaders and constants
and must not replace them with basic Three.js materials.

Two things are not "free by default" and need a check before ship:
- `public/sound/*.mp3` (game music). See section 5.4.
- The two-player relay `server/index.js` is a Cloudflare Worker + D1 service.
  It is not part of the single-player graphics and is not needed for the look.

---

## 1. Rendering pipeline and renderer setup

### 1.1 Engine and frame API

| Item | Value | Source |
| --- | --- | --- |
| Renderer | `THREE.WebGLRenderer` (WebGL 2, GLSL ES 3.00 shaders) | `src/renderer.js` |
| Three.js | `0.180.0` (MIT, `THREE-LICENSE.txt`) | `package.json` |
| Canvas options | `antialias:false, powerPreference:'high-performance', alpha:false, stencil:false` | `src/renderer.js` |
| AA | Custom temporal resolve in `Optics`, not MSAA | `src/optics.js`, `src/reconstruct.js` |
| Camera | `PerspectiveCamera(51, 1.77, 0.222, 6600)`; near `0.077` in driver view | `src/renderer.js` |
| Units / space | Metres. Shading is **display-referred** (sRGB-like numbers in shaders), not linear PBR. No tone mapping or colour-management step; `optics.js` grades the display colour directly. | `src/surface.js`, `src/optics.js` |
| Scene graph | `scene.matrixWorldAutoUpdate=false`; world matrices are updated once per frame and reused by all passes | `src/renderer.js` |
| Layers | 0 world, 1 mirror/wide, 2 player car, 3 shadow/reflections, 4 transparent FX, 5 traffic, 6+ others, 8 puddle silhouette car, 9 shell depth | `src/renderer.js` |
| Build | Vite 7.3.8, Node 22.22+, plain ES modules, no bundler plugins for shaders (GLSL is in JS template strings) | `package.json`, `README.md` |

### 1.2 Render targets

All targets are created in `src/renderer.js`, `src/optics.js`, `src/sun-cache.js`.

| Target | Size | Format / use |
| --- | --- | --- |
| `mainTarget` | view size × resolution scale × DPR (capped per preset) | Colour + `DepthTexture` (UnsignedInt). Main scene, MRT by alpha tags. |
| `mirrorTex` | `mirrorScale × main` (~0.35–0.89) | Wet-road planar reflection, mipmapped; rendered with scissor band in adaptive mode. |
| `cubeTarget` | 256–512 per preset | `WebGLCubeRenderTarget` for car paint/glass reflections, updated from car position at y + 1.224 m; one face per frame unless forced. |
| `SunCache` atlas ×2 | 1280–3840 wide × 5/8 high | Shadow depth atlas (`DepthTexture`, `compareFunction=LessEqualCompare`, linear), two maps for cross-fade when the shadow box moves. |
| `Optics`: `previous`, `current` | output extent (CSS pixels × up to 1.53) | Temporal accumulation buffers. |
| `Optics`: `light` (bright) and `scatter` (veil) | 1/2.85 – 1/4 of main | `isolate` bright pass and `scatter` glow/shafts. |
| `Optics`: `localAir`, `previousAir` | 1/1.54 – 1/3.47 of main | Near-field AO and shadow-map sun shafts, blended over two shadow atlases. |
| `basin` reflection chart, cockpit sun map, cockpit mirror | own sizes, see `src/basin.js`, `src/cockpit.js` | Far-shore reflection bake, dashboard reflections. |

### 1.3 One frame (in order), `Renderer.draw`

1. `stream(d)`: keep road chunks `[c-rear, c+road]`, each 80 m (`CHUNK`),
   built by `corridor()` in `src/road.js`; drop old chunks.
2. Per-frame logic: guardrails, light rig update, site updates (forte,
   waterfall, observatory, timing, porto, wings, villages, funivia, stella).
3. Car and traffic transforms (`updateCar`, `updateTraffic`), camera
   (`positionCamera`), lens (photo mode), rain, leaves, skid trails, crash FX.
4. `sunCache.begin/advance`: decide if the shadow atlas needs a refresh
   (every ~19.65 m of travel, split over two frames) and render it via
   `shadow()`: scene with `MeshDepthMaterial` override, then vegetation
   depth proxy. Orthographic box 110 m × 66 m, 1–238 m.
5. `basin.update`: far shore/lake chart.
6. Reflection schedule (`reflectionSchedule` in `fidelity.js`):
   - `reflections()`: cube probe (car paint/glass environment), full or one
     face per frame.
   - `mirror()`: planar road mirror from a reflected camera about the road
     plane (`roadPoint`, grade, bank normal). Adaptive mode renders only the
     screen rows where the road is visible (`reflectionBand`).
7. Cockpit mirror and cockpit sun map when in driver view.
8. Main scene render into `mainTarget` (opaque + transparent), with optional
   merged road strips (`RoadBands`) and shell depth pre-pass (`cover`, layer 9).
9. `optics.finish(r)`: post chain (section 2, post).

### 1.4 Post-processing chain (`src/optics.js`, `src/air.js`, `src/reconstruct.js`)

All passes are full-screen triangles with `ShaderMaterial`. All use the same
uniform block. Passes in order:

| Pass | Shader | What it does |
| --- | --- | --- |
| 0. Air | `airPass` in `src/air.js` | Near-field cavity AO from depth + normal via 6–10 rotated taps; and **sun shafts**: 10–22 comparison taps through the shadow atlas along the view ray (up to 74 m), blended between current and previous atlas by `shadeHistory`. Outputs to `localAir`. |
| 1. Resolve | `applyAir + resolve` in `optics.js` + `reconstruct` | Temporal accumulate: reprojection for world, sky (rotation only) and car body (rigid transform); neighbourhood clamp, depth test, disocclusion rejection; 8-tap subpixel jitter (`offsets`); depth-of-field iris in Photo mode (17-tap disc); 5-tap Catmull–Rom history for car lacquer; edge-directed AA on high contrast (using airQuality). Outputs `current`. |
| 2. Isolate | `isolate` | Bright pass at 1/2.85–1/4 resolution: 4 bilinear taps; white luminance threshold `smoothstep(.684,.99)`; **red tail-light mask** (`red` term) plus a sky transmission mask in alpha for shafts. Outputs `light`. |
| 3. Scatter | `scatter` | Glow blur at low res: diagonal + axis taps; plus a radial **light-shaft blur from `lightUV`** (sun screen position, 10/14/18 steps, limited to `distance² < 1.6`). Outputs `scatter`. |
| 4. Final | `applyAir + final` (`develop`) | Exposure/bloom composite, motion blur from `worldFlow` and `shutter`, DOF mix, vignette, volumetric light mix, sun glow (`veil`), red glow for tail lamps, reduce motion, then the grade: `c=(c-.345)*1.087+.351`, cool toe, saturation `(.944+.062*dusk-.091*rain)`, vignette `1.033-.479*vig`, shoulder compression above `0.746`, film grain `.0073`. Outputs to screen. |

The grade is the same `develop()` equation that was ported to Unreal in
`STRADA_SHADER_PORT.md` section 2, so it is easy to check for parity.

Also in this domain: `warmup.js` compiles and links shaders with
`compileAsync` before the first frame, and `driving-resolution.js` holds the
adaptive-resolution controller and optional `EXT_disjoint_timer_query_webgl2`
GPU timer.

---

## 2. Shader systems (inventory)

49 files in `src/` contain GLSL (`/*glsl*/` blocks). Total is about 7.5k GLSL
lines. GLSL is embedded in JS, not in `.glsl` files. Shared chunks:
`common` and `skyFunctions` (`light.js`), `soilGLSL` (`soil-view.js`),
`grainGLSL` (`bosco.js`), `alpineSurface` (`alpine.js`), `ripple` and
`streamFrag` (`creek-shaders.js`), `reconstruct` (`reconstruct.js`),
`airPass` (`air.js`), `glazing` (`glazing.js`), `weatherPane`/`weatherVertex`
(`cockpit-weather.js`), `rollingVertex`/`rollingFragment` (`rolling.js`),
`liveryShader` (`livery.js`), `cragVertex` (`falesia.js`).

### 2.1 Core and shared

| File | GLSL / entry | What it does | Used by |
| --- | --- | --- | --- |
| `light.js` | `common`: `sunShaft`, `fogTint`, `aerial` (distance haze), `ambientLight`, `coverageAt`, `staticShadow`, `surfaceLight` | Shared light/fog/shadow functions. `aerial` adds mist and forest/rain thickness; `surfaceLight` samples the shadow atlas with PCF and history blend. | Every world shader |
| `light.js` | `skyFunctions`: `air`, `mountain`, `atmosphere`, `lake`; `makeSky` | Sky dome box shader (see 3.2). `air()` reads the two 6D LUT textures; `mountain()` draws the ridge panorama `aretes` with snow/sea mist; `lake()` renders the whole lake surface and far-shore reflection from the sky box for below-horizon rays. | Sky dome, road mirror, glass, probe (via `air`/`atmosphere`) |
| `surface.js` | `worldVertex` + `roadFrag`, `groundFrag`, `hardFrag`, `signFrag`, `bankDepth`, stream | Road, terrain, guardrail/props, signs (see 2.2). | Road chunks, terrain, props |
| `optics.js` | `resolve`, `isolate`, `scatter`, `final` | Post chain (section 1.4). | Full screen |
| `reconstruct.js` | `reconstructScene()` | Subpixel lattice reconstruction for adaptive resolution. | Inside `resolve` |
| `air.js` | `airPass`, `applyAir` | Cavity AO and volumetric shafts (section 1.4). | Post pass 0 and mixed into resolve/final |
| `soil-view.js` | `soilGLSL`: `groundContact`, `mossAndGravel` | 729 KiB `DataTexture` (432², RGBA) of ground height and contact, rebuilt from the CPU worker every 80 m; used for contact between props, feet and the soil. | Vegetation, stream, riva, undergrowth |
| `alpine.js` | `highPass`, `snowField`, `snowDepth`, `firn` | Late snow above the tree line on the upper climb, world-fixed coordinates. | Terrain, vegetation |
| `bosco.js` | `grainGLSL`: `bedGrains`, `duff`, `firn` | 512×512×2 `DataArrayTexture` (`bosco.bin`) of pressed leaves, fir needles and mineral flakes; two layers (forest duff, loose schist), parallax for the first metres; also `forestGLSL`. | Terrain, vegetation |
| `falesia.js` | `cragVertex` (+ helpers) | Schist crag/outcrop vertex shape with strata. | Nature rocks |

### 2.2 Road, terrain and hard surfaces (`surface.js`)

- `roadFrag`: asphalt from `chip`, `weather`, `fields` textures:
  - base colour `mix((.321,.317,.318),(.373,.347,.309), sideGutter)` plus
    large/fine variation; gutter, shoulder, lane wear;
  - markings: white 78 mm edge line at |x| = 3.937 m and broken centre line
    (4.5 m period, 9 m cycle), analytic AA with `fwidth`, worn paint mask;
  - timing-run decals (chalk, chequer at 24 km, brass strips) when `timedRun`;
  - storm drain grates (`paint.r < -.61`: slots, seal, bolt);
  - wetness: `wet = damp*(1-inside*.442)`;
    `water = top.g*.95 + shape.y*.39 + …`;
    **`puddle = smoothstep(.643,.783, water + .029*rain) * wet`**;
    `moisture` and `roughness = .643 - .31*moisture - .321*puddle`;
  - rain rings: `rings()` capillary waves on standing water when `rain` > 0.025
    (visible under 24 m);
  - local light pools: `localLight()` adds tail/head lamp projection, brake
    light, car contact AO shadow, roof/flank shadows and crash light;
  - reflection: mirror texture sampled with `mirrorVP`, distortion from
    bump + puddle, roughness-dependent LOD; `reflectivity` from Fresnel and
    `moisture`/`puddle`;
  - sun specular, sparkle from quartz grains, tunnel light strip tint;
  - `passId > 1.5` branch: a simplified local pavement fills the lower
    hemisphere of the car paint probe (no recursion into its own mirror).
- `groundFrag`: hillside terrain. Blend of rock/soil/grass/moss/snow from
  vertex colour `tone` (altitude, slope), `schist`, `slate`, `fields`,
  `chip`, `bosco` duff, snow from `alpineSurface`; planar world UV; computes
  micro-normal, sun, AO, damp glint, far ridge tint (`highlandColour`),
  aerial fog.
- `hardFrag`: guardrails, stone, lamps, tunnel fittings. `coord.x` drives
  sub-modes: wood posts (knots via `fields`/`schist`), **steel guardrail**
  (plates, joints, bolts, worn galvanising, grime, sky reflection on the
  W-beam), grooves, lamp-glass prisms, and generic painted props; plus scuff
  primer from `vScuff` when the rail is damaged.
- `signFrag`: sign face from the `signs` atlas (emissive-ish with damp
  sheen, dust, headlight glow) and poles/alloy by `paint.z` material id.
- `stream`: `streamFrag` from `creek-shaders.js` - creek water with gravel
  bed cells, flow ripples (`ripple`), waterfall landing rings, fresnel probe
  reflection.
- `bankDepth`: depth-only pass that writes bank relief before rocks, so the
  soil shader only shades where visible.

### 2.3 Foliage and vegetation

| File | What it draws | Key techniques |
| --- | --- | --- |
| `vegetation.js` | Instanced trees, far tree line, bushes, ferns, ground cover, rocks, ivy hosts | Instanced meshes with per-instance `info`, colour and `keep` dissolve; near/far LOD swap by distance with complementary dither masks (no double layer); far trees use `treeline.webp` cards (masked, alpha test `.395 + canopySample.y*.64`); near leaves use `botany.webp` with mip-bias and edge-on thinning; two-sided translucency through thin leaves, sky visibility from `fields`, wind sway on vertex; shadows and reflections use a shared `DEPTH` variant |
| `leaves.js` | Airborne and settled autumn leaves (single `InstancedMesh`) | Custom blade geometry (`leaf-blade.js` DataTexture 256²), PBR-ish lamina: back light transmission, vein, wetness, specular bead, contact shadow and lamp pools on settled leaves; alpha-tag 0.62 so temporal resolve shortens history on tumbling leaves |
| `sprigs.js`, `underplant.js`, `sottobosco.js`, `ivy.js`, `meadow.js` | Undergrowth, roadside plants, ivy on rocks, meadow flowers | Masked card shaders using `botany`/`grove`/`bosco` data, wind, soil contact, pass-specific LOD |
| `crinale.js` | Distant ridge tree silhouette / skyline | Masked cards from `treeline`, ridge height tables |
| `riva.js`, `riva-roots.js` | Lake shore scree, brush, juniper, exposed roots | Regional instanced cards, fitted to shoreline survey |
| `argine.js` | Embankment stones, rushes, retaining walls | Instanced batch, `schist`/`slate`/`chip` |
| `grove-view.js`, `nature-lod.js`, `stone-view.js`, `scatter.js`, `scatter-worker.js` | Scatter placement, LOD geometry, stone view | CPU side of the foliage system |

### 2.4 Sky, atmosphere and water

| File | What it draws | Key techniques |
| --- | --- | --- |
| `light.js` (`makeSky`) | Sky box, mountains, lake | `air()` blends two 6144×1536 LUTs (`luce`, `tramonto`) as one 3D cloud volume: integrated opacity, skylight, visibility, plus transmission towards two sun elevations and high cirrus. Sun disc + corona, storm tint from `rainCloud`, shoulder compression above 0.764. `mountain()` samples `aretes` (8192×768) with sea horizon scaling, snow/lighting, moving valley mist and sun rim. `lake()` below the horizon renders the lake, waves from `onda.bin` and far-shore chart reflections. |
| `basin.js` | Lake basin, far shore, islands, harbour, fortress, viaducts, boats | Lake surface shader sharing `skyFunctions`; far-shore reflection chart rendered into a small target and refreshed on a budget (`reflectionBudget`); shoreline foam/wetline, buildings atlas, boats. |
| `cascata.js` | Waterfall curtain, rock, landing spray/mist | `curtain` (flow-time UV, foam, opacity), `rock` (slate/schist), and `dustVert`/`dustFrag` instanced pool of 768 droplets + mist clouds |
| `creek.js` / `creek-shaders.js` | Bosco Verde creek geometry + water | Ripple displacement in vertex and stream shader |
| `bridges.js`, `tunnels.js`, `forte.js`, `funivia.js`, `porto.js`, `osservatorio.js`, `stella.js`, `villages.js`, `cronometro.js`, `lamp-glass.js` | Site kits: viaducts, tunnels (lamp + wet streaks), island fortress, cable cars, harbour, observatory, lighthouse/belvedere, villages, timing gantry, lamp glass | Each has its own `ShaderMaterial` variants using the shared `common` light/fog, atlases (`villages`, `bridges`, `tunnels`, `forte`, `stella`) and procedural/vertex-colour surfaces |
| `weather.js` | Rain | 17,736 instanced streak quads in a 32×16×32 m periodic cell around the eye; streaks stretch with apparent wind and speed, fade near/far, blend additively with `preserveTags` blending so alpha tags for the temporal resolve are kept |

### 2.5 Vehicles (paint, glass, wheels, trim)

| File | What it does | Key techniques |
| --- | --- | --- |
| `motor.js` | One program per car (`Motor`): paint, glass, trims, lamps, cabin window, wheels, damage, dirt, wipers reflection | Per-vertex `finish` attribute (2 bytes: material id + occlusion) selects one of 21 `finishColor()` entries (paint, dark glass, black trim, rubber, alloy, chrome, red/amber lamps, plate, blue/orange accents, forged rim, etc.). Paint: clear coat Fresnel `pow5(1-NV)`, gloss/satin/pearl flop (nacre tint), micro-normal, metallic/roughness-like response `spec`, cube-probe reflection with parallax-corrected hit box (`shell 9.2×12.7×14`), gloss highlight with two-lobe energy spread (`pow(ndh,523)` + `pow(ndh,2450)`), rain beads from `beads.png` with refraction micro-normal, dirt film/streak/mud from `fields`, tunnel ceiling light reflections, water droplets glinting the probe, `surfaceTag` and `interiorShade` uniforms, `LITE` variant for traffic (cheaper path, no damage/cabin). Paint colours: 8 (`colours` array), finishes gloss/satin/pearl. |
| `glazing.js` | Cabin glass and see-through windows, seats, gloves, wipers | Ray-traced analytical cabin inside the car shader (`cabinRail`, `cabinRake`, `cabinColumn`, `cabinLeft/Right/Reach`): finds nearest cushion/head pad/glove/hands/steering wheel through the pane, far-window view samples the cube probe with transmission tint, heater/seals/wipers; used from `motor.js` via `cabinView`. |
| `rolling.js` | Wheel spokes, rims, hub motion | Vertex/fragment term for rotating spoked wheels; integrates the 7.28 ms optics exposure over a periodic spoke pattern to avoid strobing, `forgedRim`, arch liner, damaged wheel rule |
| `livery.js` | Liveries, race numbers, decals | `liveryShader`/`racingPaint`, applied to paint finish id 0 |
| `aero.js`, `flex.js`, `wings.js`, `wishbone.js`, `calipers.js`, `rim.js`, `chassis.js` | Wing flap, body flex, antenna, suspension arms, calipers, rim selection | Vertex animation and mesh parts (some GLSL for flap/flex) |
| `crash-shaders.js`, `crash-fx.js`, `crash-trim.js`, `crash-bodies.js`, `crash-chips.js`, `crash-wear.js`, `crash-road.js`, `crash-skin.js` | Impact particles and deformation | Instanced particle batches: streaks (sparks), shards (lacquer/chrome/glass, normal from derivatives), dust clouds, halo (premultiplied contact shadow + warm light pool); dented body shell reuses the paint program; `damage*.js` update panel deformation (CPU) and feed uniforms |
| `damage.js`, `damage-glass.js`, `damage-trim.js`, `dent-lamps.js`, `lamp-glass.js`, `patina.js`, `cabin-light.js` | Damage states, cracks, lamp lens, interior light spill | Uniform-driven branches in the paint/glass/trim shaders; `lamp-glass` adds prism embossing and glow |
| `contact-trails.js` | Tyre smoke haze + skid/trace marks | Two dynamic instanced buffers (1040 capacity), circular reuse, partial upload |

### 2.6 Cockpit and HUD

| File | What it draws | Key techniques |
| --- | --- | --- |
| `cockpit.js` | Full interior in driver view: dashboard, dials, LCD, needles, steering wheel, gloves, reflections | ~890+ lines of GLSL; `vert` shares `common + weatherVertex`; `interfaces` (instrument faces), `cabin` (trim, materials, reflections, dust), `pane` (windscreen weather); `cockpitShaders` export. Separate depth geometry (`cabinDepthGeometry`) and sun-map reflection (`sunMap`). |
| `cockpit-weather.js` | Rain drops and wiper clears on windscreen | `weatherVertex`, `weatherPane`: wet coverage follows the physical wiper sweep, drops reform over time; `advanceWiper` syncs motor |
| `cockpit-dials.js`, `cockpit-hands.js`, `cockpit-grain.js`, `cockpit-lower.js`, `cockpit-trim.js`, `instrument-type.js`, `instruments.js`, `hud.js`, `icons.js` | Instruments drawing, hand IK, textures, 2D HUD | Canvas/DOM + shader uniforms, mostly 2D |
| `cronometro.js` | Timing gantry stopwatch face | Shader/atlas |
| `reconstruct.js` | Start/finish beacon light | Emissive material |

### 2.7 People, place and weather extras

`air.js` is also used for the near-field AO/shaft pass described above.
`crinale.js`, `argine.js`, `falesia.js`, `pietra.js`, `wayside.js`,
`placards.js`, `sign-layout.js`, `signage.js`, `sign-kits.js`, `sites`
(`falesia`, `pietra`, `argine`, `riva`) supply the remaining roadside
geometry and sign atlas. They use the same `surfaceMaterials` or small
`ShaderMaterial` variants, so their lighting and fog match the terrain.

---

## 3. Lighting and reflections

### 3.1 Sun, key/bounce/mist palette and time of day

All lighting is driven by `LightRig.update(d, time)` in `src/light.js`.
Uniforms `sun`, `keyLight`, `bounce`, `mist` feed every world shader.

| Parameter | Afternoon (`dusk=0`) | Sunset (`dusk=1`) |
| --- | --- | --- |
| Sun azimuth | -0.536 rad (~-30.7°) | same |
| Sun elevation | 0.206 rad (11.8°) | 0.062 rad (3.55°) |
| Key light RGB | (1.09, 0.94, 0.71) | (1.22, 0.639, 0.32) |
| Bounce/ambient RGB | (0.465, 0.495, 0.547) | (0.378, 0.341, 0.39) |
| Mist/fog RGB | (0.728, 0.805, 0.871) | (0.803, 0.623, 0.571) |

`style` is `afternoon`, `sunset` or `journey` (journey blends `dusk` with
`smooth(12500, 23500, d)` along the 24 km route). Rain clouds (`cover`)
scale key light by `1 - 0.933*cover`, push bounce/mist greyer, and blend
the sky and fog to storm colours. `forest` (0..1 from the route's forest
mask), `under` (tunnel shade), `rain` (0..1), `damp` (wetness 0..1) and
`rangeShift` move the light and fog with the road.

There are no real-time Three.js lights. Every surface shader computes its
own `ambientLight() + keyLight * NdotL * surfaceLight()` and the only
dynamic light sources are analytic terms in the road and paint shaders
(car tail/headlights, brake, tunnel ceiling strips, crash light, lamp field).

### 3.2 Shadows

- One sun shadow map: orthographic box (-55..55, -33..33, 1..238 m)
  looking at a point 28 m ahead of the car; `snapShadow()` snaps it to
  whole texels so the map does not shimmer.
- `SunCache` keeps two depth targets and cross-fades the old and new atlas
  over ~0.2 s (`shadeHistory`, `shadeLast`) while the box moves ~20 m.
- Static world meshes are rendered into the atlas with `MeshDepthMaterial`;
  foliage uses its own `nature.depth` proxy material. The atlas is searched
  with `sampler2DShadow` and 4-tap rotated PCF (`coverageAt`), filtered more
  heavily at the atlas edges to hide the border.
- Sun shafts use the same atlas: `airPass` traces up to 22 shadow taps per
  pixel along the view ray; the `scatter` post pass adds the 10/14/18-step
  radial blur from the sun screen position. This is what makes the light
  shafts in mist appear under the canopy.

### 3.3 Sky model

- Sky dome: 2×2×2 box, depth trick `gl_Position = clip.xyww`, `renderOrder 100`,
  `depthWrite:false`. Fragment is `atmosphere(d)`, or `lake(d)` below the
  horizon when the camera is above water.
- `air(d, u)` is a single continuous cloud volume lookup: `luce` (integrated
  opacity/skylight/visibility) and `tramonto` (transmission) are sampled
  with LOD chosen by `passId` so mirrors and probe faces get prefiltered
  versions. Day/sunset gradients, warm horizon, cloud layer, storm cover,
  shoulder compression, sun disc `smoothstep(.999932,.999961,s)` and
  corona `0.22*s^467 + 0.243*s^1968`.
- Mountains: `aretes` panorama with longitude `u + rangeShift` (the range
  slowly shifts with distance), altitude `angle/relief`, snow/lighting,
  valley mist from `fields`, sun rim, storm fade, and a "sea gate" near
  Costa d'Oro that flattens the ridge to a coastline.
- Sky visibility (`shadeLast`, `shadeHistory`) also tints the sky and
  disables shafts when the camera faces away (`facing < -0.67`) or in rain
  (`weatherRain > 0.945`).

### 3.4 Wet-road puddles and planar mirror

- Planar mirror camera is the main camera reflected across the local road
  plane (grade + bank); `mirrorTex` is a mipmapped target. Its resolution is
  `mirrorScale` of the main buffer (0.35–0.89 by preset, higher when
  parked), and in adaptive driving the render is scissored to the rows the
  road covers (`reflectionBand`).
- Mirror content is the real scene (sky, trees, cars, guardrails, signs,
  lamps), layer 1/3/4/5/8; the player car uses a lighter `reflector` model
  on layer 8 so puddles get a silhouette.
- In `roadFrag`, the mirror is projected via `mirrorVP`, distorted by
  bump plus puddle factor, LOD from `rough` and screen footprint, and
  mixed by `reflectivity` = `(.033+fres*.316)*moisture + (.31+.36*fres)*puddle + .036*fres`,
  masked by lane lines, distance (>201 m) and shoulder.
- Rain adds expanding rings that perturb the normal and add a small sky
  glint. Puddle coverage threshold is tied to `water` (weather texture `G`,
  `fields` `Y`, grit) plus `0.029*rain`, times `damp`.
- Reflections refresh cadence: puddles every frame or every other frame
  depending on speed and heading change; cube probe one face per frame or
  full update on car change/cut (`reflectionSchedule`).

### 3.5 Car, glass and object reflections

- Environment probe: a cube camera at car position + 1.224 m, 256–512 px,
  mipmapped, updated incrementally (8 face order, one face per frame) and
  rendered with `passId=2` (road fills its lower hemisphere with local
  pavement). Paint, glass, lamp lens and cockpit use `textureCube(probe, ref, blur)`
  with blur from the finish (satin, matte, forged rim).
- `glazing.js` adds analytic cabin geometry for glass: seats, head pads,
  gloves and wheel are computed by ray intersection inside the shader;
  the far window samples the probe with transmission tint so you see the
  valley through the car.
- Lamps: head/tail lights are analytic emitters in the road shader
  (`localLight`) and in the leaves/trails shaders, not light objects. The
  tail bar and brake light tint the post `isolate`/`final` passes with a
  dedicated red mask so brake lights bloom red without tinting leaves.

---

## 4. Weather system: rain, fog, mist, light shafts, wetness

| Element | Where | How it works |
| --- | --- | --- |
| Weather modes | `src/climate.js`, `settings.js` | `weatherNames = ['Changing','After rain','Rain','Dry']`; prefs `weather` in settings. In `Changing`, rain and cloud cover are fixed to route distances (bands around 4.4–6.9 km, 12.4–14.3 km, 18.5–19.7 km) and `damp` dries between them. `Rain`: rain 1, cover 0.974. `Dry`: `damp=0`. |
| Rain | `weather.js` | See 2.4: instanced streak quads with analytic width, camera distance fade, canopy attenuation (`forest`), dusk dimming, tunnel suppression (`rain*(1-tunnelShade)`). |
| Rain on road | `surface.js` `roadFrag` | `rain` adds puddle water and falling rings; `damp` drives wetness and roughness. |
| Rain on car/glass | `motor.js` (`beads.png`, `fields`), `cockpit-weather.js` | Droplet normal map, drips, road spray; wipers sweep the windscreen with a wet/dry mask. |
| Rain on traffic | `motor.js` `LITE` branch | One `beads` read, cheaper path for cars up to a lane away. |
| Fog and haze | `light.js` `aerial`, `fogTint` | Distance haze `1-exp(-dist*thick)`, `thick = .00082 + forest*.00197 + rainCloud*.00581` (display units); extra falloff near sight distance (650 m default, from preset); tinted by `mist` plus warm sun when looking towards the sun. |
| Valley mist | `light.js` `mountain`, `cascata.js` mist, `fields` noise | Low mist band at mountain base, animated with `clock`; waterfall landing pools produce 64 slow mist sprites. |
| Light shafts | `air.js` + `optics.js` `scatter` + `final` | Shadow-map ray march per pixel (up to 74 m) plus radial glare from the sun position; scaled by `woods` (`forest`), `dusk`, and reduced in rain (`1-weatherRain`) and tunnels (`1-inside`). |
| Wetness | `damp` uniform from `climate()` | Affects road, hillside glint, leaves, car paint droplets/mud, rail and sign sheen. |
| Tunnel shade | `route.js` `tunnelShade(d)` -> `under` | Darkens ambient (`mix(1., .452, under)`), suppresses sun shadow, switches tunnel lamp hue (`tunnelLampColors`) and adds lamp strips in the car paint shader. |

---

## 5. Texture handling, quality settings and licences

### 5.1 Loading and filtering

- `src/surface-images.js`: images load with `THREE.ImageLoader` from
  `public/surface/` (or the asset base resolved by `src/asset.js`), no
  canvas conversion so alpha channels stay exact.
- Repeat-wrapping for tiling data; clamp on `luce`, `tramonto`, `aretes`.
  Anisotropy 4 on `weather`, `chip`, 4 on `bosco` array, 2 on `bark`,
  `schist`, `slate`.
- Size cap: `mipSize()` halves only the "compact" set
  (`luce`, `tramonto`, `aretes`, `treeline`, `villages`, `stella`, `bridges`,
  `forte`, `tunnels`) on coarse-pointer screens ≤ 960 px when graphics is
  Auto or Low (`settings.js` quality index 0 or 1), using `createImageBitmap`
  resize if available. Road markings, signs, near foliage, paint and
  instruments keep full resolution. Switching preset reloads the set after
  550 ms (debounced).
- Max texture size is requested from `renderer.capabilities.maxTextureSize`
  (`SurfaceImages` constructor).

### 5.2 Texture and data set inventory

All files below are original assets of the STRADA repository and are covered
by its MIT `LICENSE`. Every generator is in `art/` (or `tools/` for tables);
the "source" column says what the generator uses. I found no third-party
photo, stock or scanned texture in the repo. Textures are not in `art/`:
`art/` holds the Python generators, `public/` holds the outputs.

| File | Size (px) | Format | Role / channels | Generator and source |
| --- | --- | --- | --- | --- |
| `surface/weather.png` | 1024² | RGBA PNG | Road top field: R macro tone, G puddle water amount, B/A grime/tar | `art/surfaces.py`; seeded noise, no source imagery |
| `surface/chip.png` | 1024² | RGBA PNG | Aggregate/mineral grain for road, stone, rock, hard surfaces | `art/surfaces.py` (also referenced by `art/bosco.py`, `art/slate.py`) |
| `surface/fields.png` | 1024² | RGBA PNG | Macro world variation, wind for clouds/mist/water, snow, dust | `art/surfaces.py`; seeded fields |
| `surface/beads.png` | 1024² | RGBA PNG | Capillary water beads on paint and glass (derivatives, height, roughness) | `art/surfaces.py` |
| `surface/bark.png` | 1024² | RGBA PNG | Bark for trunks and branches | `art/surfaces.py` |
| `surface/schist.png` | 1024² | RGBA PNG | Schist/rock strata, knots, wear | `art/surfaces.py` / `art/bosco.py` |
| `surface/slate.png` | 1536² | RGBA PNG | Slate/cliff strata | `art/slate.py` |
| `surface/groves.png` | 1024² | RGBA PNG | Far-shore forest canopy (R shadow, G species, B AO, A height) | `art/canopy.py`; synthetic stems/crowns |
| `surface/treeline.webp` | 2048×2560 | RGBA WebP | Far tree-line card atlas (per-compass swatches) | `art/treeline.py`; built from the `art/botany.py` leaf kit |
| `surface/botany.webp` | 2048² | RGBA WebP | 4×4 leaf/branch/ground-cover cutout atlas with pigment/venation in alpha | `art/botany.py`; branching rules, seeded |
| `surface/luce.webp` | 6144×1536 | RGB WebP | Sky cloud volume LUT: integrated opacity, skylight, visibility | `art/atmosphere.py`; radiative transfer on a seeded cloud bank (ModernGL, draft mode available) |
| `surface/tramonto.webp` | 6144×1536 | RGB WebP | Sky cloud volume LUT: transmission towards two sun elevations + cirrus | `art/atmosphere.py` |
| `surface/aretes.webp` | 8192×768 | RGBA WebP | 360° mountain ridge panorama with snow/rock shading | `art/range.py` |
| `surface/relief.webp` | 640×7808 | RGB WebP | Terrain relief survey strip used by the nature/scatter system | `tools/relief.mjs` |
| `surface/bosco.bin` | 512×512×2 layers | RGBA DataArrayTexture (2 MiB) | Forest floor beds (duff layer, loose schist layer): normal slope, height/cavity, botanic/mineral index | `art/bosco.py`; millimetre-scale solver, no art input |
| `surface/onda.bin` | 512² | RGBA float/int table (1 MiB) | Two wind-wave bands: dH/dx, dH/dz per band for lake and creek | `art/onda.py`; periodic slope tables |
| `surface/villages.webp` | 3072² | RGBA WebP | Village building atlas (8×8 cells) | `art/villages.py` |
| `surface/tunnels.webp` | 2048² | RGB WebP | Tunnel lining/portal atlas | `art/tunnels.py` |
| `surface/bridges.webp` | 1536² | RGB WebP | Viaduct/bridge atlas | `art/bridges.py` |
| `surface/forte.webp` | 1536² | RGBA WebP | Island fortress atlas | `art/forte.py` |
| `surface/stella.webp` | 2048² | RGBA WebP | Punta Stella lighthouse/belvedere atlas | `art/stella.py` |
| `plates/1..9.webp` | 2429×1518 | RGB WebP | Loading-screen photographs (owner's in-game Photo mode shots) | Captured in game; original assets |
| `models/*.car`, `*.bin` | binary | custom formats | Cars (`0..5` + `-lite`), site kits, `pass.bin` tree kit, `cockpit.bin`, `cockpit`/`lampglass`/`ivy`/`sottobosco`/`rami` kits | `art/Verona.py`/`coachwork.py`, `art/Viaggio.py`, Blender scenes and export scripts in `art/`, `tools/` |

Runtime-generated data textures (not files): `leaf-blade.js` 256² blade map,
`cockpit-grain.js` DataTexture, `damage.js` damage mask, `soil-view.js`
432² contact field, `signage.js` sign atlas drawn on canvas, decals from
`livery.js`.

Approximate GPU memory for the surface set at full resolution: about
250–330 MB of decoded RGBA including mipmaps (largest: `luce`+`tramonto`
≈ 75 MB, `villages` ≈ 48 MB, `aretes` ≈ 32 MB, `treeline` ≈ 27 MB,
`botany` ≈ 21 MB). Handheld Auto/Low halves the compact nine.

### 5.3 Quality presets and graphics settings (`src/fidelity.js`, `src/settings.js`)

Six presets (`profiles`), settings key `quality`:

| Preset | Render scale | Pixel cap | Mirror scale | Probe cube | Air quality | Shadow atlas (px wide) | Draw density | Road ahead/back (m) | Sight (m) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Auto | dynamic (starts ≤1.02, floor 0.31–0.69) | 2,100,000 | adaptive (≤0.712 parked) | 256 | adaptive | adaptive (1280–3072) | 0.87 | 930 / 467 | 844 |
| Low | 0.74 | 1,630,000 | 0.344 | 192 | 0.72 | 1280 | 0.68 | 774 / 467 | 702 |
| Medium | 0.935 | 2,350,000 | 0.487 | 256 | 0.935 | 1792 | 0.935 | 935 / 467 | 849 |
| High | 1.0 | 4,020,000 | 0.64 | 320 | 1.0 | 2304 | 1.0 | 1088 / 549 | 988 |
| X-High | 1.067 | 5,120,000 | 0.763 | 384 | 1.14 | 3072 | 1.18 | 1250 / 625 | 1135 |
| Ultra | 1.17 | 6,720,000 | 0.875 | 512 | 1.28 | 3840 | 1.38 | 1410 / 709 | 1280 |

Other Video settings: `dynamic` (Adaptive resolution - on by default),
`frameLimit`, `motion` (motion blur), `fps`, `fullscreen`. View settings that
change the image: `sky` (Afternoon/Journey/Sunset), `weather`, `camera`,
`hands`, `imperial`; Driving: `traffic`, `rival`, `cinematic`.

Adaptive resolution (`driving-resolution.js`): scales render resolution
between a floor and the preset maximum using `EXT_disjoint_timer_query_webgl2`
GPU time when available, otherwise frame pacing; steps are quantised to
0.025 and ignore differences under 0.032. Output size is held steady by
`outputExtent()` and reconstructed with up to 1.53× upscale. While driving,
the adaptive engine also cuts:
- `detail` quality (AO taps, shaft steps, shaft blur steps) down to 0.545 + scale*0.471;
- shadow atlas to 2560/3072 below scale 0.88;
- probe to 224/288 below scale 0.896;
- road mirror scale (`min(mirror, .219 + scale*.363)`) and scissor-band rows;
- long rail contour draw range, merged road strips (`RoadBands`), foliage
  LOD/dissolve distances, per-frame reflection cadence.
Parked, Photo mode and export use full preset budgets.

Handheld (coarse pointer, min side ≤ 960 px): Auto caps at 1.28 MP, Low at
0.96 MP, and the compact texture set halves.

Procedural LOD, not a setting: `climate.js` route weather, `fidelity.js`
`reflectionSchedule`, `sun-cache.js` shadow split, `landscape.js` worker
streaming 80 m chunks ahead 13 / forest 9 / rear 7 (scaled by preset),
`stream(d)` chunk release, `nature.js` view.

### 5.4 Licences and sources (money check)

| Item | Licence | Cost / conditions |
| --- | --- | --- |
| STRADA code, shaders, original assets, generators, Blender scenes | MIT (`LICENSE`, "Leonxlnx and Strada contributors") | Free for commercial use; keep the MIT copyright notice in the game or credits |
| Three.js 0.180.0 | MIT (`THREE-LICENSE.txt`) | Free; keep notice |
| qrcode-generator 2.0.4 | MIT (`QR-LICENSE.txt`) | Free; keep notice |
| Vite, Playwright, linkedom (dev only) | MIT / Apache-2.0 as per their own licences | Not shipped |
| Music `public/sound/Afterglow.mp3`, `public/sound/Highline.mp3` | Not stated in `README.md` / `LICENSE`. `FILMS.md` credits the film tracks: Nihilore ("A Dangerous Gravity") and Scott Buckley ("Race The Sun") under CC BY 4.0 | CC BY 4.0 is free but needs attribution. Aryan must confirm the licence of the two bundled game mp3s before ship. They are audio, not graphics |
| `server/index.js` relay | Cloudflare Worker + D1, own code (MIT as part of repo) | Cloudflare account needed only for two-player online; not needed for solo or graphics |
| Textures, meshes, plates | All original, generated by `art/` scripts or captured in game | Free under MIT; no paid/stock libraries |

Nothing in the rendering path needs a paid service, key or licence.

---

## 6. Performance techniques and likely bottlenecks

### 6.1 Techniques used

- **Layer-based visibility**: each pass sets camera layers (shadow, mirror,
  probe, main, FX, player car) so only relevant geometry is drawn per pass.
- **Amortised work**: shadow atlas split over two frames; cube probe one
  face per frame; road mirror scissored and refreshed on a cadence; far
  shore chart and cockpit sun map on budgets; texture halves on touch.
- **Bounded passes**: `Optics` uses 4 full/low-res post passes plus one
  air pass, all single triangles; no MSAA, no render-to-texture chains per
  object.
- **Spatial streaming**: road chunks every 80 m (built with `Batch` in
  `road.js`), terrain and foliage scattered in an inline Web Worker
  (`scatter-worker.js`), one packet in flight, soil contact field updated per
  chunk; chunks released outside `[c-rear, c+road]`.
- **Instancing and merging**: all trees/bushes/rocks/grass are instanced
  meshes (`vegetation.js`, `nature.js`); leaves, rain, skid trails, crash
  particles are single instanced draws with dynamic buffers and partial
  uploads; road/rail strips can be merged (`RoadBands`).
- **LOD and dissolve**: near/far tree LOD swap with complementary dither,
  branch-to-structure handoff, far proxy cards with measured extents,
  `vis`/draw-range for works and rails, rock taper/bury.
- **Shader cost scaling**: `airQuality`, `detail`, shadow atlas width, probe
  size, AO probes, shaft taps, shaft blur steps scale with adaptive resolution.
- **Resolution and upscale**: adaptive render scale, pixel caps, temporal
  reconstruct (`reconstruct.js`), upscale to stable output size.
- **CPU-side tricks**: matrices transformed once per frame; double-precision
  reprojection on CPU to avoid precision loss at the far end of 24 km; camera
  near/far tuned per view; eye-relative vertex projection for far coords;
  `fwidth`-based analytic AA on markings and ridges; explicit LODs in
  foliage, water and beads to avoid shimmer; shadow texel snapping;
  `compileAsync` warm-up in `warmup.js`.
- **Display-referred lighting** (no HDR float buffers, no PBR BRDF):
  cheaper than physical light transport and matches the art direction.

### 6.2 Likely bottlenecks (reasoned from the code, not measured)

1. **Foliage overdraw** (`vegetation.js` masked cards, near and far, plus
   shadow and reflection passes): alpha-tested quads with `discard`, two-sided,
   dense around the car; fill-rate bound on integrated GPUs and phones.
2. **Road and terrain fragment shaders** (`roadFrag`, `groundFrag`): many
   texture taps (`chip`, `weather`, `fields`, `schist`, `slate`, `bosco`,
   `mirrorMap` LOD), loops for 6 car lamps, rain rings; road covers a big
   share of the screen. `aerial()` and `localLight()` add ALU.
3. **Temporal post chain at full resolution** (`resolve`, `final`): several
   9-tap and edge-directed filters per output pixel, plus `localAir` and
   `scatter` low-res passes; on 4K / high DPR this is the fixed cost.
4. **Shadow atlas size** (up to 3840×2400) and the per-pixel shaft ray march
   (up to 22 shadow taps) are the main cost of the "sun in mist" look.
5. **Three scene passes per frame** when moving at speed: main + shadow
   refresh (every ~20 m) + mirror + probe slot. Each extra refresh is a
   full draw of visible vegetation/road chunks into another target.
6. **JS CPU**: world matrix updates, terrain/foliage scatter, soil field,
   `corridor()` chunk building on the main thread for the road strip; more
   visible on low-end laptops.
7. **Memory**: decoded textures ≈ 250–330 MB plus render targets; on 8 GB
   shared-memory laptops this limits High/Ultra. The preset system and
   handheld half-size textures are the mitigation.
8. **Precision / far plane**: 6600 m far plane at 24 km route coordinates
   is handled with careful matrices, but adding a much larger or differently
   scaled world could reintroduce depth/precision issues.

There is a `tools/budget.mjs` and `tools/profile.mjs` in the repo for
measuring; measurements were not run here.

---

## 7. What can be reused directly and what needs adaptation

### 7.1 Reuse directly (same code, same look, no change)

| Part | Files | Why it is reusable |
| --- | --- | --- |
| Post-processing and temporal resolve | `optics.js`, `air.js`, `reconstruct.js` | Self-contained, only needs the renderer targets and the shared uniforms |
| Sky, atmosphere, mountains, lake | `light.js` (`skyFunctions`, `makeSky`), `climate.js` | Pure shaders + two LUTs + ridge panorama; independent of the route except `rangeShift`/`seaGate` |
| Road / terrain / hard-surface / sign shaders | `surface.js` shaders, `soil-view.js`, `alpine.js`, `bosco.js`, `falesia.js` | Reusable shader code; they read existing texture sets and vertex attributes |
| Foliage system | `vegetation.js`, `leaves.js`, `sprigs.js`, `ivy.js`, `meadow.js`, `underplant.js`, `sottobosco.js` | Instanced shader code and atlases; works with any list of instance transforms |
| Rain and wetness | `weather.js`, `climate.js` | Uniform driven; needs only camera, damping and forest values |
| Car paint, glass, wheels, liveries | `motor.js`, `glazing.js`, `rolling.js`, `livery.js`, `patina.js` | The shader expects the `finish` vertex attribute (material id + occlusion) and `LITE` variant; see adaptation below |
| Water and waterfall | `basin.js` lake shader, `cascata.js`, `creek-shaders.js` | Standard geometry; needs the `.bin` kits |
| Cockpit and weather | `cockpit.js`, `cockpit-weather.js`, `cockpit-dials.js` | Fixed interior geometry from `cockpit.bin`, shader self-contained |
| FX | `contact-trails.js`, `crash-shaders.js`, `crash-fx.js`, `leaves.js` | Instanced buffers; no engine dependency |
| Quality system | `fidelity.js`, `driving-resolution.js`, `warmup.js` | Presets, adaptive controller and warm-up are generic |
| Procedural texture generators | `art/surfaces.py`, `botany.py`, `atmosphere.py`, `range.py`, `treeline.py`, `bosco.py`, `onda.py`, `canopy.py`, `slate.py`, and site atlases | All free (MIT); regenerate or ship the baked outputs |
| Tooling | `tools/glsl.mjs` (syntax check via glslangValidator), check scripts, `tools/portable.mjs` (single-file build) | Useful for CI and headless checks |

### 7.2 Needs adaptation

1. **Project structure**: STRADA is a full game, not a library. There is
   no exported `createRenderer()` API; `Renderer` in `renderer.js` couples to
   `route.js`, `road.js`, `nature.js`, sites, cars and the game loop. To use
   it in Project Overdrive, either keep STRADA as the base game and adapt
   its content, or extract the renderer/optics/light modules and write a new
   scene driver. The shaders themselves stay untouched.
2. **World geometry**: STRADA's terrain and road are generated from
   `route.js` (24 km Passo Sera) and streamed in 80 m chunks. Project
   Overdrive's own tracks (and the Unreal London map) do not exist in web
   form. Chat 10 (architecture) and Chat 6 (running copy) own those
   decisions. For a new track, the road/terrain shaders need the same vertex
   attributes: `uv` (road x/y), `tone` (colour/altitude/slope), `normal`,
   `paint` material masks, and the terrain `paint` weight channels.
3. **Vehicles**: `.car`/`cockpit.bin` are STRADA's own binary exports with
   no UVs, a `finish` attribute per vertex (material id) and named shell
   parts (`shell`, `cover`, wheels via `calipers.js`, `wishbone.js`). Chat 7
   owns vehicles/assets. New cars need that attribute layout (or a small
   exporter from Blender) to use `motor.js`; otherwise the paint/glass
   shaders must be re-bound to the new meshes.
4. **Vehicles for the rest of the game**: traffic uses `*-lite.car` and the
   `LITE` shader branch; rival/ghost uses the same `Motor`. Keep both paths.
5. **Cockpit**: the dashboard shader is tied to `art/Cockpits.blend` /
   `cockpit.bin` layout. A different car interior needs new geometry and
   layout constants (`cabins` in `glazing.js`, `cockpit-layout.mjs`).
6. **Unreal assets**: `UnrealProject/Content` (London map,
   `StradaTrack.umap`, UE materials) is not usable here. The web game must
   use its own web assets. The frozen Unreal project stays untouched.
7. **Road markings and signs**: `roadFrag` markings are procedural in the
   shader (edge at 3.937 m, centre cycle 9 m) and signs come from the
   `signage.js` canvas atlas; Project Overdrive's own marking/sign layouts
   need new constants or UV masks.
8. **Audio and the online relay**: `src/audio.js`, `engine.js`, `server/`
   are separate from graphics. The relay needs a Cloudflare account; the
   music needs a licence/attribution decision (5.4).
9. **Build/size**: `three` 0.180.0 is the only runtime dependency besides
   `qrcode-generator`. Vite 7 requires Node 22.22+. The portable build
   embeds everything in one HTML file (~all assets) - useful for demos but
   heavy for a store build; a web deploy would serve `dist/` (do not deploy
   now).
10. **Hardware target**: laptop GPU (e.g. the AMD Radeon Pro 5300M on
    Aryan's machine) and phones need Medium/Low/Auto presets; Ultra and
    X-High are desktop targets. Exact look equals Medium+ settings in the
    original; Low/Auto trade resolution and distance/density for speed.

### 7.3 Parity check: can the original look be kept exactly?

- **Yes, in the browser.** The look is defined by the GLSL in `src/` plus
  the generated textures in `public/surface`. Both are MIT and both are in
  the clone. No Unreal material, no engine feature (Nanite/Lumen/SSR) is
  needed: reflection is the mirror pass, bloom/shafts are the `optics` +
  `air` passes, sun shadow is one ortho atlas, sky is a LUT shader.
- **Keep these constants**: `air()` coefficients, `develop()` grade
  numbers (section 1.4), `LightRig` palette (section 3.1), road base colour
  and puddle thresholds (section 2.2), `fidelity.js` presets. They live in
  the files listed above, so parity can be checked line by line against
  `STRADA_SHADER_PORT.md`.
- **Risks to parity**: replacing the custom post chain with stock
  `UnrealBloomPass`/`EffectComposer`; switching to linear PBR materials;
  dropping the temporal resolve or the shadow-map shafts; reducing texture
  size or atlas detail; or changing the display-referred colour space.
  Any of these changes the look immediately.
- **Not verified here**: the game was not run in this investigation, so
  real frame rate and any GPU/driver-specific issue on the target laptop are
  untested. A quick browser run of the clone (`npm ci && npm run dev`) by
  the owning chat is the next confirmation step.

---

## 8. Open items / what is needed from Aryan

1. **Scope decision for the renderer**: keep STRADA as the base web game
   and port Project Overdrive content onto it, or build a new Project
   Overdrive shell around STRADA's renderer modules. This changes how much
   of `renderer.js`/sites/route is kept. (Architecture, Chat 10.)
2. **Content ownership**: which vehicles, tracks and signs Project Overdrive
   will use on the web. Chat 7 owns vehicles/assets; the `.car`/`cockpit`
   format and `finish` attribute matter for the car shaders.
3. **Music licence**: confirm the licence and credit of the two bundled
   `public/sound/*.mp3` tracks before shipping, or replace them.
4. **Target hardware**: which laptops/phones must hit 60 FPS, so the preset
   default (Auto/Medium/High) can be chosen.
5. **Test run**: permission to install dependencies and run the clone in a
   browser (the next chat or Aryan) to confirm WebGL 2 start-up, compile
   time and frame rate on the target machine.
