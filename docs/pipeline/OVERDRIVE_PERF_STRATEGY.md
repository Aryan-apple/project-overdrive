# Project Overdrive — performance strategy (deliverable 8)

Status: audit deliverable. Date 2026-12-22. Lane: CHAT 10 (asset integration,
Blender pipeline, QA). Docs only: no game code, no asset edit, no browser
capture. Chat 13 was editing the London files in the shared tree, so no new
number was taken.

Standing directive: Aryan, 2026-12-21, steps 9 and 12, deliverable 8.

Read with: [OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md) (pass/fail
gate), [STRADA_WEB_RENDERING.md](STRADA_WEB_RENDERING.md) sections 5-6,
[OVERDRIVE_LONDON_RENDERING.md](OVERDRIVE_LONDON_RENDERING.md),
[OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) section 9,
[OVERDRIVE_ASSET_REGISTER.md](OVERDRIVE_ASSET_REGISTER.md).

Every number below is copied from a named run or file. "Target" means a design
limit, not a measurement. My own estimate is marked "estimate".

## 1. Short answer

- The renderer holds 60 fps at High 1440×810 on this laptop today. Passo Sera
  High ran 60.0 fps in all 10 baseline cells. London High ran 59.6-60.0 fps in
  9 of 10 cells of the first London probe; the photo-mode cell read 55.3 fps
  once and read 60.0 fps in two later single-cell repeats.
- London has large nominal headroom against the gate: 119-168 median draw
  calls (cap 250), 0.35-0.51M median triangles (cap 1.5M), 267.8-276.4 MB
  texture (cap 520 MB), 67-78 MB JS heap (first probe).
- The real risks are frame-time noise, cold load, character cost, draw-call
  growth from new kits and passes, and heavy staged v006 models. Passo Sera
  High has almost no frame-time headroom (p95 17.1-17.5 ms against a 20.0 ms
  limit).
- Keep the STRADA shaders. Cut scenery density, draw distance, LODs and
  batching first. Measure every change on an idle PC and record `quietRun`.

## 2. Measured numbers we have

All numbers: 1440×810, DPR 1, portable Chrome headless, AMD Radeon Pro 5300M
through ANGLE / Direct3D 11, High preset, fresh page per cell. Frame time is
the gap between presented frames. Triangle and draw-call counts come from
`renderer.info.render` (all passes of a frame: main, shadow, mirror, probe).

### 2.1 Passo Sera High baseline

Source: `reviews/perf/perf-baseline.json` and
`.md`; commit `4809ba9` tree; quiet run.

| Case | FPS | Median ms | P95 ms | P99 ms | >33 ms | Calls med / max | Tris med / max | Texture MB | JS heap MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lago di Sera | 60.0 | 16.7 | 17.5 | 18.5 | 0 | 177 / 205 | 1,240k / 1,753k | 436.6 | 190.6 |
| Bosco Verde | 60.0 | 16.7 | 17.3 | 17.7 | 0 | 184 / 216 | 1,308k / 1,631k | 436.6 | 252.8 |
| San Luca | 60.0 | 16.7 | 17.2 | 17.4 | 0 | 117 / 141 | 785k / 1,065k | 436.6 | 194.8 |
| Val di Rocca | 60.0 | 16.7 | 17.3 | 18.1 | 0 | 162 / 206 | 1,066k / 1,377k | 436.6 | 253.4 |
| Passo delle Aquile | 60.0 | 16.7 | 17.3 | 17.8 | 0 | 161 / 190 | 1,383k / 1,665k | 436.6 | 234.1 |
| Costa d'Oro | 60.0 | 16.7 | 17.5 | 18.1 | 0 | 177 / 213 | 1,265k / 1,476k | 436.6 | 239.2 |
| Rain, Bosco Verde | 60.0 | 16.7 | 17.3 | 17.5 | 0 | 185 / 213 | 1,345k / 1,645k | 436.6 | 199.9 |
| Race, 5 rivals | 60.0 | 16.7 | 17.4 | 17.8 | 0 | 189 / 216 | 1,321k / 1,725k | 436.6 | 205.3 |
| Cockpit camera | 60.0 | 16.7 | 17.1 | 17.3 | 0 | 178 / 238 | 1,357k / 2,138k | 442.2 | 203.2 |
| Photo mode | 60.0 | 16.7 | 16.9 | 17.0 | 0 | 186 / 200 | 1,390k / 1,453k | 437.1 | 185.0 |

