# Road generation research

Question: what road geometry should a route-based racing game use, and where do
junctions, road networks and procedural streets fit?

## 1. Problem

**[Desk research]** Project Overdrive races on a ribbon road sampled along a
route axis. The road must give:

- a closed or point-to-point route with exact length and chunk boundaries;
- a drivable surface that matches the car's suspension and tyre model;
- curvature and grade that a hero car can hold at race pace;
- a lateral cross-section that a city can sit on (kerbs, pavement, yard);
- road geometry that the renderer can draw in 80 m chunks inside the frame
  budget.

The design also needed to know whether a real road graph (OSM, Overture,
OpenDRIVE-style links) or procedural street growth should replace the ribbon.
The game is not open world: each race needs its own route
([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
section 4; [GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md), section 5).
See [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-03.

## 2. Options compared

| Option | How it works | Strengths | Limits | Licence / terms | Outcome |
| --- | --- | --- | --- | --- | --- |
| Arc-length route spline, ribbon mesh | Waypoints to a spline, resampled at 1 m; a lateral cross-section extruded every 2 m | Exact length, closure, radius and grade; one route axis for physics, traffic, camera, ground and city placement; low draw cost; easy tests | No branches, no junctions, no turn choice; needs hand-authored waypoints | Project own work | Chosen. Used by Passo Sera and London |
| Real road graph from OSM / Overture | Download road centrelines and build a graph; use for layout or direct import | Real street pattern; reusable tooling such as OSMnx | Needs graph parsing, junction geometry, turn rules, pathfinding, much more road area and chunks; data licence duties | OSM and Overture transportation: ODbL 1.0 | Not chosen for the playable route |
| Procedural street growth | Grow streets and lots from grammar or L-system rules (Parish and Müller; CityEngine) | Large, varied cities from few rules | Generic results unless heavily art-directed; no racing-line control; complex junction meshes | Research paper; CityEngine commercial | Rejected for racing geometry; possible future city filler |
| Heightfield road carving | Cut the road into a terrain mesh | Natural terrain transition | Does not fit the base ribbon renderer or the 80 m road packet model; wheel contact less exact | Project own work | Rejected |

Sources: OpenStreetMap [S24], OSM copyright [S25], OSM Wiki `Key:highway`
[S26], Overture transportation guide [S29] (ODbL), OSMnx paper [S46] and
documentation [S47], Parish and Müller [S44], CityEngine [S43], Blender manual
[S48], and the UK Department for Transport road length statistics [S50] as
context for real network scale.

## 3. The STRADA base road model

**[Desk research]** The base map is Passo Sera, 24,000 m, `STAGE = 4000`,
`CHUNK = 80`, 300 chunks, 6 sectors, 10 tunnels, 11 bridges, 10 towns, 2 creeks,
17 forests and 33 lateral cuts. It has no junctions, side roads or crossings. The
road mesh is one ribbon per 80 m chunk: 7 lateral vertices at l = -4.585,
-3.96, -2.36, 0, 2.36, 3.96, 4.585 m, one row every 2 m along d, 41 rows x 7 =
287 vertices and 480 triangles per chunk. The road surface uses
`altitude(d) + bank(d) * l - 0.00117 * l^2` for camber
([STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md), sections
1.1 and 1.9; [OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 2). The base road has a kerb ribbon on the right side only
([STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md), section
"city cost").

**[Desk research]** The route API in `game/src/route.js` is the single source
for distance, heading, grade, bank, curve, altitude, chunk addressing and
wrapping. The map packs in `game/src/maps/` export the same API. The base map
profile is guarded by
[`game/tests/london-default.test.js`](../../game/tests/london-default.test.js),
which asserts that the default map keeps the Passo Sera profile unchanged.

## 4. The London road model

**[Verified conclusion]** London keeps the same 80 m chunk and ribbon system
with a new map profile in
[`game/src/maps/london.js`](../../game/src/maps/london.js):

- `LENGTH = 3300`, `STAGE = 550`, `CHUNK = 80`, 42 chunks (chunk 41 is 20 m).
- A closed loop built from 32 waypoints. Each waypoint segment uses a
  centripetal Catmull-Rom curve with 240 samples, resampled at 1 m and scaled to
  exactly 3,300 m.
- A periodic elevation curve `Y = 20 + 6*sin(d) + 2.5*sin(2d + 0.7)`.
- Ten lateral ground offsets: `[4.585, 4.605, 4.785, 6.0, 7.5, 9.0, 12, 20, 40, 60]`.
  Road camber runs to the 0.2 m kerb stone at 4.585-4.785 m, then a 4.2 m
  pavement at +0.12 m, then a flat yard to 60 m. Three kerb drops exist at the
  garage mews `[246, 254, -1]`, the impound gate `[474, 482, 1]` and the
  side-street mouth `[404, 416, 1]`.
- A river gap runs from d = 1,552 to 1,635 m (water 1,558-1,636 m) under Tower
  Bridge, with the road carried across as a bridge; the ground mesh and v007
  blocks skip the gap.

The road mesh itself is built by
[`game/src/road.js`](../../game/src/road.js) using the map's `cuts` and
`kerbDrops`. The city ground shader is in
[`game/src/london-surface.js`](../../game/src/london-surface.js). Street
geometry (kerbs, pavement, lane paint, drain covers, wear and puddles) is part of
the road shader, not separate geometry
([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 2).

**[Completed experiment]** Loop survey run on 2027-01-01 and re-run on
2027-01-02 on public head `9218162`, from `game/`, with the same result (E-01):

```sh
node --input-type=module -e "globalThis.__stradaMap='london'; const L=await import('./src/maps/london.js'); console.log(JSON.stringify(L.survey(),null,2));"
```

Recorded: length 3,300 m, raw 3,300 m, chunks 42, closure error 0 m and 0 rad,
minimum radius 28.596 m at d = 3,293 m, maximum grade 2.041%, 6 sectors,
stage 550. Limits from
[`game/tests/london-map.test.js`](../../game/tests/london-map.test.js):
length must be 3,300 m; closure under 1e-9 m and 1e-9 rad; minimum radius at
least 25 m; maximum grade at most 0.03.

**[Planned experiment, P-03]** Measure a scripted hero-car lap of the London loop
with the intended car. Record the lap time, average speed, top speed, off-track
events and frame times. Pass condition recorded in the track design: lap time
1:15.00-1:25.00 ([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md),
section 2.4). No such result exists in the public tree, so do not report a
London lap time.

**[Verified conclusion]** The public snapshot has no drivable junction or side
road: the loop is one continuous route, and the kerb drops are ground-profile
cuts only. OSM road graphs were not imported. Side-street mouths are visual
openings in the kerb and building row.

## 5. Junction research

**[Desk research]** A junction-capable road system would need, at minimum:

- a link-and-node graph with lane counts, one-way rules and turn restrictions;
- junction polygon generation and kerb radii;
- a route planner that selects a path through the graph and maps it to one
  arc-length axis;
- traffic signal state machines and give-way logic;
- a physics path that can branch without a fixed guide axis.

Open data can supply the graph: OSM `highway=*` ways and nodes [S26], Overture
transportation segments and connectors [S29], or OS Open Roads link-and-node
network under OGL v3.0 [S34][S37]. OSMnx shows how to acquire, construct and
analyse such street networks [S46][S47]. Microsoft building footprints do not
supply roads [S31].

**[Hypothesis]** A future non-racing mission could use a junction graph for a
small authored block while keeping the racing route on an arc-length axis.
This is not tested and is not in the migration plan. The plan says "Each is a
linear route. No open city grid" and treats junctions as a new feature
([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
sections 4.1-4.2). Do not report junctions as supported.

## 6. Decision

**[Verified conclusion]** Keep the arc-length route spline and ribbon road.
Each race has its own route. Do not add a road graph, junction editor or open
city grid to the racing path. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-03 and D-04.

Implementation links:

- Route base: [`game/src/route.js`](../../game/src/route.js) (public commit
  `da8aaa4`).
- London profile: [`game/src/maps/london.js`](../../game/src/maps/london.js)
  (public commit `da8aaa4`, updated in `6e2899e`).
- Passo Sera profile: [`game/src/route.js`](../../game/src/route.js) (Passo Sera
  tables; London is bound in when `CITY` is true).
- Road mesh: [`game/src/road.js`](../../game/src/road.js) (public commit
  `da8aaa4`).
- City ground shader: [`game/src/london-surface.js`](../../game/src/london-surface.js)
  (public commit `6e2899e`).
- Tests: [`game/tests/london-map.test.js`](../../game/tests/london-map.test.js)
  and [`game/tests/london-default.test.js`](../../game/tests/london-default.test.js).
- Design: [OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md)
  (public commit `da8aaa4`) and
  [STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md).

## 7. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S24 | OpenStreetMap | OpenStreetMap Foundation | <https://www.openstreetmap.org/> | ODbL 1.0 |
| S25 | OpenStreetMap copyright and licence | OpenStreetMap Foundation | <https://www.openstreetmap.org/copyright> | ODbL 1.0 |
| S26 | Key:highway (OSM Wiki) | OpenStreetMap contributors | <https://wiki.openstreetmap.org/wiki/Key:highway> | Reference only |
| S29 | Transportation Guide (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/guides/transportation/> | ODbL |
| S31 | Global ML Building Footprints | Microsoft | <https://github.com/microsoft/GlobalMLBuildingFootprints> | CDLA-Permissive-2.0 |
| S34 | OS Open Roads | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-roads> | OGL v3.0 |
| S37 | Open Government Licence v3.0 | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/> | OGL v3.0 terms |
| S43 | ArcGIS CityEngine | Esri | <https://www.esri.com/en-us/arcgis/products/arcgis-cityengine/overview> | Commercial product |
| S44 | Procedural Modeling of Cities (SIGGRAPH 2001) | Yoav I. H. Parish, Pascal Müller (ETH Zürich) | <https://cgl.ethz.ch/Downloads/Publications/Papers/2001/p_Par01.pdf> | Paper; reference only |
| S46 | OSMnx (arXiv) | Geoff Boeing | <https://arxiv.org/abs/1704.00121> | Paper; reference only |
| S47 | OSMnx documentation | OSMnx project | <https://osmnx.readthedocs.io/> | Reference only |
| S48 | Blender Manual | Blender Foundation | <https://docs.blender.org/manual/en/latest/> | Reference only; Blender GPL |
| S50 | Road length statistics | UK Department for Transport | <https://www.gov.uk/government/statistical-data-sets/road-length-statistics-rdl> | OGL v3.0 unless stated |
