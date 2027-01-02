# Open-world streaming, LOD and partitioning research

Question: how should a route-based game manage draw distance, level of detail
and memory, given that it is not an open world?

## 1. Problem and definition

**[Verified conclusion]** Project Overdrive is not open world. The design
document lists "An open world with free roaming between missions" as out of
scope and says maps are condensed, not 1:1
([GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md), sections 5 and 7.3).
The migration plan records that each map is a linear route on an arc-length
axis, with "No open city grid"
([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
sections 4.1-4.2). See [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-03.

"Streaming" in this hub therefore means three narrower things:

1. selecting which 80 m route chunks and LOD bands are visible around the
   player;
2. switching LOD or hiding geometry for each render pass (main, mirror, cube
   probe, shadow);
3. building and releasing chunk resources within memory and frame budgets.

It does not mean a general open-world partitioner, a floating origin or free
roaming.

## 2. Options compared

| Option | Method | Strengths | Limits | Licence / terms | Outcome |
| --- | --- | --- | --- | --- | --- |
| Route-window chunking with per-pass LOD | Fixed 80 m chunks along the route; keep a distance window set by the quality preset; per-chunk LOD bands with hysteresis | Fits the route model; small change from the base engine; testable with simple data | Only works because there is one route axis; potted LOD popping if bands are wrong; no spatial queries off the route | Project own work | Chosen |
| Open-world world partition | Grid or volume cells streamed around any position, with cell loading and HLOD (for example Unreal World Partition) | Free movement, large worlds | Complex streaming, IO and collision management; unnecessary for a linear race; conflicts with the route-based design rule | Engine feature; reference only | Rejected for now |
| Load everything | Build and draw all chunks | Simplest | Memory and draw cost scale with map length; 24 km Passo Sera and dense London kits are too large to draw in full | Project own work | Rejected; public London still builds all 42 chunks at load but draws only the active window |
| Occlusion culling | Software quadtree or portal/occluder queries as in GPU Gems chapter 29 | Can skip hidden city geometry | Needs an occluder structure and CPU/GPU queries; city streets already hide much through walls and rows; not implemented in the base | Reference only | Not implemented; noted as a possible future gain |

Sources: Unreal World Partition documentation [S93]; GPU Gems chapter 29
[S94]; Three.js LOD documentation [S05]; Three.js disposal guide [S08];
Three.js "Optimize lots of objects" [S09]; Three.js WebGLRenderer docs [S03].

## 3. The base route stream

**[Desk research]** Passo Sera has 300 chunks of 80 m. The base renderer keeps
road chunks in a window set by the quality preset, builds packets on a worker,
draws a chunk when `offset < ahead` and `offset + 80 > -back`, and disposes
geometry when a chunk leaves the window
([STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md), sections
1.9 and 2.2; [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 1.1).

**[Verified conclusion]** The quality presets in
[`game/src/fidelity.js`](../../game/src/fidelity.js) set pixel scale, pixel cap,
mirror scale, probe size, sun-shadow atlas size, resolution cadence, and route
window `ahead` / `back` in metres:

| Preset | Scale | Pixel cap | Mirror | Probe | Air | Sun shadow | Density | Ahead | Back |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Auto | 0 | 2,100,000 | 0 | 256 | 0 | 0 | 0.87 | 930 m | 467 m |
| Low | 0.74 | 1,630,000 | 0.344 | 192 | 0.72 | 1280 | 0.68 | 774 m | 467 m |
| Medium | 0.935 | 2,350,000 | 0.487 | 256 | 0.935 | 1792 | 0.935 | 935 m | 467 m |
| High | 1 | 4,020,000 | 0.64 | 320 | 1 | 2304 | 1.0 | 1088 m | 549 m |
| X-High | 1.067 | 5,120,000 | 0.763 | 384 | 1.14 | 3072 | 1.18 | 1250 m | 625 m |
| Ultra | 1.17 | 6,720,000 | 0.875 | 512 | 1.28 | 3840 | 1.38 | 1410 m | 709 m |

Values of 0 in the Auto row are placeholders resolved at runtime (for example
mirror scale and effect sizes).

**[Verified conclusion]** Adaptive resolution changes pixel density only. The
comment at the top of `game/src/fidelity.js` states that world-space budgets do
not change with frame time ("the view of a hillside must not change when the GPU
gets busy"). High and Ultra both show the full window; only resolution and
effect targets differ.

## 4. The London implementation

**[Verified conclusion]** `CityWorld` in
[`game/src/city.js`](../../game/src/city.js) builds all 42 chunks in its
constructor at load time. The renderer then calls
`city.visible(pass, camera, d, back, ahead)` each pass, which sets visibility and
LOD per chunk and per pass; chunks outside the window are hidden, not disposed.
This is a visible-window system with a one-time load, not an on-demand stream.

**[Verified conclusion]** LOD bands in `game/src/city.js`:

- LOD0 below 120 m: full walls, roof, cornice and gable windows; front and gable
  windows on built kits.
- LOD1 from 120 m to 350 m: front windows only.
- LOD2 from 350 m to 900 m: mass and roof in one masonry family.
- Hysteresis: enter LOD1 at 120 m, return to LOD0 at 113.5 m; enter LOD2 at
  350 m, return to LOD1 at 340 m.
- Skyline: drawn beyond 900 m in the main pass and in the probe.

**[Verified conclusion]** Pass-specific rules in `game/src/city.js` and
[`game/src/london-landmarks.js`](../../game/src/london-landmarks.js):

| Pass | LOD rule | Distance / notes |
| --- | --- | --- |
| Main (pass 0) | One LOD per chunk (LOD0 / LOD1 / LOD2) plus skyline | LOD2 out to 900 m; window from preset |
| Mirror (pass 1) | LOD1 only | Up to 267 m; no LOD0, no LOD2, no skyline |
| Cube probe (pass 2) | LOD2 only plus skyline | 640 m ahead / 280 m back |
| Sun shadow (pass 3) | LOD0 masonry and trim only | 110 x 66 x 238 m orthographic sun box |

Landmarks follow the same bands: LOD0 under 120 m, LOD1 120-350 m, LOD2
350-900 m, hysteresis at 113.5 m and 340 m; mirror LOD1 at 267 m; probe LOD2
640 m ahead / 280 m back; shadow LOD0 only
([`game/src/london-landmarks.js`](../../game/src/london-landmarks.js);
[`game/public/london/v006/README.md`](../../game/public/london/v006/README.md)).
Street props (v004) and street-life props (v011) use LOD0 near and LOD1 in the
main pass only: v004 LOD1 up to 150 m, v011 LOD1 up to 180 m. Both are excluded
from the mirror, probe and shadow passes (`game/src/city.js`). v009b interior
rooms use room LOD0 up to 18 m and room LOD1 up to 45 m, then drop past 45 m and
restore the v009 overlay. District night lights draw in the main pass at LOD0
and LOD1 only.

**[Verified conclusion]** The v007 building loader builds chunks 15-41 as three
LOD buckets: LOD0 has four material families, LOD1 has four material families,
and LOD2 is one merged masonry silhouette per chunk
([`game/src/london-buildings.js`](../../game/src/london-buildings.js)). The
same runtime merges procedural street architecture
([`game/src/london-architecture.js`](../../game/src/london-architecture.js))
and v009 street detail into those families, keeps v009b room states inside the
existing draws, and mounts the two AccuCities GLBs on layer 0 (main pass only,
no LOD chain). This keeps the draw calls per chunk per pass inside the design
limit of 6, against a target of at most 4
([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 1.3).

## 5. Budgets and limits

**[Desk research]** Design budgets in
[OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 1.3:

- 42 chunks of 80 m, no gap or overlap.
- Scatter records per chunk: 4,000 typical, 5,000 cap (Passo Sera keeps 3,600).
- Building triangles per chunk: LOD0 30-60k, LOD1 about 6k, LOD2 at most 500,
  skyline 60k total; LOD0 hard cap 80k per chunk.
- Building draws per chunk per pass: target at most 4, cap 6.
- LOD bands: LOD0 under 120 m, LOD1 120-350 m, LOD2 350-900 m, skyline above
  900 m.

**[Verified conclusion]** Limits of this design:

- No general occlusion culling is recorded in the implementation. Three.js
  frustum culling applies to normal meshes, but the chunk system hides geometry
  by distance window and pass rules, not by a visibility query.
  `game/src/city.js` disables automatic matrix updates after construction and
  manages visibility itself.
- No floating origin is needed because the loop is 3.3 km around a fixed world
  origin. Numerical precision at 3.3 km is not a recorded problem.
- London builds every chunk and texture at load. Load time and memory for the
  public tree were not measured for this hub; only pipeline-recorded runs exist
  (see [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md)).
- The public snapshot does not implement worker streaming for London chunks.
  The pipeline note describes worker packets for buildings; the public code in
  `game/src/city.js` builds chunks synchronously in the constructor. Treat the
  worker path as not present in this snapshot.

## 6. Tests and open questions

**[Completed experiment, recorded in project docs]** A London look and
performance probe was run on the working tree at game commit marker `c2d3a07`.
It reported 59.8-60.0 fps across 10 High cells, 9 of 10 cells with zero frames
over 33 ms, and a Half Light cell with 537k median / 883k max triangles, 194 /
247 draw calls, 284.46 MB textures and 171.91 MB heap. These numbers belong to
that commit and working tree, not to the public snapshot
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 8.4;
[PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md), E-08). A later district
rollout preview (E-18) reported city drawables 665, kit draws 225, street-life
meshes 80 and street-life triangles 209,308 on a production preview (day, dusk
and night); it is also not a public-snapshot measurement
([OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 10). On the public tree, `npm test` runs 85 files and 550 tests, all
pass (E-19, 2027-01-02).

**[Hypothesis]** Occlusion culling or a smaller shadow LOD budget may help dense
City chunks on integrated GPUs. Not measured; keep it as a hypothesis.

**[Planned experiment, P-04]** Record the public London load time, JS heap,
texture memory, draw calls and triangles per pass on one machine. Exact method
and fields are in [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md), P-01
to P-03. Do not quote a performance win for culling or streaming until such a
run exists.

## 7. Decision

**[Verified conclusion]** Use the 80 m route window, three LOD bands with
hysteresis, per-pass LOD rules and the fidelity presets. Do not build an
open-world partitioner or a free-roam city; the game is not open world. Keep
adaptive resolution limited to pixel density. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-03 and D-06.

Implementation links:

- LOD and chunk visibility:
  [`game/src/city.js`](../../game/src/city.js) (public commits `da8aaa4`,
  `6e2899e`).
- Presets: [`game/src/fidelity.js`](../../game/src/fidelity.js) (public commit
  `da8aaa4`).
- Passes and layer masks:
  [`game/src/renderer.js`](../../game/src/renderer.js) (public commit
  `da8aaa4`).
- Landmark LODs:
  [`game/src/london-landmarks.js`](../../game/src/london-landmarks.js) (public
  commit `6e2899e`).
- Building LOD merge:
  [`game/src/london-buildings.js`](../../game/src/london-buildings.js) (public
  commit `6e2899e`; v009, AccuCities and architecture updates in `c776e3e` and
  `b479c97`).
- Street architecture:
  [`game/src/london-architecture.js`](../../game/src/london-architecture.js)
  (public commit `c776e3e`).
- Interior rooms and street life:
  [`game/src/london-interiors.js`](../../game/src/london-interiors.js) and
  [`game/src/london-streetlife.js`](../../game/src/london-streetlife.js)
  (public commit `b479c97`; district rollout `9c87b81`).
- Design:
  [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md)
  (public commit `da8aaa4`) and
  [STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md).

## 8. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S03 | WebGLRenderer (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/renderers/WebGLRenderer> | Reference only |
| S05 | LOD (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/objects/LOD> | Reference only |
| S08 | How to dispose of objects | Three.js authors | <https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects> | Reference only |
| S09 | Optimize lots of objects | Three.js authors | <https://threejs.org/manual/#en/optimize-lots-of-objects> | Reference only |
| S93 | World Partition in Unreal Engine | Epic Games | <https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine> | Reference only |
| S94 | GPU Gems, Chapter 29: Efficient Occlusion Culling | NVIDIA | <https://developer.nvidia.com/gpugems/gpugems/part-v-performance-and-practicalities/chapter-29-efficient-occlusion-culling> | Reference only |