Load time to `window.ready`: 14.7 s. Ultra is not a gate preset and fails
60 fps in race (56.5), cockpit (56.7) and photo mode (57.0). Auto ran 58.3-60.0
fps. Auto Costa d'Oro failed the p99 check (33.4 ms, 5 frames over 33 ms).

Headroom at High: calls 117-238 against a 250 / 350 cap; triangles up to
2.14M max in the cockpit cell (over the 2.0M slice cap; cockpit has its own
2.2M limit) and 1.75M max in the normal regions (cap 2.0M); texture
436.6-442.2 MB (cap 520); heap 185-253 MB
(cap 350). Frame time is the tight item: median 16.7 ms is at the limit and
p95 17.1-17.5 ms leaves 2.5-2.9 ms before the 20.0 ms limit. The saved v1 run
with another chat active on the PC showed High Passo p95 22.1 ms and 2 frames
over 33 ms (`OVERDRIVE_PERF_BASELINE.md` section 3 item 7).

### 2.2 London probe at High

Source: `reviews/perf/perf-london-high.{json,md}`;
commit `71bc17e`; 10 cells; 47 live textures; `quietRun = true`; game status
dirty at start and end.

| Case | FPS | Median ms | P95 ms | P99 ms | >33 ms | Calls med / max | Tris med / max | Texture MB | Heap MB | Load ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Half Light (0 m) | 59.6 | 16.7 | 17.2 | 17.5 | 1 | 163 / 197 | 355k / 371k | 267.79 | 73.7 | 12,019 |
| Westminster (550 m) | 60.0 | 16.7 | 17.2 | 17.3 | 0 | 136 / 165 | 334k / 350k | 267.79 | 74.2 | 2,591 |
| South Bank (1100 m) | 60.0 | 16.7 | 17.3 | 17.5 | 0 | 159 / 181 | 349k / 362k | 267.79 | 75.9 | 2,327 |
| Tower Bridge and the City (1650 m) | 60.0 | 16.7 | 17.1 | 17.5 | 0 | 152 / 185 | 363k / 379k | 267.79 | 78.2 | 2,343 |
| Docklands (2200 m) | 60.0 | 16.7 | 17.2 | 17.4 | 0 | 163 / 192 | 353k / 366k | 267.79 | 77.1 | 2,334 |
| Camden return (2750 m) | 60.0 | 16.7 | 17.2 | 17.4 | 0 | 150 / 179 | 357k / 369k | 267.79 | 75.9 | 2,510 |
| Rain night chase (d 60 m) | 59.9 | 16.7 | 17.2 | 17.6 | 0 | 160 / 198 | 355k / 371k | 267.79 | 74.6 | 3,603 |
| Landmark approach (d 1000 m) | 60.0 | 16.7 | 17.3 | 18.9 | 0 | 148 / 173 | 341k / 354k | 267.79 | 75.1 | 3,192 |
| Overhead photo orbit (d 120 m) | 59.9 | 16.7 | 16.9 | 17.1 | 0 | 119 / 120 | 272k / 273k | 268.37 | 72.4 | 2,312 |
| Photo mode (d 0 m) | 55.3 | 16.7 | 16.9 | 17.7 | 3 | 160 / 165 | 306k / 309k | 268.37 | 67.5 | 3,672 |

The photo-mode cell missed the 60 fps check in this run (55.3 fps, 3 frames
over 33 ms, median still 16.7 ms). Later saved cells:

| Run | Commit | Cell | FPS | >33 ms | Calls med / max | Tris med / max |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `perf-atlas-smoke` | `2999f51` | Photo mode | 60.0 | 0 | 150 / 155 | 401k / 405k |
| `perf-v007-photo-repeat` | `4d51945` | Photo mode | 60.0 | 0 | 159 / 164 | 420k / 423k |
| `perf-v008-half-light-repeat` | `4d51945` | Half Light | 59.7 | 1 | 163 / 208 | 481k / 812k |
| `perf-v009-overhead-repeat` | `133694a` | Overhead orbit | 60.0 | 0 | 119 / 120 | 398k / 399k |

Two full 10-cell reruns exist under `reviews/london_rendering/`:

