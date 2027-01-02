# STRADA integration research

Question: how does Project Overdrive sit on the STRADA engine, what does it
share with Passo Sera, and what is London-only?

## 1. Problem

**[Desk research]** Project Overdrive is built on the open-source **STRADA**
racing game by Leonxlnx and Strada contributors (MIT, commit `49c6e86`)
[S69][S70][S71]. The base game has one 24 km mountain route, Passo Sera, with
three cars, a wet-road shader, an optics chain and 80 m chunk streaming. The
new game needed a second map (London) with different city geometry, lighting
and assets, while keeping the Passo Sera baseline and the STRADA look intact
([OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md);
[OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), sections 1 and
9).

The integration questions are:

1. how to add London without forking the renderer or the look;
2. how the selected map rebinds the route API and shared systems;
3. what is loaded on London and what stays Passo Sera-only;
4. how Passo Sera parity is guarded and what is still unverified.

## 2. Options compared

| Option | Method | Strengths | Limits | Licence / terms | Outcome |
| --- | --- | --- | --- | --- | --- |
| Extend STRADA in place with a map pack and `CITY` switch | Keep the STRADA renderer, shaders, optics, physics, audio and 80 m chunk system; add `game/src/maps/london.js` and London-only modules gated by `CITY` | Smallest diff from the measured baseline; one shader path; Passo Sera stays default | Every shared file needs a map branch; London code must not leak into Passo Sera; review needed for shared modules | STRADA MIT [S71]; Overdrive changes MIT | Chosen |
| Rewrite the engine for Project Overdrive | New renderer and physics | Free to design for cities | Loses the measured look and baseline; large cost and risk; no evidence a rewrite is needed | Project own work | Rejected |
| Plugin or overlay on top of an unmodified STRADA clone | Load Overdrive as a layer without edits | Clean upstream diff | The base has no map-pack API, no `CITY` flag and no city ground mode; still needs core edits | MIT | Rejected as a fiction; the public tree has no upstream clone |
| Stay on Unreal Engine 4.27.2 | Continue the frozen Unreal project | Existing Unreal content | Frozen; not in the public tree; browser build chosen for zero-install play and faster look work | Mixed; not licence-cleared | Rejected; frozen |

