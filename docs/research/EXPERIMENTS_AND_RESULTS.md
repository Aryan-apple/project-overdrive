# Experiments and results tracker

This is the single list of experiments referenced by the hub. Status is one of:
completed, failed or refuted, planned. Measured details and conditions are in
[PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md) for benchmark runs.

## 1. Completed experiments

| ID | Date | Question | Method | Result | Limits / source |
| --- | --- | --- | --- | --- | --- |
| E-01 | 2027-01-01; re-run 2027-01-02 on public head `9218162` | Does the London loop close, and what are its length, radius and grade? | `cd game && node --input-type=module -e "globalThis.__stradaMap='london'; const L=await import('./src/maps/london.js'); console.log(JSON.stringify(L.survey(),null,2));"` | Length 3,300 m, chunks 42, closure 0 m / 0 rad, min radius 28.596 m at d 3,293 m, max grade 2.04%, 6 sectors; same result on both runs | Geometry only, no physics or GPU; [LONDON_GEOGRAPHY.md](LONDON_GEOGRAPHY.md) |
| E-02 | 2027-01-01 | Do the London unit tests pass on the public snapshot? | `cd game && node --test tests/london-map.test.js tests/london-default.test.js tests/london-pack.test.js tests/london-buildings.test.js tests/london-landmarks.test.js` | 24 tests, 24 pass, 0 fail, exit 0, 4,382.6 ms on Node v26.15.0 | Five files only; no browser or GPU; the full suite is E-19 |
| E-03 | 2027-01-01; re-checked 2027-01-02 | Do all cited URLs resolve? | `curl -L` (Chrome UA, 20 s timeout, `Accept: */*`) and page reads for JS-heavy pages; final unique-URL sweep before commit | All cited URLs returned HTTP 200; failed candidates dropped (see F-11) | Link check only; content and licence pages not re-audited per download |
| E-04 | 2026-12-21 (recorded) | Passo Sera baseline v2 at High/Auto/Ultra | Recorded: `node tools/strada/perf-probe.mjs`, 30 cells, 1440 x 810, DPR 1, AMD Radeon Pro 5300M, Chrome 159 headless | High: 10/10 cells 60.0 fps, 0 frames >33 ms; cockpit max 2.14M tris (above 2.0M cap); Ultra fails in race 56.5, cockpit 56.7, photo 57.0 fps; Auto 58.3-60.0 | Commit `4809ba9` (game repo, not public history); `quietRun=false`; [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md) |
| E-05 | 2026-12 (recorded) | First London High probe | Recorded: High probe, 10 cells, commit `71bc17e`, `quietRun=true` | 9/10 cells 59.6-60.0 fps; photo mode 55.3 fps (3 >33 ms), later repeats 60.0 | Game commit not in public history; raw JSON not public |
| E-06 | 2026-12 (recorded) | London probe repeats v005-v008 | Recorded probes on commits `2999f51`, `4d51945`, `133694a`, plus dirty-tree run | Later photo repeats 60.0; Half Light repeat 59.7; one dirty run read 40.5 fps in Half Light and did not repeat | Dirty/busy run conditions; not a stable pass/fail |
| E-07 | 2026-12-22 (recorded) | Character cost of Elias | Paired hidden/visible stage sample and uncapped scratch run (1920 x 1080, High) | Stage +0.6 ms median; scratch 124.3 fps baseline vs 102.0 idle / 95.8 walk gameplay; 65,194 tris, 9 draws | Misses character gate on draws, tris, texture, median; files excluded from public tree |
| E-08 | 2026-12 (recorded) | London Step 2 look and cost | Recorded High probe, 10 cells, 1440 x 810, commit marker `c2d3a07` | 59.8-60.0 fps, p95 <=17.6 ms, p99 <=18.9 ms, 9/10 cells 0 frames >33 ms; 194/247 calls, 537k/883k tris, 284.46 MB textures, 171.91 MB heap; 502 tests pass in 70.5 s | Working tree, not public snapshot |
| E-09 | 2026-12 (recorded) | London Step 2b: v004 props and hero maps | Recorded High probe, 10 cells, tag `v010` | 59.2-60.0 fps, p95 <=17.4 ms, p99 <=18.0 ms; textures 343.13-343.71 MB; heap 188.23-211.95 MB; 515 tests pass | Working tree; 2 cells had 1 frame >33 ms |
| E-10 | 2026-12 (recorded) | London Step 3: v007 buildings, signals | Recorded High probe, 10 cells, tag `v011` | 59.5-60.0 fps, p95 <=17.4 ms, p99 <=18.1 ms; calls max 247; tris max 906k; heap 275.77-292.09 MB; 515 tests pass | Working tree; heap rose about 90 MB vs v010 |
| E-11 | 2026-12 (recorded) | London Step 4: props across loop, district lights | Recorded High probe, 10 cells, tag `v012` | 59.9-60.0 fps, p95 <=17.7 ms, p99 <=18.6 ms, 7/10 cells 0 frames >33 ms; calls max 250, tris max 926k; heap 306.4-331.7 MB; 515 tests pass | Working tree; stills heap up to 371 MB |
| E-12 | 2026-12 (recorded) | London Step 5: v008 facade pages and gap fill | Recorded High probe, 10 cells, tag `v013` | 59.8-60.0 fps, p95 <=17.3 ms, p99 <=17.7 ms, 9/10 cells 0 frames >33 ms; textures 375.13-375.71 MB; heap 311.47-339.42 MB; 521 tests pass | Working tree; one still read 384 MB before GC |
| E-13 | 2026-12 (recorded) | London Step 6: v006 landmark v2 and Tower Bridge | Recorded High probe, 10 cells, tag `v014`, plus single-cell rerun | 59.5-60.0 fps; 6/10 cells had 1-3 frames >33 ms; Tower Bridge rerun 60.0 fps, p99 17.7 ms, 0 >33 ms; textures 412.46-413.04 MB; heap 314.88-332.54 MB; 526 tests pass | Working tree; early heap spike fixed with `createImageBitmap`; raw JSON not public |
| E-14 | 2026-12 (recorded) | Do staged CC0 source assets load? | Blender 5.3.1 headless load of Poly Haven models and maps | Roller shutter 1,110 tris, asphalt 2048 x 2048, HDRI 2048 x 1024 loaded | Load check only; not imported or rendered at runtime |
| E-15 | 2026-12 (recorded) | Do v007 kit LODs match bounds? | `verify_glb.py` exit 0 per asset register | Exit 0; LOD bounds within 0.15 m on rooflines | Script and Blender sources not public |
| E-16 | 2026-12 (recorded) | Working-tree test suite | `npm test` on complete tree at each look-audit step | 502 pass (70.5 s) at Step 2; 515 pass at Steps 2b-4; 521 at Step 5; 526 at Step 6 | Complete working tree at look-audit steps; public tree at `9218162` has 85 files, 550 tests, all pass (E-19) |
| E-17 | 2026-12 (recorded) | Is Passo Sera pixel-identical after London steps? | Fresh 5-scene parity capture (menu, daylight race, wet night, cockpit, garage) | Mean diff 0, max diff 0, `>8` 0%, `>24` 0%, 0 warnings, 0 errors | Recorded at Step 2 and repeated at later steps; not rerun here |
| E-18 | 2027-01-01 (recorded) | Does the v009/v009b/v011 district rollout change the city budget? | Production preview, 1440 x 810, High, day/dusk/night, 16 street/facade views plus day drive, same probe seats before and after | City triangles 2,679,253 to 2,675,119; drawables 665 to 665; kit draws 225 to 225; street-life meshes 80 to 80; street-life triangles 214,008 to 209,308 (-2.2%); detail rows 352 and rooms 144 unchanged; worst view median 2.6 ms; day drive 58.4 fps | Recorded in public pipeline note `OVERDRIVE_LONDON_ART_ASSETS.md` section 10 (commit `9c87b81`); production preview, not public-snapshot probe |
| E-19 | 2027-01-02 | Does the full public test suite pass from a clean clone? | Clean detached checkout of public head `9218162`, `cd game && npm ci && npm test` on Node v26.15.0, Windows | 85 test files, 550 tests, 550 pass, 0 fail, 0 skipped, 0 cancelled; 106,907 ms (about 107 s) | Node tests only; no browser or GPU; not a performance measurement |

