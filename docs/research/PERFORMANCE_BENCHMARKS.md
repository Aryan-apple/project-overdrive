# Performance benchmarks and measured experiments

Question: what performance evidence exists for Project Overdrive, on which
build, with which method, and what is still unmeasured?

## 1. Read this first

**[Verified conclusion]** This hub did not measure frame time on the public
snapshot. **No public-snapshot FPS number exists.** Every frame rate below is
copied from a saved probe run recorded in the project pipeline notes, on a
different working tree or game commit, on the owner's laptop. The numbers are
kept because they are the only measurements that exist, and they are labelled
with their source and conditions.

**[Verified conclusion]** The probe tool (`tools/strada/perf-probe.mjs`) and the
saved JSON reports (`reviews/perf/`) are not in this public repository. The
public tree excludes `game/tools/` and `game/art/`
([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3). The
recorded commands are given for completeness. They must be run from a complete
working tree that contains the probe tool. They do not run from this public
clone as it stands.

**[Verified conclusion]** Measurements made for this hub: a London loop
geometry survey (E-01, 2027-01-01; re-run 2027-01-02 on public head `9218162`),
a focused London unit-test run (E-02, 2027-01-01), a URL resolution check
(E-03, 2027-01-01; re-checked 2027-01-02) and the full public test suite (E-19,
2027-01-02: 85 files, 550 tests, all pass). None is a frame-rate test. See
[EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md).

Attempts that failed or were rejected are in the tracker as `F-xx`. Planned
tests are `P-xx`. Do not report a planned test as done.

## 2. Method used by the recorded probe runs

**[Desk research]** Method recorded in
[OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md), section 1:

| Item | Recorded setting |
| --- | --- |
| Machine | Owner's laptop: AMD Radeon Pro 5300M via ANGLE / Direct3D 11, WebGL 2.0, 12 CPU threads, 4,192 MB JS heap limit |
| Browser | Portable Chrome for Testing 159, headless, `--enable-gpu --use-angle=d3d11 --enable-precise-memory-info` |
| Window | 1440 x 810, DPR 1, canvas 1440 x 810 |
| Build | `game/` through the Vite dev server at `http://127.0.0.1:5173/?diagnostics=1` |
| State | Default settings: dynamic resolution on, frame limit 60, weather Changing, sky journey, traffic on, chase camera, HUD on |
| Drive | Free-drive cruise at 68-86 km/h for 8 s per cell (about 150 m of road); stress cells as listed below |
| Frame time | Interval between presented `game.draw` calls, wrapper on the live loop; median, p95, p99 |
| Draw calls / triangles | `renderer.info.render` after each full frame (main, shadow atlas, road mirror, cube probe) |
| Texture memory estimate | Live WebGL 2 textures, bytes per texel from internal format, mip chain x 4/3, 6 faces for cube maps; fresh page per cell |
| JS heap | `performance.memory.usedJSHeapSize` at the end of the cell |
| Presets | Auto (index 0), High (index 3), Ultra (index 5) |
| Quiet run | `meta.quietRun = true` only when no game file was edited during the run |

**[Desk research]** Stress cells: Rain at Bosco Verde (prefs.weather = 2, rain
= 1.0); Race at Lago di Sera (5 rivals + player, about 103 km/h); Cockpit camera
at Lago di Sera; Photo mode at Lago di Sera (orbit camera for 8 s). London cells
in later runs add the six sector starts, rain-night chase, landmark approach,
overhead photo orbit and photo mode
([OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md), section
1; [OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md),
section 2.2).

**[Desk research]** Recorded command, from the complete working tree:

```sh
cd <repository root>
node tools/strada/perf-probe.mjs                      # Auto, High, Ultra x 6 region starts + 4 stress cases
node tools/strada/perf-probe.mjs --presets=High --regions=0,3 --seconds=8 --tag=check
node tools/strada/perf-probe.mjs --presets=High --regions=none --cases=rain,race,cockpit,photo --tag=stress
```

The dev server must be running (`cd game && npm run dev`). The probe writes
`perf-<tag>.json` and `perf-<tag>.md`. London runs add `--map=london` according
to the look audit's command line
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 7).