- `perf-v005` (commit `2999f51`; game status lists uncommitted `city.js`,
  `light.js`, `london-pack.js`, `renderer.js`, `london-surface.js` and the v005
  import; `quietRun = true`): 9 cells 59.3-60.0 fps. Camden 59.3 fps, p95
  19.8 ms, p99 26.7 ms, 2 frames over 33 ms. Half Light 59.4 fps, 1 frame over
  33 ms. Calls 119-168 med / 120-212 max. Tris 353k-506k med / 367k-812k max.
  Texture 275.79-276.37 MB, 50 live textures. Heap 143-156 MB. Load
  5,204-14,084 ms. Against the `71bc17e` probe, the Half Light cell moved from
  355k / 371k to 497k / 812k tris, 163 / 197 to 168 / 208 calls, and 267.79 to
  275.79 MB texture. Several files and assets differ between those commits, so
  this is a warning signal, not a clean v005-only delta.
- `perf-v006` (commit `4d51945`; game status dirty at start and end; no quiet
  flag): Half Light 40.5 fps, p95 49.6 ms, p99 57.1 ms, 55 frames over 33 ms.
  This was one bad cell; the repeat `perf-v008` on the same commit read 59.7
  fps. Other cells: Westminster 59.8 (p99 19.9), South Bank 59.9, Tower Bridge
  59.8, Docklands 60.0, Camden 59.8, rain 59.9, landmark 58.9 (p95 19.0, 2
  over 33), overhead 58.1 (p95 19.6, p99 31.6, 2 over 33; repeat 60.0), photo
  55.1 (p95 31.1, 5 over 33; repeat 60.0). Load 5,608-18,280 ms. The logs
  record other chats editing the game during the run, so PC load is a likely
  part of the noise. This run cannot separate noise from a real cost.

### 2.3 Character cost (Elias)

In-game paired sample (M2-T5 report, commit `e15f7f0`, Passo Sera, PR-01
campaign stage front render, Elias hidden then visible): median 0.2 ms hidden
and 0.8 ms visible (+0.6 ms); p95 0.3 ms hidden and 1.5 ms visible (+1.2 ms).
Model cost: 65,194 triangles, 9 model draw calls. The campaign stage uses its
own two Three.js canvases, not the STRADA main scene, so these are stage
numbers.

Chat 7 scratch test (`OVERDRIVE_CHARACTER_PIPELINE.md` section 11.5; 1920×1080,
High, dynamic resolution off, vsync off, uncapped, 8 s sample after 20 warm-up
frames, one GPU):

| Case | Frames | Avg fps | Avg ms | P99 ms | >16.6 ms | GPU ms | Calls | Tris |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| No character, gameplay view | 993 | 124.3 | 8.04 | 10.9 | 1 | 7.81 | 136 | 503,973 |
| Elias idle, shot camera | 904 | 113.1 | 8.84 | 26.3 | 26 | 8.34 | 138 | 591,832 |
| Elias idle, gameplay view | 814 | 102.0 | 9.81 | 15.3 | 2 | 7.97 | 154 | 634,361 |
| Elias walk, gameplay view | 765 | 95.8 | 10.44 | 20.7 | 9 | 8.40 | 154 | 634,361 |

Notes from that test: Elias adds 65,194 triangles, 52 morph targets and 2 to
18 draw calls; frame cost about +0.8 ms in the shot camera and +1.8 to
+2.4 ms in the gameplay view; GPU timer stays near 8 ms, so the extra time is
mostly CPU and driver. The 26 slow frames sit at the start of the shot run
(shadow, mirror and probe refresh after the camera change). This test is
uncapped and is not a 60 fps gate result.

Character gate (`OVERDRIVE_PERF_BASELINE.md` section 4): against the hidden
shot, one named character must add at most 0.5 ms median, 6 draw calls, 60k
triangles and 24 MB texture estimate (one or two 1024 atlases). A street shot
with 3 named characters in frame must still pass the slice column. A 10 s
cinematic with 2 named characters and the hero car must have 0 frames over
33 ms, and the first 10 s back in control must pass again.

Asset facts behind the cost (measured from `elias.glb` on 2026-12-22):
65,194 tris, 52 bones, 52 morph targets, 9 materials, 6 embedded WebP images
(5 × 1024², 1 × 512²). Decoded RGBA with mips: about 28.0 MB by my estimate
(5 × 5.33 + 1.33 MB). The clip source `elias_animations.glb` is 7.6 MB and
the retarget runs at load; its load cost was not timed.

