# Technical decisions register

This register records the engineering decisions behind Project Overdrive. Each
entry states the decision, the options that were compared, what is in the
public tree, when the decision appears in the public record, and links to the
evidence. Decision IDs match [README.md](README.md).

## How to read this register

- **[Verified conclusion]** The "Outcome in the public tree" lines were checked
  against the tracked files on branch `public` at commit `9218162` (2027-01-02)
  unless another public commit is named. They describe what the code does
  today, not what a design note hopes for.
- **[Desk research]** "Recorded" gives the date printed in the cited design or
  pipeline note. It is the date of the written record, not a claim that the
  decision was made on that day.
- **[Hypothesis]** Items that still need a test or a decision from the owner
  are in [Open decisions](#open-decisions) at the end. They are not settled
  decisions.
- Some decisions were first recorded in the private working tree. Where a
  note names a game commit that is not in this repository history, the hash is
  shown as "recorded in pipeline note" and is not a public commit.

## D-01 — Three.js 0.180 on WebGL 2 with custom shaders

- **[Verified conclusion] Decision.** Render the browser build with Three.js
  `0.180.0` on WebGL 2. World, road and car use custom GLSL `ShaderMaterial`
  shaders and a custom optics chain, not Three.js built-in lights or
  `MeshStandardMaterial`.
- **[Desk research] Context and options.** The browser build had to run from a
  static Vite site, keep the STRADA display-referred look, and stay in plain
  JavaScript. The compared options were raw WebGL 2 (full control, high
  maintenance), Three.js built-in PBR materials (free lighting helpers, changes
  the look and the Three.js r155 light-intensity change alters lighting), a
  native engine with web export (cannot reuse the STRADA shader code), and
  WebGPU (not evaluated, no test device). See
  [THREEJS_RENDERING.md](THREEJS_RENDERING.md), section 2.
- **[Verified conclusion] Outcome in the public tree.** `game/package.json`
  pins `three` `0.180.0` and `vite` `7.3.8`.
  [`game/src/renderer.js`](../../game/src/renderer.js) creates
  `THREE.WebGLRenderer` with custom render targets and layers.
  [`game/src/optics.js`](../../game/src/optics.js) runs the air, resolve,
  isolate, scatter and final grade passes. No Three.js light object is used in
  the driving path; `game/src/campaign/stage.js` is the only user of Three.js
  lights for campaign scenes.
- **[Desk research] Recorded.** 2026-12-21 in
  [STRADA_WEB_RENDERING.md](../pipeline/STRADA_WEB_RENDERING.md) and
  [STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md).
  Public code entered at commit `da8aaa4`.
- **Links:** [`game/package.json`](../../game/package.json),
  [`game/src/renderer.js`](../../game/src/renderer.js),
  [`game/src/optics.js`](../../game/src/optics.js),
  [THREEJS_RENDERING.md](THREEJS_RENDERING.md).

## D-02 — Keep the STRADA shader, look and Passo Sera parity

- **[Verified conclusion] Decision.** Keep the STRADA shaders, display-referred
  grade, post-processing order, wet-road mirror, puddle formula, car rig, light
  palettes, 80 m chunks and quality presets. Passo Sera stays the default map.
  London work sits behind the `CITY` flag. "Lower a preset, never the STRADA
  shader."
- **[Desk research] Context and options.** The alternatives were a new London
  shader path (cleaner for city shading, risks the measured Passo Sera
  baseline and doubles shader maintenance), or simplifying the STRADA shader
  for speed (rejected because it is a look break that needs the owner's
  approval). The project chose to extend the shared path with a map switch and
  bounded London additions.
- **[Verified conclusion] Outcome in the public tree.**
  [`game/src/maps/index.js`](../../game/src/maps/index.js) exports `MAP_ID` and
  `CITY`; `?map=london` selects London and Passo Sera is the default.
  [`game/src/route.js`](../../game/src/route.js) keeps the Passo Sera tables
  and rebinds the exported route queries to
  [`game/src/maps/london.js`](../../game/src/maps/london.js) when `CITY` is
  true. [`game/src/light.js`](../../game/src/light.js) and
  [`game/src/optics.js`](../../game/src/optics.js) add London branches under
  the `LONDON_NIGHT` shader define; the base grade
  `c=(c-.345)*1.087+.351` is shared.
  [`game/tests/london-default.test.js`](../../game/tests/london-default.test.js)
  guards the default Passo Sera profile. The recorded 5-scene Passo Sera parity
  capture (mean diff 0, max diff 0, 0 errors) supports the rule; it was run on
  the working tree, not on this public snapshot (E-17 in
  [EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md)).
- **[Desk research] Recorded.** 2026-12-21 in
  [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), sections 1 and
  9, and [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
  section 4; the default-map rule is also in
  [GAMEPLAY_AUDIT.md](../pipeline/audit/GAMEPLAY_AUDIT.md).
- **Links:** [`game/src/maps/index.js`](../../game/src/maps/index.js),
  [`game/src/route.js`](../../game/src/route.js),
  [`game/src/light.js`](../../game/src/light.js),
  [`game/src/optics.js`](../../game/src/optics.js),
  [`game/src/renderer.js`](../../game/src/renderer.js),
  [`game/tests/london-default.test.js`](../../game/tests/london-default.test.js),
  [STRADA_INTEGRATION.md](STRADA_INTEGRATION.md).

## D-03 — The game is not open world; each race needs its own route

- **[Verified conclusion] Decision.** Project Overdrive is not an open-world
  game. Each race or mission is a route on an arc-length road axis. There is no
  open city grid, no free-roam city and no drivable junction network in the
  racing path.
- **[Desk research] Context and options.** The design document lists "An open
  world with free roaming between missions" as out of scope and says maps are
  condensed, not 1:1 ([GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md),
  sections 5 and 7.3). The migration plan records "Each is a linear route. No
  open city grid"
  ([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
  sections 4.1 and 4.2). A road graph or procedural street network was
  compared for future city filler and rejected for racing geometry
  ([ROAD_GENERATION.md](ROAD_GENERATION.md), sections 2 and 5).
- **[Verified conclusion] Outcome in the public tree.** The London map is one
  closed 3,300 m loop in
  [`game/src/maps/london.js`](../../game/src/maps/london.js). The road is a
  ribbon mesh built by [`game/src/road.js`](../../game/src/road.js). Kerb drops
  are ground-profile cuts, not side roads. The browser map switch has two map
  packs only (`index.js` and `london.js` in `game/src/maps/`); Passo Sera uses
  the route tables in `game/src/route.js`.
- **[Desk research] Recorded.** The design documents predate the browser build
  (written for Roblox and later Unreal); the rule is repeated in the
  migration plan dated 2026-12-21.
- **Links:** [GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md),
  [STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
  [`game/src/maps/london.js`](../../game/src/maps/london.js),
  [`game/src/route.js`](../../game/src/route.js),
  [`game/src/road.js`](../../game/src/road.js),
  [ROAD_GENERATION.md](ROAD_GENERATION.md).

## D-04 — London is a condensed, fictional 3,300 m loop

- **[Verified conclusion] Decision.** Build London as a condensed, fictional,
  closed 3,300 m loop with authored waypoints, six sectors and story places
  along the route. Use real landmark identities where a cleared asset exists.
  Do not present the loop as a survey-accurate reconstruction of real London.
- **[Desk research] Context and options.** Options were real 1:1 road and
  footprint data (large area, junctions, data pipeline, ODbL duties), a generic
  "London-style" district without landmarks (weak sense of place), and a
  condensed authored loop (chosen). See
  [LONDON_GEOGRAPHY.md](LONDON_GEOGRAPHY.md), section 2.
- **[Verified conclusion] Outcome in the public tree.**
  [`game/src/maps/london.js`](../../game/src/maps/london.js) defines
  `LENGTH = 3300`, `STAGE = 550`, `CHUNK = 80`, 6 sectors and 42 chunks. The
  loop survey on public head `9218162` (2027-01-02) returned length 3,300 m,
  closure 0 m / 0 rad, minimum radius 28.596 m at d = 3,293 m, maximum grade
  2.04%, 6 sectors, stage 550 (E-01). Two landmark LOD chains (Elizabeth Tower
  at d = 1,140 m and Tower Bridge at d = 1,594 m) are in
  [`game/public/london/v006/`](../../game/public/london/v006/README.md). No
  scripted hero lap time is recorded in the public tree.
- **[Desk research] Recorded.** 2026-12-21 in
  [OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section 2.
- **Links:** [LONDON_GEOGRAPHY.md](LONDON_GEOGRAPHY.md),
  [`game/src/maps/london.js`](../../game/src/maps/london.js),
  [`game/tests/london-map.test.js`](../../game/tests/london-map.test.js),
  [OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md).

## D-05 — Authored London kits; no open geodata in the playable route; no paid scans

- **[Verified conclusion] Decision.** Build the playable London street from
  authored Blender kits with project ownership, merged per chunk into the four
  existing material families. Do not import OSM, Overture, OS or Microsoft
  geodata into the playable route. Do not buy or ship paid scans. The free
  AccuCities TQ3280 sample is used only as converted mid-range and background
  blocks (120-180 m outside the road loop) under CC BY-SA 4.0; the raw
  AccuCities source files are not published.
- **[Desk research] Context and options.** Options were real open geodata
  (OSM ODbL, Overture transportation ODbL, OS OpenData OGL v3.0, Microsoft
  footprints CDLA-Permissive-2.0), procedural city generation, hand-built
  modular kits, and paid scanned city assets. Open data was rejected for the
  slice because of scale, junction/route mismatch, geometry budget and licence
  duties; paid assets fail the £0 asset rule ([CITY_RECONSTRUCTION.md](CITY_RECONSTRUCTION.md),
  section 2; [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
  section 10).
- **[Verified conclusion] Outcome in the public tree.** Runtime kits in
  `game/public/london/`: v001 slice pack, v004 street props, v005 shop glow,
  v006 landmark LOD chains (CC0), v007 buildings, v008 facade pages, v009
  street-level detail, v009b shop interior rooms and v011 street life. v009
  geometry is read by the v007 runtime
  ([`game/src/london-buildings.js`](../../game/src/london-buildings.js)); v009b
  rooms load through
  [`game/src/london-interiors.js`](../../game/src/london-interiors.js); v011
  loads through
  [`game/src/london-streetlife.js`](../../game/src/london-streetlife.js);
  procedural street architecture is in
  [`game/src/london-architecture.js`](../../game/src/london-architecture.js).
  Two AccuCities GLBs (mid 32,181 triangles, far 7,151 triangles) live in
  `game/public/london/accucities/` and load through
  [`game/src/london-accucities.js`](../../game/src/london-accucities.js).
- **[Desk research] Recorded.** Kit design notes dated 2026-12-21 and
  2026-12-22
  ([OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
  [OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md));
  AccuCities blocks added in public commit `c776e3e` (2027-01-01).
- **Links:** [CITY_RECONSTRUCTION.md](CITY_RECONSTRUCTION.md),
  [ASSET_LICENSING.md](ASSET_LICENSING.md),
  [`game/src/london-accucities.js`](../../game/src/london-accucities.js),
  [`game/public/london/accucities/README.txt`](../../game/public/london/accucities/README.txt),
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md).

## D-06 — Chunk/LOD/pass rules and pixel-only adaptive resolution

- **[Verified conclusion] Decision.** Use fixed 80 m route chunks, three LOD
  bands (LOD0 under 120 m, LOD1 120-350 m, LOD2 350-900 m, skyline above
  900 m) with hysteresis at 113.5 m and 340 m, per-pass visibility rules and
  preset route windows. Adaptive resolution changes pixel density only; it
  must not change world-space budgets.
- **[Desk research] Context and options.** Options were a route-window chunk
  system with per-pass LOD (chosen), an open-world world partition (rejected:
  free roaming is out of scope), loading all chunks (rejected: memory and draw
  cost), and occlusion culling (not implemented). See
  [OPEN_WORLD_STREAMING.md](OPEN_WORLD_STREAMING.md), section 2.
- **[Verified conclusion] Outcome in the public tree.**
  [`game/src/city.js`](../../game/src/city.js) builds all 42 chunks at load in
  `CityWorld` and switches visibility per pass in `visible()`: main pass LOD0 /
  LOD1 / LOD2 with the skyline, mirror pass LOD1 only within 267 m, cube probe
  LOD2 within 640 m ahead / 280 m back, shadow pass LOD0 masonry and trim only.
  Props use LOD0 near and LOD1 up to 150 m in the main pass only; v011 street
  life uses LOD0 near and LOD1 up to 180 m in the main pass only; v009b rooms
  use LOD0 up to 18 m, LOD1 up to 45 m and are dropped past 45 m. District
  night lighting draws in the main pass at LOD0 and LOD1 only.
  [`game/src/fidelity.js`](../../game/src/fidelity.js) sets the preset windows
  (High: ahead 1,088 m, back 549 m) and scales pixel density only.
- **[Desk research] Recorded.** 2026-12-21 in
  [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
  section 1.
- **Links:** [OPEN_WORLD_STREAMING.md](OPEN_WORLD_STREAMING.md),
  [`game/src/city.js`](../../game/src/city.js),
  [`game/src/fidelity.js`](../../game/src/fidelity.js),
  [`game/src/london-interiors.js`](../../game/src/london-interiors.js),
  [`game/src/london-streetlife.js`](../../game/src/london-streetlife.js).

## D-07 — Bounded analytic lighting and the London light styles

- **[Verified conclusion] Decision.** Keep the STRADA display-referred
  lighting path and bound the light cost: 8 local lamp pools, 4 shadow-casting
  pools in a 2 x 2 atlas, one sun shadow box of 110 x 66 x 238 m, one player
  car-lamp pair plus 6 nearby car-lamp slots, and a planar road mirror. London
  adds Day (default), Dusk and Night styles over the same shader instead of
  per-lamp Three.js lights or a deferred renderer.
- **[Desk research] Context and options.** The alternatives were one dynamic
  Three.js light per lamp (too many draws and shadow maps), baked lightmaps
  (static only, no baking pipeline), screen-space or ray-traced reflections
  (costly; a planar mirror already exists), and photometric standards (used as
  a plausibility reference only). See
  [LIGHTING_RESEARCH.md](LIGHTING_RESEARCH.md), section 2.
- **[Verified conclusion] Outcome in the public tree.**
  [`game/src/london-surface.js`](../../game/src/london-surface.js) loops over 8
  lamp pools (`for(int i=0;i<8;i++)`) and samples a lamp shadow slot per pool.
  [`game/src/renderer.js`](../../game/src/renderer.js) sets the sun shadow
  camera to `OrthographicCamera(-55, 55, 33, -33, 1, 238)`.
  [`game/src/light.js`](../../game/src/light.js) defines `londonDay`,
  `londonDusk` and `london` (night) styles;
  [`game/src/optics.js`](../../game/src/optics.js) applies a London grade and
  bloom multiplier per style. [`game/src/main.js`](../../game/src/main.js)
  selects Day, Dusk or Night from the `londonTime` preference (default Day);
  Day and Dusk use light weather (`weather = 1`, "After rain"), Night uses
  rain (`weather = 2`). [`game/src/london-districts.js`](../../game/src/london-districts.js)
  sets district lamp spacing and warm/cool colours with the same 8 pools.
- **[Desk research] Recorded.** 2026-12-21 in
  [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
  section 3, and [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
  section 6. Day/Dusk/Night presets entered the public tree in commits
  `47bad80` and `5053c45` (2027-01-01); district lamp balance in `9c87b81`.
- **Links:** [LIGHTING_RESEARCH.md](LIGHTING_RESEARCH.md),
  [`game/src/light.js`](../../game/src/light.js),
  [`game/src/optics.js`](../../game/src/optics.js),
  [`game/src/london-surface.js`](../../game/src/london-surface.js),
  [`game/src/london-districts.js`](../../game/src/london-districts.js),
  [`game/src/renderer.js`](../../game/src/renderer.js).

## D-08 — Display-referred materials, 2,048 px atlases, four building families

- **[Verified conclusion] Decision.** Keep the display-referred custom
  material path for world and car. Consume authored PBR-style maps as inputs
  (sRGB albedo, linear normal and roughness), pack textures into shared pages
  of 2,048 px or smaller, and merge buildings into four material families per
  chunk (`masonry`, `trim`, `glass`, `glow`). Do not introduce a full GGX
  BRDF, image-based lighting or one material per building.
- **[Desk research] Context and options.** Full metallic-roughness PBR with
  image-based lighting was compared and rejected for the world and car: it
  changes the STRADA look and needs a new light pipeline and revalidation.
  The chosen hybrid samples authored maps in the custom shader. See
  [PBR_MATERIALS.md](PBR_MATERIALS.md), section 2.
- **[Verified conclusion] Outcome in the public tree.** The v008 set packs 18
  source tiles at 1,024 px into three runtime pages at 2048 x 1024 (albedo,
  normal, roughness;
  [`game/public/london/v008/README.md`](../../game/public/london/v008/README.md)).
  [`game/src/london-buildings.js`](../../game/src/london-buildings.js) loads
  albedo as sRGB and normal / roughness as `NoColorSpace`.
  [`game/src/london-surface.js`](../../game/src/london-surface.js) samples the
  pages with `textureGrad` and turns roughness into gloss for attenuation and
  texture LOD; it is not a physical BRDF. v009 detail geometry merges into the
  same four families; v009b rooms merge into the same four family draws and
  switch index lists for room states. The LDN1 slice pack stores tone and
  atlas cell attributes in [`game/src/london-pack.js`](../../game/src/london-pack.js).
- **[Desk research] Recorded.** 2026-12-21 and 2026-12-22 in
  [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
  sections 1.4-1.5, [OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
  section 1, and [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
  section 10.
- **Links:** [PBR_MATERIALS.md](PBR_MATERIALS.md),
  [`game/src/london-buildings.js`](../../game/src/london-buildings.js),
  [`game/src/london-surface.js`](../../game/src/london-surface.js),
  [`game/src/london-pack.js`](../../game/src/london-pack.js),
  [`game/public/london/v008/README.md`](../../game/public/london/v008/README.md).

## D-09 — Licence gate

- **[Verified conclusion] Decision.** Publish a file only when its licence
  allows redistribution and its credit line and licence notice stay with it.
  When in doubt, leave it out and record why in
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md). Allow MIT,
  Apache-2.0, CC0, CC BY 4.0 and SIL OFL only; reject CC BY-NC, CC BY-ND, paid
  stores and AI-generated images in shipped assets; record a licence row before
  an asset enters the game.
- **[Desk research] Context and options.** Options were to publish only
  licence-cleared files with notices (chosen), publish everything with a
  blanket licence (rejected: Mixamo terms, brand marks, raw AccuCities source
  and build tools do not clear redistribution), or buy paid assets (rejected:
  no paid asset in the project). See [ASSET_LICENSING.md](ASSET_LICENSING.md).
- **[Verified conclusion] Outcome in the public tree.** Root
  [LICENCE](../../LICENCE) (MIT) covers Project Overdrive work;
  [game/LICENSE](../../game/LICENSE) covers STRADA-derived files only (MIT,
  © 2026 Leonxlnx and Strada contributors). Third-party records are in
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
  [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
  [game/CREDITS.md](../../game/CREDITS.md) and
  [game/public/THIRD_PARTY_NOTICES.md](../../game/public/THIRD_PARTY_NOTICES.md);
  the credits screen shows the same notices. The Mixamo-sourced character rig
  and animation files, raw AccuCities Unreal source, STRADA brand marks,
  `game/art/` and `game/tools/` are excluded. The converted AccuCities
  district GLBs are public under CC BY-SA 4.0.
- **[Desk research] Recorded.** 2026-12-21 in
  [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), section 10, and
  [OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
  section 1; public licence record dated 2026-12-22 and updated 2027-01-01.
- **Links:** [ASSET_LICENSING.md](ASSET_LICENSING.md),
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
  [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
  [game/README.md](../../game/README.md).

## D-10 — Public snapshot boundary

- **[Verified conclusion] Decision.** Keep the public tree a strict subset of
  the working game repository. Publish what is licence-cleared and needed to
  run, build and test the browser game. Keep out private paths, secrets,
  character model files, the frozen Unreal project, raw third-party source
  files and internal build tools.
- **[Desk research] Context and options.** A full working-tree export was
  rejected: `game/tools/` has internal scripts (one with a local-only path),
  `game/art/` is marked **to check**, character files are excluded by the
  Mixamo terms, and the Unreal project is not licence-cleared. A separate
  clean export with notices (chosen) keeps the public game runnable.
- **[Verified conclusion] Outcome in the public tree.** Public commits
  `da8aaa4` (2026-12-21, initial public tree) and `6e2899e` (2026-12-22, tag
  `v0.2.0`, London kits v004 to v009b and the London modules) imported the
  game snapshot. `README.md` records the snapshot as commit `2c777b8` of the
  game repository; that object is not in this repository's history. Public
  tests run from a clean clone: 85 test files, 550 tests, all pass (E-19).
  `game/tools/` holds internal build helpers that the public code does not
  use. `game/README.md` states the `game/` licence boundary.
- **[Desk research] Recorded.** 2026-12-22, updated 2027-01-01 in
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), sections 3 and 5.
- **Links:** [README.md](../../README.md),
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
  [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
  [ARCHITECTURE.md](../../ARCHITECTURE.md),
  [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

## D-11 — Performance gate: no number, no pass

- **[Verified conclusion] Decision.** A milestone passes only with a saved
  probe run that meets every number in its gate column. No number, no pass.
  Ultra is not a gate preset. If a milestone fails, lower a preset or scenery
  draw density; never lower the STRADA shader.
- **[Desk research] Context and options.** The gate thresholds are in
  [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
  section 4 (for example London slice: median <= 16.7 ms, p95 <= 20.0 ms,
  p99 <= 25.0 ms, average FPS >= 58.0, <= 1% of frames over 33 ms, 0 stalls
  over 150 ms, <= 250 / 350 draw calls median / max, <= 1.5M / 2.0M triangles
  median / max, <= 520 MB textures, <= 350 MB heap). The measured baseline is
  Passo Sera baseline v2 (E-04).
- **[Verified conclusion] Outcome in the public tree.** No saved probe run or
  FPS number exists for the public snapshot. All frame-rate numbers in
  [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md) are recorded runs from
  pipeline notes on other game commits or working trees. The public snapshot
  has no probe tool and no saved probe JSON. The 2027-01-02 full test run
  (E-19) is a test result, not a frame-time measurement.
- **[Desk research] Recorded.** 2026-12-21 in
  [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
  section 4, and [OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md).
- **Links:** [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md),
  [EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md),
  [`game/src/fidelity.js`](../../game/src/fidelity.js),
  [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md).

## D-12 — Public engineering research hub

- **[Verified conclusion] Decision.** Keep an engineering research hub in
  `docs/research/` that explains, compares and decides; labels every claim;
  links public evidence; never presents planned work as done; and reports thin
  or unverified areas. It needs independent checking and is not comprehensive.
- **[Desk research] Context.** The 47 pipeline notes in `docs/pipeline/` are
  the working production record. The hub summarises and links them rather
  than copying them, and states where a note records a run that cannot be
  reproduced from the public tree alone.
- **[Verified conclusion] Outcome in the public tree.** 13 Markdown files:
  this register, the [hub index](README.md), ten topic files and the
  [experiment tracker](EXPERIMENTS_AND_RESULTS.md). Claim labels are `[Desk
  research]`, `[Hypothesis]`, `[Planned experiment]`, `[Completed experiment]`
  and `[Verified conclusion]`. Source IDs are `S01` to `S102` in
  [README.md](README.md). The relative-link check
  (`node scripts/check-relative-links.mjs`) covers every tracked Markdown
  file, including this hub.
- **[Desk research] Recorded.** 2027-01-02 (this hub).
- **Links:** [README.md](README.md),
  [EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md),
  [`scripts/check-relative-links.mjs`](../../scripts/check-relative-links.mjs).

## Open decisions

These items are unresolved in the public record at `9218162`. They need the
owner or a test. They are not settled decisions.

| ID | Item | What the public record shows | What is needed |
| --- | --- | --- | --- |
| O-01 | Elias character licence record | [game/CREDITS.md](../../game/CREDITS.md) says the Elias test model is built with MPFB2 and CC0 MakeHuman assets; [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) says the Mixamo-sourced rig and animations (`elias.glb`, `elias_animations.glb`) are excluded under Mixamo terms. Both can be true (base mesh vs rig), but the record does not say so in one place. | Owner to reconcile the two records and state which files derive from Mixamo. The hub treats the character files as excluded from the public tree. |
| O-02 | Left-hand UK traffic | [OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section 0 item 5, records left-hand traffic as a design decision. A search of `game/src/traffic.js` on 2027-01-02 found no London lane-side switch (the file sets `targetLane` from a lane offset and direction, with no `CITY` branch). | Implement and test a London lane-side rule, or state that traffic keeps the base side. Do not report UK lane behaviour as working. |
| O-03 | Stale public descriptions | `ARCHITECTURE.md` ("How a map is chosen" step 3) still lists the London loader as v006, v001, v005, v004, v007 and says the light style becomes rainy dusk; `game/public/london/v009/README.md` says the game code does not load v009 yet. The code at `9218162` loads v006, v001, v005, v004, v007 (with v008, v009 and AccuCities), v009b and v011, and defaults to Day. | A docs pass to update those lines. The hub uses the code facts. |
| O-04 | Licence record wording for `docs/research/` | [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3, lists `docs/research/` under docs-repo internal records marked not published. This public hub now lives in `docs/research/`. | Owner to clarify that the row refers to the private docs repository and that this hub is public MIT work. |
| O-05 | Public-snapshot performance and mobile floor | No saved probe run exists for the public snapshot; all recorded runs are from pipeline notes on other commits or working trees. No phone or second-GPU measurement exists. | Run P-01, P-02, P-04 and P-07 in [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md), section 6, on a complete tree and save the raw JSON. |
| O-06 | Hero-car London lap time | The track design target is 1:15-1:25; no lap time is recorded in the public tree. | Run P-03 and record the result, whatever it is. |
| O-07 | Root `LICENCE` vs `game/LICENSE` boundary | [game/README.md](../../game/README.md) and [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md) now state the boundary (root MIT for Overdrive work; `game/LICENSE` for STRADA-derived files only). The 2027-01-01 open-source audit listed ownership clarity as a finding. | Owner to confirm the wording and close the audit item. |

## Sources

Local sources: [README.md](../../README.md),
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
[ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
[ARCHITECTURE.md](../../ARCHITECTURE.md),
[docs/CURRENT_BUILD.md](../CURRENT_BUILD.md),
[GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md),
[OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
[OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
[OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md),
[OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
[STRADA_WEB_RENDERING.md](../pipeline/STRADA_WEB_RENDERING.md),
[STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md).
External sources are listed in [README.md](README.md), section "Source
reference register".