## 3. Pass / fail gate

**[Desk research]** From
[OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md), section 4.
A milestone passes only when a saved probe run on that build meets **all**
numbers in its column. "No number, no pass."

| Check | London slice | Character | Cinematic |
| --- | ---: | ---: | ---: |
| Median frame time | <= 16.7 ms | <= 16.7 ms | <= 16.7 ms |
| P95 frame time | <= 20.0 ms | <= 20.0 ms | <= 20.0 ms |
| P99 frame time | <= 25.0 ms | <= 25.0 ms | <= 25.0 ms |
| Average FPS | >= 58.0 | >= 58.0 | >= 58.0 |
| Frames over 33 ms | <= 1% | <= 1% | 0 |
| Stalls over 150 ms | 0 | 0 | 0 |
| Draw calls, median / max | <= 250 / <= 350 | <= 250 / <= 350 | <= 300 / <= 400 |
| Triangles, median / max | <= 1.5M / <= 2.0M | <= 1.5M / <= 2.0M | <= 1.8M / <= 2.4M |
| Texture memory estimate | <= 520 MB | <= 520 MB | <= 560 MB |
| JS heap used | <= 350 MB | <= 350 MB | <= 400 MB |

Specific rules: the four stress cases use the London slice column; cockpit has
its own max triangle limit of 2.2M; the character is measured against the hidden
shot and must add at most 0.5 ms median, 6 draw calls, 60k triangles and 24 MB
texture estimate; a cinematic must have zero frames over 33 ms; Ultra is not a
gate preset. If a milestone fails, cut scenery draw density or view distance,
never the STRADA shader.

## 4. Completed measurements made for this hub (2027-01-01)

### E-01 London loop survey (geometry, not frame time)

Command, run from `game/`:

```sh
node --input-type=module -e "globalThis.__stradaMap='london'; const L=await import('./src/maps/london.js'); console.log(JSON.stringify(L.survey(),null,2));"
```

Recorded: length 3,300 m, raw 3,300 m, chunks 42, closure 0 m / 0 rad, minimum
radius 28.596 m at d = 3,293 m, maximum grade 0.020408 (2.04%), sectors 6,
stage 550. Limits: geometry and spline survey only. It says nothing about frame
time, physics or GPU use. See [LONDON_GEOGRAPHY.md](LONDON_GEOGRAPHY.md) and
[ROAD_GENERATION.md](ROAD_GENERATION.md).

### E-02 Focused London tests on the public snapshot

Command, run from `game/` on Node v26.15.0:

```sh
node --test tests/london-map.test.js tests/london-default.test.js tests/london-pack.test.js tests/london-buildings.test.js tests/london-landmarks.test.js
```

Result: 24 tests, 24 pass, 0 fail, exit 0; test duration 4,382.6 ms (about 5 s
including startup). Coverage: loop survey limits, Passo Sera default profile,
LDN1 decode, v007/v008 building merge and pass rules, v006 landmark import and
LOD/visibility/emissive rules. Limit: unit tests, no browser or GPU execution.
The full public suite runs from a clean clone: 85 files, 550 tests, all pass
(E-19, 2027-01-02; [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md)).

### E-03 URL resolution check

Every external URL cited in this hub was requested on 2027-01-01 and
re-checked on 2027-01-02 with `curl -L` (Chrome user agent, 20 s timeout,
`Accept: */*`), plus page reads for JavaScript-heavy sites.
Result: all cited URLs returned HTTP 200; no cited URL failed. Candidate URLs
that failed during research were dropped or replaced and are listed in the
source register notes and F-xx entries in
[EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md). This is a link check,
not an endorsement of the page content.

## 5. Recorded benchmark runs (from pipeline notes, not the public snapshot)

### E-04 Passo Sera baseline v2