Verdict against the character gate: Elias misses the draw count (9 against 6),
the triangle count (65,194 against 60,000), the texture estimate (about 28 MB
against 24 MB) and the median cost (+0.6 ms against +0.5 ms). Aryan accepted
the 9 draw calls for now (M2-T5 acceptance). There are no character LODs yet.

## 3. What drives cost in the current renderer (code-checked)

Read on 2026-12-22 in `game/src`:

- **Frame order** (`renderer.js` `draw()`, lines 720-820): `stream(d)` keeps
  the 80 m chunk window; shadow atlas refresh through `SunCache` when the box
  moves (split over two frames); cube probe (full on a 10 m move or forced,
  else one face per frame); planar road mirror (scissor band in adaptive
  mode); main scene into `mainTarget`; `optics.finish` post chain. The post
  chain is `air` (AO and sun shafts), temporal resolve, bright isolate,
  scatter, final. Passes are single triangles; there is no MSAA.
- **Pass separation by layers**: the shadow pass sets
  `scene.overrideMaterial = MeshDepthMaterial`; the mirror camera sees layers
  3, 4, 5, 8; the cube camera sees layers 1 and 3; the main camera sees layers
  0-7 and 9. `scene.matrixWorldAutoUpdate = false`; world matrices update once
  per frame.
- **London city path** (`city.js`, working tree): `CityWorld` builds all 42
  chunks in its constructor at load. Each chunk has one mesh per material
  family (masonry, trim, glass, glow) per LOD (3 LODs), plus the shared ground
  material, plus optional v005 shop extras per chunk (LOD0 and LOD1) and one
  lamp halo mesh, plus one skyline mesh. `visible(pass, ...)`: main pass picks
  LOD by distance (113.5 m, 350 m, up to 900 m, then skyline); mirror pass
  shows LOD1 within 267 m; probe pass shows LOD2 in its window; shadow pass
  draws only LOD0 masonry and trim within the shadow window.
- **London surface shader** (`london-surface.js`, working tree): one fragment
  loop over 8 lamp pools (`lampPositionRadius[8]` and `lampColourPower[8]`)
  with up to 4 shadow lookups from a 1024² lamp shadow depth atlas; four
  facade families and one paving family; procedural warm rooms behind lit
  panes. Display-referred output; shared `common` light, shadow and `aerial`
  fog from `light.js`.
- **London pool selection** (`renderer.js` `collectLondonPools`, line 446,
  working tree): 8 nearest pools from lamp and fixture candidates; pool power
  1.1 to 1.35, fixture radius ×1.35, fixture power 0.36 to 0.42 (uncommitted
  tuning). LightRig London night palette is also uncommitted.
- **Texture set**: London High loads 47 live textures and 267.8 MB (probe
  `71bc17e`); v005 adds 3 live textures and +8.0 MB (275.8 MB). Passo Sera
  High loads 49-53 live textures and 436.6-442.2 MB.
- **Rain and presets**: rain cap 17,736 instanced streak quads; High shows 21
  chunks (14 ahead, 7 behind); presets scale render scale, mirror scale, probe
  size, shadow atlas width, AO taps and shaft steps (`fidelity.js`).

## 4. Headroom and risks for a dense night city

Ranked by what can break the 60 fps High gate first.

1. **Frame-time margin is thin and the test PC is shared.** Passo Sera High
   sits at p95 17.1-17.8 ms against the 20.0 ms limit, and a run with another
   chat active pushed High Passo to p95 22.1 ms with 2 frames over 33 ms. The
   London `perf-v006` run had one 40.5 fps cell that did not repeat. A future
   content addition can eat the remaining margin on the busiest cell. Any
   sign-off needs `meta.quietRun = true` and a repeat of any failing cell.
2. **Draw calls are low now but multiply across passes.** London medians are
   119-168 (cap 250), max 120-212 (cap 350). Each visible chunk can draw up to
   4 family meshes in the main pass, LOD1 in the mirror, LOD2 in the probe, and
   masonry plus trim in the shadow pass. The v005 shop extras add more
   per-chunk meshes in the working tree and have not been measured in a quiet
   committed run. Each new material family or unmerged prop adds a draw to the
   main pass, the mirror and often the probe. Target is 4 draws per chunk per
   pass, hard cap 6 (Track design and v001 manifest budgets).