Sources for the table: STRADA repository and licence [S69][S70][S71],
[STRADA_WEB_ARCHITECTURE.md](../pipeline/STRADA_WEB_ARCHITECTURE.md),
[STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
[OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md).

## 3. What the base STRADA layer provides

**[Desk research]** From [ARCHITECTURE.md](../../ARCHITECTURE.md),
[STRADA_WEB_ARCHITECTURE.md](../pipeline/STRADA_WEB_ARCHITECTURE.md) and
[STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md):

- **Passo Sera route:** 24,000 m, `STAGE = 4000`, `CHUNK = 80`, 300 chunks,
  6 sectors, 10 tunnels, 11 bridges, 10 towns, 2 creeks, 17 forests and 33
  lateral cuts. No junctions or side roads.
- **Cars:** three Verona cars (Corsa 6S, Falco R, Strale 82), custom `.car`
  meshes and surface maps in `game/public/models/` and `game/public/surface/`.
- **Driving:** own fixed-step physics (`game/src/drive.js`, step 1/120 s) with
  chassis, tyres, suspension, gearbox and contact.
- **Audio:** Web Audio synthesis for engine, tyres, wind, rain and traffic;
  two music files (replaced by Kevin MacLeod tracks under CC BY 4.0).
- **World:** 80 m chunks, ribbon road, scatter and bridges, custom WebGL 2
  renderer with display-referred shaders, planar road mirror, sun shadow and
  optics chain (`game/src/optics.js`).
- **Quality:** six presets in `game/src/fidelity.js` (Auto, Low, Medium, High,
  X-High, Ultra); High is the gate preset; adaptive resolution changes pixel
  density only.

## 4. The integration contract

**[Verified conclusion]** The public tree at `9218162` implements these
boundaries:

### 4.1 Map selection

- [`game/src/maps/index.js`](../../game/src/maps/index.js) exports `MAP_ID` and
  `CITY`. `MAP_ID` is `'london'` when `globalThis.__stradaMap` (tests) or the
  `map` query parameter is `'london'`; otherwise it is `'passo'`. `CITY` is
  true only on London. Passo Sera is the default.
- [`game/src/route.js`](../../game/src/route.js) keeps the Passo Sera tables
  (`LENGTH = 24000`, `STAGE = 4000`, sections, tunnels, bridges, towns, creeks,
  forests) and rebinds the exported route queries to
  [`game/src/maps/london.js`](../../game/src/maps/london.js) when `CITY` is
  true. The London pack exports the same route API (`LENGTH`, `STAGE`, `CHUNK`,
  `chunks`, `sections`, `heading`, `grade`, `altitude`, `curve`, `bank`,
  `roadPoint`, `chunkIndex`, `chunkStart`, `chunkEnd`, `chunkDelta`) plus city
  data (`districts`, `gaps`, `riverPatches`, `landmarks`, `skyline`, `lamps`,
  `survey`).
- [`game/src/maps/london.js`](../../game/src/maps/london.js) is the only map
  module in `game/src/maps/` besides `index.js`.
- [`game/tests/london-default.test.js`](../../game/tests/london-default.test.js)
  guards the default Passo Sera profile. The main menu switches maps by
  adding or removing `map=london` in the address.

### 4.2 London-gated loading

**[Verified conclusion]** When `CITY` is true,
[`game/src/main.js`](../../game/src/main.js) `prepare()` loads London kits in
this order. Each call is wrapped in `try`/`catch`; a failure logs a warning and
keeps the fallback:

| Step | Loader | Assets | Fallback on failure |
| --- | --- | --- | --- |
| 1 | `loadLondonLandmarks('london/v006/')` | Elizabeth Tower and Tower Bridge LOD0-LOD2 chains, 6 `.bin` meshes, 7 atlases | placeholder landmarks |
| 2 | `loadLondonPack('london/v001/')` | LDN1 slice pack: Half Light bar front, terraces, street furniture, road paint, Parliament frontage, skyline | grey-box city |
| 3 | `loadLondonShops('london/v005/')` | 13 shop glow pieces, 26 GLBs, 3 atlases | plain facades |
| 4 | `loadLondonProps('london/v004/')` | 12 street prop variants, 24 GLBs, LOD0/LOD1 | street left bare |
| 5 | `loadLondonBuildings('london/v007/')` | v007 building kit (11 variants, 22 GLBs, LOD0/LOD1); inside the same loader: v008 facade pages (3 pages at 2048 x 1024), v009 street-level detail (14 variants, 28 GLBs), AccuCities background/mid blocks (2 GLBs) | grey-box buildings; v008 failure falls back to v001 atlas; v009 failure leaves bare ground floors; AccuCities failure logs a warning |
| 6 | `loadLondonInteriors('london/v009b_interiors/')` | 7 shallow shop rooms, 14 GLBs, LOD0/LOD1; 152 planned rooms, 144 live after gap filtering | flat shop fronts |
| 7 | `loadLondonStreetlife('london/v011/')` | K6-style phone booths, pillar boxes, cafe sets, planters, bollards, bus stops; one merged vertex-colour LOD0/LOD1 mesh per built street chunk | pavements left sparse |

Sources for step facts:
[`game/src/main.js`](../../game/src/main.js),
[`game/src/london-buildings.js`](../../game/src/london-buildings.js),
[ARCHITECTURE.md](../../ARCHITECTURE.md), "The London stage" and "London asset
packs",
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 10. v009b rooms are loaded, but the v007 runtime only uses them when
both v009 and the rooms are loaded; the chunk builder merges room geometry,
clips the v007 front wall and restores the v009 overlay past the 45 m cull.

### 4.3 Shared rendering contract

- **[Verified conclusion]** `game/src/renderer.js`, `game/src/optics.js`,
  `game/src/light.js`, `game/src/city.js`, `game/src/road.js` and
  `game/src/fidelity.js` are shared. They read `CITY` for map-specific
  branches: the London sky (`makeSky(u, CITY)`), optics (`new Optics(..., CITY)`
  with the `LONDON_NIGHT` define), chunk addressing (wrap at 3,300 m), and
  city world construction.
- **[Verified conclusion]** The London light styles (`londonDay`,
  `londonDusk`, `london` for night) live in `game/src/light.js` and are chosen
  by the `Time of day` setting in `game/src/main.js` (default Day). Day and
  Dusk use light weather (`weather = 1`, "After rain"); Night uses rain
  (`weather = 2`). `game/src/optics.js` applies a London grade branch and a
  per-style bloom multiplier. See [LIGHTING_RESEARCH.md](LIGHTING_RESEARCH.md).
- **[Verified conclusion]** London-only modules are imported by `main.js`,
  `city.js` or `london-buildings.js` and are not used on Passo Sera:
  `london-pack.js`, `london-shops.js`, `london-props.js`, `london-buildings.js`,
  `london-architecture.js`, `london-interiors.js`, `london-streetlife.js`,
  `london-districts.js`, `london-accucities.js`, `london-landmarks.js`,
  `london-river.js`, `london-signals.js`, `london-audio.js`,
  `london-surface.js`, `maps/london.js`. Their comments state that Passo Sera
  never loads them.
- **[Verified conclusion]** London geometry uses the four LDN1 material
  families (`masonry`, `trim`, `glass`, `glow`) shared with the existing hard
  surface shader; v004 props, v011 street life and district lighting add one
  merged extra draw per chunk LOD (v004/v011) or night draw (district lights),
  with no new material per asset. The display-referred optics grade
  `c=(c-.345)*1.087+.351` is the base line; London then applies its own
  display-referred grade branch.
- **[Desk research]** Design rules: keep the STRADA shaders, wet-road mirror,
  puddle formula, car rig, light palettes, 80 m chunks and quality presets;
  "Lower a preset, never the STRADA shader"
  ([OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), sections 1 and
  9; [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
  section 4).

## 5. Concordance: shared and London-only code

| Area | Shared files | London-only files | Guard / test |
| --- | --- | --- | --- |
| Map switch and route | `maps/index.js`, `route.js` | `maps/london.js` | `tests/london-default.test.js`, `tests/london-map.test.js` |
| Renderer, optics, light | `renderer.js`, `optics.js`, `light.js`, `surface.js` | `london-surface.js`, `london-districts.js` | `tests/london-details.test.js`, `tests/london-nightlife.test.js` |
| City and LOD | `city.js`, `road.js` | `london-buildings.js`, `london-architecture.js`, `london-interiors.js`, `london-streetlife.js`, `london-props.js`, `london-shops.js`, `london-pack.js`, `london-accucities.js` | `tests/london-buildings.test.js`, `tests/london-interiors.test.js`, `tests/london-interiors-runtime.test.js`, `tests/london-streetlife.test.js` |
| Landmarks and river | `renderer.js` layer masks | `london-landmarks.js`, `london-river.js` | `tests/london-landmarks.test.js`, `tests/london-river.test.js` |
| Loading sequence | `main.js` `CITY` block | `london-accucities.js`, `london-interiors.js` | `tests/london-loading.test.js` |
| Quality and gate | `fidelity.js` | — | `tests/fidelity.test.js` |
| Menu and settings | `menu.js`, `settings.js`, `main.js` | — | `tests/overdrive-menu.test.js` |

**[Verified conclusion]** The public test suite runs 85 files and 550 tests from
a clean clone with nothing skipped (E-19, 2027-01-02; see
[PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md)). `game/tools/` holds
internal build helpers that the public code does not use.

## 6. Passo Sera parity

**[Completed experiment, recorded in project docs]** The look audit recorded a
fresh 5-scene Passo Sera parity capture (main menu, daylight race, wet night,
cockpit, garage): mean diff 0, max diff 0, `>8` = 0%, `>24` = 0%, 0 warnings,
0 errors. It was recorded at Step 2 (game commit marker `c2d3a07`) and
repeated at later steps
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 8.4
and following; E-17 in [EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md)).
This supports the "keep Passo Sera untouched" rule. It is a screenshot parity
check recorded on the working tree, not a frame-time test, and it was not
re-run for this hub.

## 7. Public commit map

**[Verified conclusion]** These public commits carry the integration (hashes
from `git log` on branch `public`, checked 2027-01-02):

| Public commit | What it added or changed |
| --- | --- |
| `da8aaa4` | Initial public tree: design docs, pipeline notes, licence gate and browser game snapshot (Passo Sera, start of London loop, campaign framework). |
| `6e2899e` | Tag `v0.2.0` (2026-12-22): London runtime kits v004 to v009b and the London modules. |
| `8d8a0fa` | Tag `v0.2.1`: CI workflow, relative-link check, self-contained tests, licence records and notices, credits screen. |
| `c776e3e` | London street architecture, v001 shopfronts and the two AccuCities district blocks (CC BY-SA 4.0). |
| `6842aa5` | Brighter London day preset and varied terrace facades. |
| `47bad80` | London day and dusk lighting presets ported into `light.js` and `optics.js`. |
| `5053c45` | London time-of-day selector (`Day` default, `Dusk`, `Night`). |
| `b479c97` | Street-level detail v009, shop interiors v009b and street-life kit v011 wired into the game. |
| `91973e8` | Interior room states packed into one index buffer (zero extra restore draws per chunk). |
| `9c87b81` | District profiles for v009, v009b and v011 across built street chunks. |
| `a1a5dc6` | Public docs updated to the measured suite (85 files, 550 tests) and remaining private London work. |
| `9218162` | Merge of PR #8 (current public head when this hub was written). |

**[Desk research]** The upstream STRADA commit is `49c6e86`
[S70][S71]. It is not in this repository's history; the public tree is a
snapshot plus Overdrive changes. The `Original STRADA` menu button opens the
upstream GitHub repository (public commit `090c69a`).

## 8. Limits and unverified points

- **[Verified conclusion]** The untouched upstream STRADA clone (`original/`)
  is not in the public tree, so an upstream diff cannot be produced here.
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) records the
  snapshot and the exclusions.
