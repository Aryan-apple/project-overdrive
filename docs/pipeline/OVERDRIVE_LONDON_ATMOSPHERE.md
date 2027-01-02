# Project Overdrive — London atmosphere layer (v012)

Date: 2027-01-02. Lane: atmosphere, light and surfaces. Public base: `public`
head `9218162`, after PRs #2 to #7. This note records the port of the v012 sky
and facade kits and the London atmosphere layer onto `public`.

Read with: [OVERDRIVE_LONDON_RENDERING.md](OVERDRIVE_LONDON_RENDERING.md),
[OVERDRIVE_LONDON_ART_ASSETS.md](OVERDRIVE_LONDON_ART_ASSETS.md),
[OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) and
[OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md).

## 1. STRADA system classification

Every STRADA system that this layer touches is class A reuse, B extend or
C adapt. No system is class D rebuild. Each change is behind a London-only
define or uniform; valley values stay at their defaults (0) and the Passo Sera
route keeps its previous behaviour.

| System | Where in STRADA | Class | What this pass does |
| --- | --- | --- | --- |
| Sky dome and sky gradient | `game/src/light.js`: `skyFunctions`, `air`, `valleyAir`, `mountain`, `lake`, `makeSky` | B extend | London-only branch under `#ifdef LONDON_NIGHT` calls `londonSky(d, u)`. It samples the v012 atlas for night (mode 0), dusk (mode 1) and day (mode 2), then mixes horizon haze and the dusk sun band. With no atlas it falls back to the procedural London sky. The valley path keeps `mountain` and `lake`. The old London-only skip of the mountain ridge is removed. |
| Key, bounce, mist light rig and time styles | `game/src/light.js`: `LightRig` | B extend | Added `londonDusk` (mode 1) and `londonDay` (mode 2). The existing `london` night style (mode 0) keeps its name. Added `londonMode` and `londonHaze` uniforms. London night uses a blue key `(.26, .30, .40)`, bounce `(.31, .35, .46)` and mist `(.062, .078, .115)`. Valley styles and values are unchanged. |
| Fog, aerial perspective and fog tint | `game/src/light.js`: `fogTint`, `aerial`, `common` | B extend | `londonHaze` adds a low, cool urban layer in `aerial`. It is zero in the valley. Sun glow in `fogTint` is turned off when London haze is active. Fog thickness still comes from STRADA's `rainCloud`, `forest` and `sight`. |
| Weather, wetness and rain | `game/src/climate.js`, weather modes in `LightRig`, STRADA rain particles | A reuse | Same weather modes as before: day and dusk use mode 1 `After rain` (rain 0, wet 1) for wet streets without rain; night uses mode 2 `Rain`. Night sets `u.rain = 0.36` for light rain; the STRADA drop system reads `u.rain`. No new weather system or particle system. |
| Wet road, puddles and reflections | `game/src/surface.js` `roadFrag`, renderer mirror, cube probe and reflection passes | B extend road shader; A reuse the reflection path | The mirror, probes, puddle mask, wet sheen and lamp reflections stay as they are. Only under `LONDON_ROAD` the two ring cells are replaced with continuous `londonRings` so ripples fade instead of popping at a cell edge. The valley road shader still calls `rings`. |
| Shadows | `game/src/light.js` `coverageAt`, `staticShadow`, lamp shadow atlas, renderer shadow passes | A reuse | No code change. The London night key is lower, so the faint sun shadow stays soft; readable shadows still come from the nearest lamp pools. |
| Post chain: exposure, grade, bloom | `game/src/optics.js` | B extend | Inside the existing `#ifdef LONDON_NIGHT` block, night bloom is 1.55 and one grade-by-time block handles night, dusk and day. The valley chain and its grade are unchanged. |
| Facade material shader | `game/src/london-surface.js` LDN1 shader and `setLondonV008` | B extend | The v012 pages load into the same six cells and material names. A new `londonV008HasAO` uniform makes `v008Alb` sample the roughness page: R roughness, G AO. The v008 fallback (roughness from albedo and normal, AO 1) stays for pages without the AO map. |
| Road spray | new `game/src/london-spray.js` | C adapt | One small transparent billboard mesh inside the existing pipeline. It sits on layer 2, so the mirror and shadow passes skip it, has no depth write, uses the shared `mist`, `bounce`, `damp`, `rain`, `lampsOn`, `dusk`, `londonMode`, `clock`, `playerPos` and `playerDir` uniforms, and draws at most 96 quads. It hides when the car is parked. No STRADA system is replaced. |
| Kit loading | new `game/src/london-atmosphere.js` and `game/src/london-facades.js`; narrow lines in `game/src/main.js` | New loaders | The loaders read the kit manifests and textures and set the existing uniforms and texture state. If a kit is missing or fails, the procedural sky and v008 pages stay in use. |