3. **Staged v006 models are far above kit budgets.** London medians are
   272k-506k triangles (cap 1.5M) and max 367k-812k (cap 2.0M). The v001 pack
   worst chunk is 44,381 tris LOD0 (cap 80k). The 14 vinish.dev GLBs in v006
   total 167,338 tris as staged (london-tower-bridge 51,281;
   london-westminster-riverside 44,985; gothic-riverside-palace 19,582), and
   the 3dmr pair adds 15,378 tris. Imported whole they break the Art Bible
   rule of a building block under 16k tris. They need decimation and LODs
   before any import.
4. **Texture memory is the tightest resource on Passo Sera, not on London.**
   Passo Sera High uses 436.6-442.2 MB of the 520 MB cap. London uses
   267.8-276.4 MB, about 244 MB under the cap. Each new 2048² RGBA atlas with
   mips costs about 22.4 MB; 1024² costs 5.6 MB (2048² = 16.78 MB raw × 4/3).
   v005 added 8.0 MB and 3 live textures. Elias decodes to about 28 MB by my
   estimate; 3 named characters with the same set would add about 84 MB.
   The London atlas design budget is about 64 MB; the v001 pack decodes to
   61.1 MB. Keep new atlases at 2048 px or less (1024 px where possible).
5. **Character cost is over three of the four character limits; the extra
   time is CPU and driver, not GPU.** One Elias costs +0.6 ms median in the
   campaign stage, 9 draws, 65,194 tris and about 28 MB decoded textures. In
   the scratch 1080p gameplay view it cost +1.8 to +2.4 ms and up to +18
   draws while the GPU timer stayed near 8 ms (skinning upload, morph targets,
   extra draws). There are no LODs. Three such figures plus shadows, mirror
   and morph targets cannot be assumed to pass. The gate asks for 3 named
   characters in a street shot and 2 in a cinematic.
6. **Cold load is 12-18 s for the first London cell.** Passo Sera loads to
   `window.ready` in 14.7 s. London first-cell load was 12,019 ms (`71bc17e`),
   14,084 ms (`v005`) and 18,280 ms (`v006`); later cells loaded in 2.3-10.1 s.
   `city.js` builds all 42 chunks in the constructor, which is the first place
   to look, but this is not yet profiled. Cold shader compile is not isolated
   in any saved run.
7. **Shadow casters and 8 lamp pools are capped, not free.** The sun shadow
   is faint in the London night palette and uses a two-frame split atlas. Lamp
   shadows use 4 slots in one 1024² depth atlas; the surface shader always
   loops all 8 pool slots. Every extra shadow-casting pool or skinned caster
   adds a draw in that pass. Keep the Art Bible caps: 8 pools in view, 4 shadow
   casters, 1 sun atlas.
8. **Unmeasured cases.** No saved run covers: combined rain + race + cockpit;
   the first 10 s back in control after a cutscene; London full rain at the 3
   heaviest mission points for a signed milestone (the probe has one rain
   chase cell, 59.9 fps); a low-end laptop or phone floor (all numbers are one
   AMD Radeon Pro 5300M); cold shader compile; Ultra race, cockpit and photo
   mode (56.5, 56.7 and 57.0 fps, below 60; Ultra is not a gate preset).

## 5. Budget per chunk and per kit