- **[Verified conclusion]** Passo Sera parity is recorded in the look audit on
  the working tree, not re-measured for this hub. No public-snapshot FPS number
  exists.
- **[Desk research]** Left-hand UK traffic is a recorded design decision
  ([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section
  0 item 5). A search of `game/src/traffic.js` on 2027-01-02 found no London
  lane-side switch. Treat UK lane behaviour as unverified.
- **[Verified conclusion]** `game/public/london/v009/README.md` still carries a
  status note saying the game code does not load v009 yet. The code at
  `9218162` loads v009 through `london-buildings.js` (see section 4.2).
  `ARCHITECTURE.md` "How a map is chosen" step 3 also lists the older loader
  set and "rainy dusk"; the code and "The London stage" section are the current
  facts. These stale lines are listed in
  [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), O-03.
- **[Verified conclusion]** The v010 label in the look audit is a step tag, not
  a kit folder; the public `game/public/london/` folders are v001, v004, v005,
  v006, v007, v008, v009, v009b_interiors, v011 and accucities.
- **[Verified conclusion]** Character model files are excluded from the public
  tree under the Mixamo terms; the campaign uses stand-in figures. See
  [ASSET_LICENSING.md](ASSET_LICENSING.md).

## 9. Decision

**[Verified conclusion]** Extend STRADA in place: one default Passo Sera
route, a London map pack behind `CITY`, London-only modules gated at load, the
shared display-referred shader and optics path, and the STRADA
benchmark-preservation rule. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-02 and D-10.

Implementation links:

- Map switch: [`game/src/maps/index.js`](../../game/src/maps/index.js).
- Route delegation: [`game/src/route.js`](../../game/src/route.js).
- London map pack: [`game/src/maps/london.js`](../../game/src/maps/london.js).
- Loader order: [`game/src/main.js`](../../game/src/main.js).
- Shared renderer: [`game/src/renderer.js`](../../game/src/renderer.js).
- Optics: [`game/src/optics.js`](../../game/src/optics.js).
- Light styles: [`game/src/light.js`](../../game/src/light.js).
- Volume of London kits and loaders:
  [`game/public/london/v006/README.md`](../../game/public/london/v006/README.md),
  [`game/public/london/v007/README.md`](../../game/public/london/v007/README.md),
  [`game/public/london/v008/README.md`](../../game/public/london/v008/README.md),
  [`game/public/london/v009/README.md`](../../game/public/london/v009/README.md),
  [`game/public/london/v009b_interiors/README.md`](../../game/public/london/v009b_interiors/README.md),
  [`game/public/london/accucities/README.txt`](../../game/public/london/accucities/README.txt).
- Design records:
  [STRADA_WEB_ARCHITECTURE.md](../pipeline/STRADA_WEB_ARCHITECTURE.md),
  [STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
  [STRADA_WEB_RENDERING.md](../pipeline/STRADA_WEB_RENDERING.md),
  [STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md),
  [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
  [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md).

## 10. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S01 | Three.js documentation | Three.js authors | <https://threejs.org/docs/> | Reference only; Three.js MIT |
| S69 | STRADA repository | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada> | MIT |
| S70 | STRADA commit 49c6e86 | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada/commit/49c6e86> | MIT |
| S71 | STRADA LICENSE | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada/blob/main/LICENSE> | MIT (© 2026 Leonxlnx and Strada contributors) |
| S64 | Creative Commons Attribution 4.0 | Creative Commons | <https://creativecommons.org/licenses/by/4.0/> | CC BY 4.0 (music) |
| S91 | Project Overdrive repository | Aryan-apple | <https://github.com/Aryan-apple/project-overdrive> | MIT (project) |

Local sources: [ARCHITECTURE.md](../../ARCHITECTURE.md),
[docs/CURRENT_BUILD.md](../CURRENT_BUILD.md),
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
[ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
[game/README.md](../../game/README.md),
[STRADA_WEB_ARCHITECTURE.md](../pipeline/STRADA_WEB_ARCHITECTURE.md),
[STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
[OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md),
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md).