## 2. Failed, rejected or refuted items

| ID | Date | Item | What happened | Status / decision |
| --- | --- | --- | --- | --- |
| F-01 | 2026-12 | First London photo-mode probe reading | 55.3 fps, 3 frames >33 ms at commit `71bc17e`; two later single-cell repeats read 60.0 fps | Refuted as a steady cost. Report both. Source: `OVERDRIVE_PERF_STRATEGY.md` §2.2 |
| F-02 | 2026-12 | v006 mixed atlas pages | v1 mixed atlas pack (3 x 2048² PNG) failed the mixed-page test; runtime moved to single-purpose 1024² pages | Rejected; public runtime uses the v2 landmark LOD chains and atlases. Source: `game/public/london/v006/README.md` |
| F-03 | 2026-12 | v006 Half Light cell 40.5 fps | Dirty tree, other activity on the PC; repeat on same commit read 59.7 fps | Not treated as steady cost; quiet-run rule reinforced. Source: `OVERDRIVE_PERF_STRATEGY.md` §2.2 |
| F-04 | 2026-12-21 | Ultra preset as a 60 fps preset | Baseline Ultra fails in race (56.5 fps), cockpit (56.7) and photo mode (57.0); Auto Costa d'Oro fails p99 (33.4 ms) | Ultra labelled showcase only; not a gate preset. Source: `OVERDRIVE_PERF_BASELINE.md` |
| F-05 | 2026-12 | Elias character against the gate | 9 draw calls vs 6, 65,194 tris vs 60k, about 28 MB vs 24 MB, +0.6 ms vs +0.5 ms | Accepted for M2-T5 with the misses recorded; no character LODs yet. Source: `OVERDRIVE_PERF_STRATEGY.md` §2.3 |
| F-06 | 2026-12 | Vinish.dev 14 GLBs (CC BY 4.0) | 167,338 triangles total; too heavy, staging only; CC BY needs visible credit | Rejected for the public runtime and excluded from public tree. Source: `OVERDRIVE_ASSET_REGISTER.md` |
| F-07 | 2026-12 | Poly Haven hydrant and concrete barrier | Hydrant 86,316 tris and concrete barrier 80,776 tris; too heavy for props | Rejected as props. Source: `OVERDRIVE_ASSET_REGISTER.md` |
| F-08 | 2026-12 | AccuCities raw Unreal sample source | Raw uasset/FBX source is not published; two converted TQ3280 NE GLBs are public under CC BY-SA 4.0 (mid/background only) | Raw source excluded; converted GLBs included (commit `c776e3e`). Source: `PUBLIC_REPO_LICENCES.md` |
| F-09 | 2026-12 | v001 world atlases before Step 2b | Pack chunks drew the 1 x 1 fallback atlas because the atlas textures were not bound | Fixed in Step 2b; see `OVERDRIVE_LOOK_AUDIT.md` §10.1 |
| F-10 | 2026-12 | v014 first heap implementation | Stills read 395-431 MB heap before GC, over the 380 MB watch line (retained after GC only +1 MB) | Fixed by decoding atlases with `createImageBitmap` and loading landmarks first. Source: `OVERDRIVE_LOOK_AUDIT.md` §14.2 |
| F-11 | 2027-01-01 | Candidate reference URLs during research | Several candidate URLs failed or were blocked: ACM DOI 403, TfL 403, blender.org 403, realtimerendering.com 403, an old OS Open Data product URL 404, SAGE 403, Khronos WebGL wiki 403, W3C WebGPU 403, Chrome webgl-best-practices 404, github asam-ev/OpenDRIVE 404, OS MasterMap high-res 404, old Blender glTF docs path 404, old CIE URL 404, Mixamo FAQ 403 (mixamo.com root 200), Google Open Buildings had no clear licence text on the page | Dropped or replaced with verified official pages; not cited in this hub |