**[Completed experiment, recorded in project docs]** Source:
[OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md) (public
commit `da8aaa4`, dated 2026-12-21, baseline v2). Commit measured: `4809ba9`
(game repository, not in public history). Conditions: 30 cells, 1440 x 810, High
gate preset, `meta.quietRun = false` because the git status changed during the
run (files were not written during the run; the measured content matches
`4809ba9`; see the quiet-run note in section 1 of the note). Load to
`window.ready`: 14.7 s.

High results (10 cells: 6 dry region starts + 4 stress cases):

| Cell | FPS | Median ms | P95 ms | P99 ms | >33 ms | Calls med / max | Tris med / max | Texture MB | Heap MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lago di Sera | 60.0 | 16.7 | 17.5 | 18.5 | 0 | 177 / 205 | 1,240k / 1,753k | 436.6 | 190.6 |
| Bosco Verde | 60.0 | 16.7 | 17.3 | 17.7 | 0 | 184 / 216 | 1,308k / 1,631k | 436.6 | 252.8 |
| San Luca | 60.0 | 16.7 | 17.2 | 17.4 | 0 | 117 / 141 | 785k / 1,065k | 436.6 | 194.8 |
| Val di Rocca | 60.0 | 16.7 | 17.3 | 18.1 | 0 | 162 / 206 | 1,066k / 1,377k | 436.6 | 253.4 |
| Passo delle Aquile | 60.0 | 16.7 | 17.3 | 17.8 | 0 | 161 / 190 | 1,383k / 1,665k | 436.6 | 234.1 |
| Costa d'Oro | 60.0 | 16.7 | 17.5 | 18.1 | 0 | 177 / 213 | 1,265k / 1,476k | 436.6 | 239.2 |
| Rain, Bosco Verde | 60.0 | 16.7 | 17.3 | 17.5 | 0 | 185 / 213 | 1,345k / 1,645k | 436.6 | 199.9 |
| Race (5 rivals) | 60.0 | 16.7 | 17.4 | 17.8 | 0 | 189 / 216 | 1,321k / 1,725k | 436.6 | 205.3 |
| Cockpit camera | 60.0 | 16.7 | 17.1 | 17.3 | 0 | 178 / 238 | 1,357k / 2,138k | 442.2 | 203.2 |
| Photo mode | 60.0 | 16.7 | 16.9 | 17.0 | 0 | 186 / 200 | 1,390k / 1,453k | 437.1 | 185.0 |

Findings:

- High passes the frame-time checks in all 10 cells, but cockpit peak triangles
  2.14M exceed the 2.0M slice max by 7% (recorded weak spot).
- Ultra fails 60 fps in race (56.5 fps, p95 25.0 ms, p99 33.3 ms, 5 frames over
  33 ms), cockpit (56.7 fps, p95 23.3 ms, p99 34.4 ms, 6 over 33 ms) and photo
  mode (57.0 fps, p95 22.2 ms, 1 over 33 ms). Six dry starts and rain are
  59.6-59.9 fps. Ultra is not a gate preset.
- Auto ranges 58.3-60.0 fps; Costa d'Oro fails the p99 check (33.4 ms, 5 frames
  over 33 ms). Auto is not a gate preset.
- Peak texture memory is 515.3 MB at Ultra cockpit; High peak 442.2 MB.

### E-05 First London High probe

**[Completed experiment, recorded in project docs]** Source:
[OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md), section
2.2 (public commit order: see pipeline note). Commit `71bc17e`; 10 cells; 47
live textures; `quietRun = true`. Results: 59.6-60.0 fps in 9 of 10 cells;
photo mode read 55.3 fps (median 16.7 ms, 3 frames over 33 ms). Calls 119-163
median / 120-197 max; triangles 272k-363k median / 273k-379k max; textures
267.79-268.37 MB; JS heap 67.5-78.2 MB; load 12,019 ms for the first Half Light
cell and 2,312-3,672 ms for later cells.

Later saved repeats on the same cells:

| Run | Commit | Cell | FPS | >33 ms | Calls med / max | Tris med / max |
| --- | --- | --- | ---: | ---: | --- | --- |
| perf-atlas-smoke | `2999f51` | Photo mode | 60.0 | 0 | 150 / 155 | 401k / 405k |
| perf-v007-photo-repeat | `4d51945` | Photo mode | 60.0 | 0 | 159 / 164 | 420k / 423k |
| perf-v008-half-light-repeat | `4d51945` | Half Light | 59.7 | 1 | 163 / 208 | 481k / 812k |
| perf-v009-overhead-repeat | `133694a` | Overhead orbit | 60.0 | 0 | 119 / 120 | 398k / 399k |

### E-06 London follow-up runs v005 to v008

**[Completed experiment, recorded in project docs]** Source:
[OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md), section
2.2:

- `perf-v005` (commit `2999f51`, `quietRun = true`, dirty game status listed):
  9 cells at 59.3-60.0 fps. Camden 59.3 fps, p95 19.8 ms, p99 26.7 ms, 2 frames
  over 33 ms; Half Light 59.4 fps, 1 frame over 33 ms. Calls 119-168 median /
  120-212 max; tris 353k-506k median / 367k-812k max; textures 275.79-276.37 MB;
  heap 143-156 MB; load 5,204-14,084 ms.
- `perf-v006` (commit `4d51945`, dirty tree, no quiet flag): one bad Half Light
  cell at 40.5 fps (p95 49.6 ms, p99 57.1 ms, 55 frames over 33 ms). A repeat on
  the same commit read 59.7 fps. Other cells: Westminster 59.8, South Bank 59.9,
  Tower Bridge 59.8, Docklands 60.0, Camden 59.8, rain 59.9, landmark 58.9,
  overhead 58.1 (repeat 60.0), photo 55.1 (repeat 60.0). Load 5,608-18,280 ms.
  The note attributes the outliers to other activity on the PC and does not
  treat them as steady costs.

**[Verified conclusion]** These follow-up runs show two things: the first
London photo-mode dip did not repeat, and dirty or busy runs can produce large
outliers (40.5 fps in one cell). Only a quiet run with a recorded commit should
be used for a pass or fail claim.

### E-07 Character cost (Elias)

**[Completed experiment, recorded in project docs]** Source:
[OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md), section
2.3 (public tree). Two records:

- In-game paired sample, M2-T5 report, commit `e15f7f0`, Passo Sera, PR-01
  campaign stage front render, character hidden then visible: median 0.2 ms
  hidden and 0.8 ms visible (+0.6 ms); p95 0.3 ms hidden and 1.5 ms visible
  (+1.2 ms). Model cost: 65,194 triangles, 9 draw calls. The campaign stage uses
  its own two Three.js canvases, not the STRADA main scene.
- Scratch test, 1920 x 1080, High, dynamic resolution off, vsync off, uncapped,
  8 s sample, one GPU:

| Case | Avg fps | Avg ms | P99 ms | GPU ms | Calls | Tris |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| No character, gameplay view | 124.3 | 8.04 | 10.9 | 7.81 | 136 | 503,973 |
| Elias idle, shot camera | 113.1 | 8.84 | 26.3 | 8.34 | 138 | 591,832 |
| Elias idle, gameplay view | 102.0 | 9.81 | 15.3 | 7.97 | 154 | 634,361 |
| Elias walk, gameplay view | 95.8 | 10.44 | 20.7 | 8.40 | 154 | 634,361 |