| Unit | Target | Hard cap | Source / measured now |
| --- | ---: | ---: | --- |
| High visible window | 21 chunks (14 ahead, 7 behind) | same | `fidelity.js`; London design |
| Building LOD0 per 80 m chunk | 30-60k tris | 80k tris | London design; v001 worst chunk 44,381 tris |
| Building LOD1 / LOD2 per chunk | about 6k / 500 tris | - | London design |
| Skyline layer | 60k tris total | 60k tris | London design |
| LOD bands | LOD0 under 113.5-120 m, LOD1 to 340-350 m, LOD2 to 900 m, skyline above 900 m | - | `city.js` `nextBand` (113.5 / 350 / 340) and design |
| Building draws per chunk per pass | 4 | 6 | London design; v001 manifest |
| Scatter records per chunk | 4,000 typical | 5,000 | London design |
| Instanced sets, London | 28 | 32 | London design |
| New London atlas page | 2048 px or less | 2048 px | Art Bible section 9; v001 pack decoded 61.1 MB |
| v004 street kit (12 variants) | 48-448 tris LOD0, 12-264 LOD1 | - | Measured: 3,148 tris LOD0 and 1,520 LOD1 total; no image maps |
| v005 shop kit (13 pieces) | 62-110 tris LOD0, 14 LOD1 | - | Measured: 1,382 tris LOD0 and 496 LOD1 total; 3 textures (1024², 2048×256, 512×256) |
| Character LOD0 (cutscene) | 60k tris or less | 60k tris at gate; build task 60-80k | Art Bible section 9; baseline gate |
| Character LOD1 / LOD2 | about 20k / 8k tris | - | Character pipeline section 3.2 |
| Character incremental cost | +0.5 ms median, 6 draws, 60k tris, 24 MB texture | same | Baseline gate, character column |
| Named characters in frame | 3 in a street shot must pass the slice column; 2 plus hero car in a 10 s cutscene | same | Baseline gate |
| Hero car / traffic / street tree | 120-165k / 12-16k / under 6k tris | - | Art Bible section 9 |
| Lamp pools and shadow casters | 8 in view, 4 shadow casters | 8 / 4 | Art Bible section 9 |
| Rain quads | 17,736 cap | 17,736 | Art Bible section 9; `weather.js` |
| Frame time, milestone gate | median 16.7 ms or less, p95 20.0 or less, p99 25.0 or less, 58 fps or more, 1% or less over 33 ms, 0 stalls over 150 ms | same | Baseline gate (London slice and character columns) |
| Draw calls, milestone gate | 250 med / 350 max (cinematic 300 / 400) | same | Baseline gate |
| Triangles, milestone gate | 1.5M med / 2.0M max (cinematic 1.8M / 2.4M; cockpit max 2.2M) | same | Baseline gate |
| Texture memory, milestone gate | 520 MB (cinematic 560 MB) | same | Baseline gate |
| JS heap, milestone gate | 350 MB (cinematic 400 MB) | same | Baseline gate |

## 6. How to keep a bigger London inside 60 fps at High 1440×810

1. **Keep the STRADA shaders, post chain, wet-road mirror and grade.** Do not
   trade a shader for headroom. The baseline shows the renderer is fast on this
   GPU when the scene stays inside its budgets.
2. **Spend the London draw, triangle and texture headroom on look, but cap
   what grows.** The current London probe is at 119-168 calls, 0.27-0.51M
   triangles and 268-276 MB texture. Measure after each kit or lighting change.
3. **Merge into existing material families.** Add new facade pieces to the 4
   families (masonry, trim, glass, glow) or the v005 shop channels. One mesh
   per family per LOD per chunk. Do not add a new material family for each
   kit. Keep the target of 4 draws per chunk per pass.
4. **Pack textures.** Put new art into existing atlas pages or 1-2 new pages of
   2048 px or less. Prefer 1024². Keep the London atlas decode total near the
   64 MB design budget. The probe's `textureMB` is the check.
5. **Every kit asset gets LOD0 and LOD1.** Props stay in the few-hundred
   triangle range (v004 and v005 levels). Any v006 model that enters the game
   needs decimation to the building block or prop budget and an LOD chain
   first. Do not import the 51k-triangle Tower Bridge as a single block.
6. **Characters: build LODs and cut texture memory.** LOD0 for locked
   cutscenes, LOD1 about 20k for gameplay, LOD2 about 8k for distance. Pack
   textures to one or two 1024² atlases (24 MB or less decoded). Keep 4 bone
   influences per vertex. Bake the UAL1 clips offline to drop the 7.6 MB GLB
   and the load-time retarget. Measure each new character with the paired
   hidden / visible street shot at 12-15 m.
7. **Respect pass multipliers.** Mirror uses LOD1, probe uses LOD2, shadow
   uses only the casters it needs. Keep the reflection schedule. Keep one
   sun shadow atlas and the 4-slot lamp shadow atlas. Do not put characters
   into the lamp shadow list unless a paired test proves the cost.
8. **Watch cold load.** First London cell load is already 12-18 s. Do not add
   more startup geometry or atlases without measuring. Check whether the
   42-chunk build in `CityWorld` can move behind the load screen or to idle
   work (a proposal for the London lane, not done here). Add a cold-compile
   cell to the probe.
9. **Measure the same way.** Use `perf-probe.mjs` on Passo Sera and London,
   High, 1440×810, fresh page per cell, 8-10 s sample. Save
   `perf-<tag>.json/.md` beside the baseline. Only count a run with
   `meta.quietRun = true`. List every cell and pass/fail per check. Repeat a
   failing cell once before calling it a regression.