## 3. Planned experiments

These have not run. Exact commands and fields are in
[PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md), section 6.

| ID | Experiment | Why it matters | Depends on | Record |
| --- | --- | --- | --- | --- |
| P-01 | London High probe on the public snapshot | The hub has no public-snapshot frame times | Complete tree for `perf-probe.mjs`, or manual Chrome method [S90] | All cell fields, commit, quietRun |
| P-02 | London stress cells (rain, race, cockpit, photo) and Ultra if claimed | Combines stress cases with London; checks the gate properly | P-01 setup | All cell fields, pass/fail per check |
| P-03 | Scripted hero-car London lap | Race pace target 1:15-1:25 is unmeasured in the public tree | Physics/car build and timing system | Lap time, average/top speed, off-track count, frame times |
| P-04 | Public London load, heap and texture memory | London builds all 42 chunks at load; no public-snapshot load data exists | Browser session | Load ms, heap MB, texture MB, calls/tris by pass, variance |
| P-05 | London look stills S1-S6 at High and Ultra, Day/Dusk/Night | The hub did not view rendered frames; look needs review | Complete tree / browser | Per shot: calls, tris, texture MB, p99, errors, visual defects |
| P-06 | Custom shader vs PBR material parity | Decision D-02/D-08 rests on look and budget, not a head-to-head test | Test scene with environment map | Screenshot diff, frame time, compile time, calls, texture MB |
| P-07 | Second GPU / phone floor | All recorded runs use one laptop; phone cost is unknown | Device access | Device, browser, all P-01/P-02 fields |

P-08 (complete public test suite) ran as E-19 on 2027-01-02 and passed.

## 4. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S88 | Node.js | OpenJS Foundation | <https://nodejs.org/> | MIT-style licence |
| S90 | Performance panel overview (Chrome DevTools) | Google | <https://developer.chrome.com/docs/devtools/performance/overview> | Reference only |

Local sources: [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md),
[OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
[OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md),
[OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md),
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
[docs/CURRENT_BUILD.md](../CURRENT_BUILD.md),
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md).