No change to the map, road geometry, buildings, trees, skyline, AccuCities
blocks, mirror resolution, shadow maps, `package.json`, or the STRADA valley
styles.

## 2. Kits ported

| Kit | Files | Contents | Licence |
| --- | --- | --- | --- |
| `game/public/london/v012_sky/` | `sky_atlas_v012.png` (2,048 x 1,024, 917,566 B), `manifest.json`, `README.md` | 2 x 2 atlas of 1,024 x 512 cells: night, dusk, overcast day; bottom-right spare | Three Poly Haven HDRIs (`kloofendal_overcast_puresky`, `kloppenheim_01_puresky`, `kloppenheim_07_puresky`), CC0 1.0 |
| `game/public/london/v012_facades/` | `tex_facade_albedo_2048x1024_v012.png` (2,360,455 B), `tex_facade_normal_2048x1024_v012.png` (2,391,777 B), `tex_facade_roughao_2048x1024_v012.png` (1,654,701 B), `manifest.json`, `README.md` | 4 x 2 page grid, 496 px content plus 8 px gutter, same six cells, material names and `tileMetres` as v008; roughness page is R roughness, G AO, B height | Five Poly Haven texture sets (`brick_wall_10`, `yellow_bricks`, `seaworn_sandstone_brick`, `painted_plaster_wall`, `painted_worn_brick`), CC0 1.0, plus the original v008 glass grid tile, MIT |

No paid files, no AI images and no real brands. Every source URL, byte size and
SHA-256 is recorded in the kit manifests; licence rows are in
`PUBLIC_REPO_LICENCES.md`, `ASSETS_LICENCE.md`, `game/CREDITS.md`,
`game/public/THIRD_PARTY_NOTICES.md`, `game/public/london/NOTICE.md` and the
kit READMEs.

## 3. Files changed

New files:

- `game/src/london-atmosphere.js`
- `game/src/london-facades.js`
- `game/src/london-spray.js`
- `game/public/london/v012_sky/` (atlas, manifest, README)
- `game/public/london/v012_facades/` (3 pages, manifest, README)
- `game/tests/london-atmosphere.test.js`
- `docs/pipeline/OVERDRIVE_LONDON_ATMOSPHERE.md`

Edited files:

- `game/src/light.js` — London sky for all three times, night values, haze, light rain, day sky horizon mix.
- `game/src/optics.js` — night bloom and grade by time inside the London block.
- `game/src/surface.js` — smooth London rain rings under `LONDON_ROAD`.
- `game/src/london-surface.js` — v012 roughness/AO sampling with v008 fallback.
- `game/src/main.js` — three imports, `loadLondonFacades` after `loadLondonBuildings`, `loadLondonAtmosphere` and `LondonSpray` after renderer prepare, and one wrapper line on `game.draw`.
- Docs and licence rows: `README.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, `FAQ.md`, `docs/CURRENT_BUILD.md`, `docs/README.md`, `ASSETS_LICENCE.md`, `PUBLIC_REPO_LICENCES.md`, `game/CREDITS.md`, `game/public/THIRD_PARTY_NOTICES.md`, `game/public/london/NOTICE.md`.

## 4. Checks

- `npm test` in `game/`: 86 test files, 558 tests pass, 0 fail (base: 85 files, 550 tests). The 8 new tests in `game/tests/london-atmosphere.test.js` cover:
  - sky atlas size, PNG signature, byte size, SHA-256, cell rects, CC0 sources;
  - facade page size, byte size, SHA-256, six tiles against the v008 manifest (cell, name, material, `tileMetres`, content rect, mean roughness and AO), CC0 and original sources;
  - London light values for day, dusk and night, night light rain, and unchanged valley values for `afternoon` dry;
  - sky shader switch, atlas cell selection and intact valley ridge path;
  - London road ring shader under `LONDON_ROAD` and the valley ring call;
  - facade roughness/AO sampling and the v008 fallback;
  - spray states for parked, moving, night and day-after-rain, layer, render order and instance cap;
  - loaders setting the sky uniform and swapping the facade pages.
- `npm run build` in `game/`: pass, `dist/assets/index-gjrrzB1L.js`.
- `node scripts/check-relative-links.mjs`: pass, 0 missing targets (911 links in 107 Markdown files after rebase on `origin/public` `391586d`).
- Headless render probe: 9 proof views plus 1 day drive run, 0 page errors and 0 console warnings.

## 5. Performance

Probe method: Playwright Chrome, real UI time selector, High preset, dynamic
resolution off, 1440 x 810. Same seats as the published baseline: Half Light at
40 m, Westminster at 920 m and Canary Wharf at 2,700 m. Still timing is the
median and p95 of 25 draws; the drive run is 150 frames along the day route.
Base is a clean build from `origin/public` `9218162` (`index-DAOLQhr2.js`) on a
second local preview; after is this branch (`index-gjrrzB1L.js`).

Both builds were measured back-to-back on the same machine while other pods
were active. Absolute times on this machine are higher than the published
quiet-machine baseline (about 58.4 FPS, worst median 2.6 ms at `a1420e2`).

| Seat | Time | Calls base / after | Tris base / after | Median base / after (ms) | p95 base / after (ms) |
| --- | --- | --- | --- | --- | --- |
| Half Light | Day | 162 / 162 | 489,897 / 489,897 | 3.4 / 3.0 | 4.7 / 3.6 |
| Westminster | Day | 160 / 160 | 441,249 / 441,249 | 3.9 / 3.7 | 5.5 / 4.3 |
| Canary Wharf | Day | 172 / 172 | 473,283 / 473,283 | 3.0 / 3.2 | 3.6 / 4.3 |
| Half Light | Dusk | 162 / 162 | 489,897 / 489,897 | 2.2 / 2.5 | 3.1 / 3.3 |
| Westminster | Dusk | 160 / 160 | 441,249 / 441,249 | 3.3 / 3.2 | 3.9 / 4.0 |
| Canary Wharf | Dusk | 172 / 172 | 473,283 / 473,283 | 2.1 / 2.3 | 3.0 / 3.3 |
| Half Light | Night | 163 / 163 | 524,549 / 501,845 | 2.1 / 2.0 | 2.9 / 2.5 |
| Westminster | Night | 161 / 161 | 476,661 / 453,957 | 1.9 / 2.2 | 2.2 / 3.2 |
| Canary Wharf | Night | 173 / 173 | 508,695 / 485,991 | 2.0 / 2.2 | 3.3 / 3.6 |
| Day drive | Day | - | - | 54.9 FPS / 55.0 FPS | 143 / 143 frames |

Notes:

- Draw calls are identical on every seat and time. Triangle counts are identical
  for day and dusk. Night has about 22,700 fewer triangles per seat because
  light rain (`u.rain = 0.36`) emits fewer STRADA rain streak instances.
- The day drive FPS is level with the clean base (54.9 vs 55.0 in the proof run;
  55.1 vs 54.9 in a second back-to-back run). The spray mesh is one extra draw
  call only while the car moves and is included in the drive result.
- A repeat back-to-back run gave after medians of 1.5 to 4.0 ms against base
  medians of 1.8 to 7.6 ms; a third after-only run during a load spike gave 2.6
  to 9.1 ms and 52.5 FPS. The noise band from other pods is up to about 2 to
  3 ms and 2 FPS.
- **The "no median over 3 ms" gate is not confirmed on this machine today.**
  The clean public base itself showed medians over 3 ms on the same seats
  (Half Light day 3.4 ms, Westminster day 3.9 ms, Westminster dusk 3.3 ms) and
  54.9 FPS. Relative to that base, the layer adds no measurable frame cost. A
  rerun on a quiet machine is still needed to sign off the 3 ms cap against the
  published 2.6 ms baseline.

## 6. Proof views

Files in the audit temp folder `bldaudit/` (1440 x 810):

`pv_pub_atmos_day_halflight.jpg`, `pv_pub_atmos_day_westminster.jpg`,
`pv_pub_atmos_day_canary.jpg`, `pv_pub_atmos_dusk_halflight.jpg`,
`pv_pub_atmos_dusk_westminster.jpg`, `pv_pub_atmos_dusk_canary.jpg`,
`pv_pub_atmos_night_halflight.jpg`, `pv_pub_atmos_night_westminster.jpg`,
`pv_pub_atmos_night_canary.jpg`.

All nine were viewed. What they show:

- Day: overcast cloud deck visible in the atlas sky (clearest at Westminster
  and Half Light), cool wet road sheen, lamps off, softer facade light.
- Dusk: blue-grey cloud sky with a warm rose horizon band, lamps on, wet
  reflections and puddles on the road, no rain.
- Night: deep blue cloud sky, light rain streaks, warm lit windows and lamp
  pools, wet road reflections.
- Night rain is visibly lighter than before and the sky reads as a cloudy city
  night instead of near-black.

Weakest view: **day Canary Wharf** (`pv_pub_atmos_day_canary.jpg`). A large dark
masonry block dominates the left side, the light is flat and cool, and there
are almost no lamp pools or street-level details to give it scale. The same
block is present in the clean public base image, so it is not a regression of
this layer; it is a district/building art gap. Day Half Light is second weakest:
the cloud deck reads, but the wet sheen is mild in daylight.

## 7. Remaining items

- Rerun the perf probe on a quiet machine to sign off the 3 ms median cap.
- The v012 street-level kit (blade signs, placements) is still in the private
  working tree and is not part of this pass.
- Day Canary Wharf art (dark block, flat light, sparse street level) belongs to
  the buildings and district lane.