10. **QA lane checks before a milestone is signed.** Campaign tests
    (`tests/campaign-*.test.js`, 87 tests at `e15f7f0`), full `npm test`
    (`node --test --test-concurrency=1 tests/*.test.js`; the last full run at
    `e15f7f0` was 501/502 with a `tests/london-pack.test.js` failure caused by
    concurrent London edits, so a clean full run is still owed), browser
    `tools/check-campaign.mjs` (71 checks, 27 screenshots), view the new
    screenshots, confirm the protected files have an empty diff.

## 7. Lane handover: asset integration, Blender pipeline and QA

**Blender pipeline (character).** Blender 5.3.1 headless, MPFB2 2.0.18 with
pack data in `blender_res/extensions/.user/user_default/mpfb/data/`. Bake macro
targets before fitting clothes; keep body skin only on head, neck and hands;
52 ARKit keys; 52-bone `mixamorig` rig; 1024 WebP textures; export checklist in
`OVERDRIVE_CHARACTER_PIPELINE.md` section 3.5. Bella and Nathan take the same
script with a new macro set and new parts, each 60k-80k tris for the build and
inside a 24 MB texture budget, with distinct canon looks (Art Bible section 2).

**Skills available in this session (from the account list).**
`blender-modeling`, `blender-materials`, `blender-lighting`,
`blender-rendering`, `blender-animation`, `blender-export`,
`blender-cameras`, `blender-pro-workflow`, `blender-web-pipeline`,
`blender-motion-state-inspection`, `router`, `game-visuals`; plus non-3D
skills (`frontend-design`, `impeccable`, `liquid-glass-web`, `skill-creator`,
`image-to-code`).

**Skills used this turn.** None of the Blender skills. This was a docs-only
audit: I read the pipeline docs and the source with file tools. The v004 build
record lists `blender-modeling`, `blender-materials`, `blender-lighting`,
`blender-rendering`, and `blender-pro-workflow` (not read; repo order used).
The Elias build record (chat 7) names MPFB2 headless but not a skill list.

**London kit pipeline.** Slice v001-v003 go through
`tools/strada/import-london-kit.mjs` into LDN1 packets plus atlases. v005 goes
through `tools/strada/import-london-v005.mjs` (untracked, chat 13). Each asset
needs LOD0 and LOD1, atlas pages at 2048 px or less, a licence row before
import, and a probe run after import.

**QA sign-off list for a milestone.**

1. Tree frozen; `meta.quietRun = true` in the probe JSON.
2. Probe cells: Passo Sera regression (no drop against the baseline), London
   street at 3 heavy points in dusk rain and in full rain, paired character
   hidden / visible at 12-15 m, 10 s cinematic with 2 named characters and the
   hero car, first 10 s back in control.
3. Every cell listed with fps, median, p95, p99, frames over 33 ms, calls,
   triangles, texture MB, heap MB, and pass/fail per check.
4. `npm test` green, campaign tests green, `check-campaign` green with 0
   console errors, screenshots viewed, protected file diff empty.
5. Licence rows and credit lines present for every new asset.

## 8. Sources

- `reviews/perf/perf-baseline.{json,md}` (High, Auto,
  Ultra; commit `4809ba9`).
- `reviews/perf/perf-london-high.{json,md}` (commit
  `71bc17e`).
- `reviews/london_rendering/perf-v005`, `perf-v006`,
  `perf-v007-photo-repeat`, `perf-v008-half-light-repeat`,
  `perf-v009-overhead-repeat`, `perf-atlas-smoke` (`.json` and `.md`).
- [OVERDRIVE_PERF_BASELINE.md](OVERDRIVE_PERF_BASELINE.md) (gate, load time,
  weak spots).
- [OVERDRIVE_CHARACTER_PIPELINE.md](OVERDRIVE_CHARACTER_PIPELINE.md) sections
  3.2 and 11.5 (character budgets and scratch frame rates).
- M2-T5 completion report (Elias in-game paired stage sample, 65,194 tris,
  9 draw calls).
- [OVERDRIVE_ART_BIBLE.md](OVERDRIVE_ART_BIBLE.md) section 9.
- [OVERDRIVE_LONDON_RENDERING.md](OVERDRIVE_LONDON_RENDERING.md) sections 0,
  1, 3 and 5.
- Source read: `game/src/renderer.js`, `light.js`, `city.js`,
  `london-surface.js`, `london-pack.js`, `campaign/characters.js`,
  `campaign/stage.js`; `public/london/v001/manifest.json`;
  `assets/london/v006/models/` and `characters/elias.glb` headers.