Recorded asset facts (measured from `elias.glb` on 2026-12-22): 65,194
triangles, 52 bones, 52 morph targets, 9 materials, 6 embedded WebP images,
about 28.0 MB decoded with mips by estimate. Against the character gate, Elias
misses draw calls (9 vs 6), triangles (65,194 vs 60,000), texture estimate
(about 28 MB vs 24 MB) and median cost (+0.6 ms vs +0.5 ms); the 9 draw calls
were accepted for M2-T5. The character files are excluded from the public tree
([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 2). The
scratch test is uncapped and is not a 60 fps gate result.

### E-08 to E-13 Look audit step runs (v009 to v014)

**[Completed experiment, recorded in project docs]** Source:
[OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), sections 8.4,
10.4, 11.4, 12.2, 13.2 and 14.2. All are High probe runs, 1440 x 810, DPR 1,
10 cells, 0 errors, made on the working tree at the listed step. The commit
markers and step tags are recorded in the note; the measured game commits
(`b389d47`, `c75ea3e`, `6ebb31f` and later) are not in public history, and the
runs cannot be reproduced from this public snapshot.

| Run (tracker ID) | See note section / tag | FPS range | P95 max | P99 max | Cells with 0 frames >33 ms | Calls max in table | Tris max | Texture MB | JS heap MB | Tests on that tree |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Step 2 (E-08) | §8.4, commit marker `c2d3a07` | 59.8-60.0 | 17.6 | 18.9 | 9/10 (landmark: 1) | 247 | 883k | 284.46-285.04 | 171.91-182.65 | 502 pass, 70.5 s |
| Step 2b (E-09) | §10.4, tag `v010` | 59.2-60.0 | 17.4 | 18.0 | 8/10 (Half Light, landmark: 1 each) | 250 | 925k | 343.13-343.71 | 188.23-211.95 | 515 pass |
| Step 3 (E-10) | §11.4, tag `v011` | 59.5-60.0 | 17.4 | 18.1 | 8/10 (Half Light, landmark: 1 each) | 247 | 906k | 343.13-343.71 | 275.77-292.09 | 515 pass |
| Step 4 (E-11) | §12.2, tag `v012` | 59.9-60.0 | 17.7 | 18.6 | 7/10 | 250 | 926k | 343.13-343.71 | 306.4-331.7 | 515 pass |
| Step 5 (E-12) | §13.2, tag `v013` | 59.8-60.0 | 17.3 | 17.7 | 9/10 (overhead: 1) | 250 | 921k | 375.13-375.71 | 311.47-339.42 | 521 pass |
| Step 6 (E-13) | §14.2, tag `v014` | 59.5-60.0 | 18.9 | 24.0 | 4/10 (others had 1-3 frames) | 250 | 926k | 412.46-413.04 | 314.88-332.54 | 526 pass |

Details recorded with those runs:

- **E-08 (Step 2):** Half Light 60.0 fps, p99 18.1 ms, 194 calls median / 247
  max, 537k tris median / 883k max, 284.46 MB textures, 171.91 MB heap. Passo
  Sera parity check on 5 scenes: mean diff 0, max diff 0, 0 errors (E-17).
- **E-09 (Step 2b):** textures rose by about 58.7 MB over E-08 (v001 world
  atlases bound and hero colour/normal/rough maps added). Half Light 59.2 fps,
  197 / 250 calls, 570k / 925k tris. One frame over 33 ms in Half Light and one
  in the landmark cell. The probe gate note moved from 330 MB to 360 MB for the
  working look audit; the milestone gate stays 520 MB.
- **E-10 (Step 3):** JS heap rose from about 190-215 MB to 275.77-292.09 MB
  after v007 chunks and placements were held in memory. One frame over 33 ms in
  Half Light and one in the landmark cell.
- **E-11 (Step 4):** no new textures; heap 306.4-331.7 MB; 1 frame over 33 ms in
  Half Light, South Bank and landmark approach; stills peaked at 371 MB heap.
- **E-12 (Step 5):** v008 pages added about 32 MB texture (+33.55 MB decoded);
  heap 311.47-339.42 MB; one still read 384 MB before GC, above the 380 MB watch
  line. Overhead cell 59.8 fps with 1 frame over 33 ms.
- **E-13 (Step 6):** 6 of 10 cells had at least one frame over 33 ms (Half
  Light 1, Tower Bridge 3, Docklands 1, Camden 2, rain 1, landmark approach 1).
  A single-cell rerun of Tower Bridge after the full probe read 60.0 fps, p95
  17.3 ms, p99 17.7 ms, 0 frames over 33 ms with the same calls and triangles
  (169 / 212, 488k / 678k tris). The note reports both. An early implementation
  read 395-431 MB heap in stills before GC; decoding atlas pages with
  `createImageBitmap` and loading landmarks first removed the transient spike,
  and retained heap after GC was +1 MB. The final probe stayed at
  314.88-332.54 MB.
- **Gate status:** all these recorded look-audit cells are inside the 520 MB
  texture and 350 MB heap limits and inside the 250-call target / 350 cap at
  High. In E-13, 6 of 10 cells exceed zero frames over 33 ms, but the gate
  allows up to 1% of frames over 33 ms; the note reports the counts and the
  repeat. This hub did not independently verify the raw JSON because
  `reviews/perf/` is not in the public tree.

### E-14 to E-19 Other recorded checks

- **E-14 Blender source checks (recorded in project docs):** Blender 5.3.1
  headless loaded staged CC0 files: Poly Haven `rollershutter_window_01` (3 mesh
  objects, 1,110 triangles), asphalt 2048 x 2048, HDRI 2048 x 1024. Load check
  only; not a runtime test
  ([OVERDRIVE_LONDON_FREE_ASSETS.md](../pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md),
  last section).
- **E-15 Building kit bounds check (recorded in project docs):**
  `verify_glb.py` returned exit 0 and LOD bounds stayed within 0.15 m on
  rooflines for v007 according to the asset register. The script is not in the
  public tree ([OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
  section 2).
- **E-16 Working-tree test suite (recorded in project docs):** 502 pass / 70.5 s
  on the Step 2 tree; 515 pass on Step 2b, Step 3 and Step 4; 521 pass on
  Step 5; 526 pass on Step 6
  ([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), sections 8.4,
  10.4, 11.4, 12.2, 13.2, 14.2). On the public snapshot this hub ran the five
  London test files (24/24 pass, E-02) and the full suite from a clean checkout
  (85 files, 550 tests, all pass, E-19; see below).
- **E-17 Passo Sera parity (recorded in project docs):** fresh capture of 5
  scenes (main menu, daylight race, wet night, cockpit, garage): mean diff 0,
  max diff 0, `>8` = 0%, `>24` = 0%, 0 warnings, 0 errors, recorded at Step 2
  and repeated in later steps
  ([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 8.4
  and following). This supports the "keep Passo Sera untouched" rule. It is not
  a frame-time measurement and was not repeated for this hub.
- **E-18 District rollout preview (recorded in project docs):** production
  preview, 1440 x 810, High, day/dusk/night, 16 street/facade views plus day
  drive, same probe seats before and after: city triangles 2,679,253 to
  2,675,119; city drawables 665 to 665; kit draws 225 to 225; street-life
  meshes 80 to 80; street-life triangles 214,008 to 209,308 (-2.2%); detail rows
  352 and rooms 144 unchanged. Worst view median 2.6 ms (night Westminster
  street), every median under the 3 ms limit; day drive 58.4 fps against
  58.2-58.3 fps baseline runs (58.0 fps in the same-seat baseline refresh)
  ([OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
  section 10, public commit `9c87b81`). Limit: production preview on the
  working tree, not the public snapshot; raw JSON is not public; it is not a
  full 10-cell gate probe.
- **E-19 Full public test suite (run for this hub, 2027-01-02):** clean detached
  checkout of public head `9218162` in a separate worktree, `cd game && npm ci
  && npm test`, Node v26.15.0 on Windows: 85 test files, 550 tests, 550 pass,
  0 fail, 0 cancelled, 0 skipped, 0 todo; duration 106,907 ms (about 107 s).
  Limit: Node tests only, no browser or GPU execution; it is not a frame-time
  measurement.

## 6. Experiments to run (planned)

All commands below need the complete working tree or a browser session. Fields
to record for every cell: git commit hash, working-tree clean or dirty, map,
preset, camera, sample length, FPS, median / p95 / p99 frame time, frames over
33 ms, stalls over 150 ms, draw calls median / max, triangles median / max,
texture memory estimate, JS heap, GPU name and browser version, and
`quietRun` status. Save the raw JSON and a Markdown summary beside the
baseline.

P-08 (complete public test suite) completed as E-19 on 2027-01-02 and is not
repeated here.

| ID | Experiment | Exact command or method | What to record | Pass condition |
| --- | --- | --- | --- | --- |
| P-01 | London High probe on the public snapshot | Complete tree: `cd game && npm run dev`, then `node tools/strada/perf-probe.mjs --map=london --presets=High --tag=research-public`. No probe tool in public tree: use Chrome DevTools Performance panel [S90] and `renderer.info` with the same 10 cells and 8 s samples, and write down the method difference | All fields above; 10 London cells | Gate table, High, all cells; state if method differs from probe |
| P-02 | London stress cells on the public snapshot | `node tools/strada/perf-probe.mjs --map=london --presets=High --regions=none --cases=rain,race,cockpit,photo --tag=research-stress` (plus Ultra run if claimed) | All fields; combined rain+race+cockpit cell if the milestone includes it | London slice column; Ultra must not be called 60 fps unless all cells pass |
| P-03 | Hero-car London lap time | Run a scripted hero-car lap on the London pack with the timing system; capture speed and lap time | Lap time, average speed, top speed, off-track count, frame times | Design target 1:15.00-1:25.00; record the result whatever it is |
| P-04 | Public London load and memory | Fresh page load with `?map=london&diagnostics=1`; log time to `window.ready`, JS heap, `renderer.info` and texture estimate; repeat 3 times | Load ms, heap MB, texture MB, calls/tris by pass | Load and memory reported with variance; no invented target |
| P-05 | London look stills S1-S6 | Complete tree: `node tools/strada/perf-probe.mjs --map=london --presets=High` and the S1-S6 capture described in `OVERDRIVE_LONDON_RENDERING.md` section 7; or manual Chrome captures | Per shot: preset, time, calls, tris, texture MB, errors, p99; day and night | Visual review by owner; list every visible defect |
| P-06 | Material parity test | Same camera with current custom shader vs `MeshStandardMaterial` with an environment map; record diff and cost | Screenshot diff, frame time, compile time, calls, texture MB | Decision only; no pass threshold yet |
| P-07 | Second GPU / mobile floor | Run P-01 and P-02 on a phone or second GPU with the same 10 cells | Device, browser, all cell fields | Gate table; current docs contain no phone measurement |

## 7. Limits

- **[Verified conclusion]** No public-snapshot frame times, no GPU timer
  results and no mobile measurements were made for this hub.
- **[Desk research]** The recorded runs use one laptop (AMD Radeon Pro 5300M,
  Chrome 159 headless, 1440 x 810). They do not prove performance on other GPUs,
  higher resolutions, other browsers or phones.
- **[Desk research]** `quietRun` is false in the Passo Sera baseline and absent
  in some follow-up runs. Outliers (55.3 fps, 40.5 fps, 59.2 fps, 59.5 fps) are
  reported with repeats where they exist.
- **[Verified conclusion]** The public tree's frame rate is unmeasured. Do not
  quote the v009-v014 numbers as the performance of the public snapshot or as a
  current guarantee.
- **[Verified conclusion]** The look-audit numbers are recorded in a public
  pipeline note, but the raw reports and probe tool are not public. Independent
  checking requires the saved JSON or a fresh run on a complete tree. The
  district rollout preview (E-18) is likewise a recorded production-preview
  run, not a public-snapshot probe. E-19 confirms the public test suite passes;
  it is not a frame-time measurement.

## 8. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S87 | Vite | Vite team | <https://vite.dev/> | MIT |
| S88 | Node.js | OpenJS Foundation | <https://nodejs.org/> | MIT-style licence |
| S89 | Playwright | Microsoft | <https://playwright.dev/> | Apache-2.0 |
| S90 | Performance panel overview (Chrome DevTools) | Google | <https://developer.chrome.com/docs/devtools/performance/overview> | Reference only |
| S18 | EXT_disjoint_timer_query_webgl2 | Khronos Group | <https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/> | Specification; reference only |

Local method sources: [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md)
(public commit `da8aaa4`), [OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md),
[OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md) (public
commit `6e2899e`), [OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md)
(section 10, public commit `9c87b81`) and [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).
