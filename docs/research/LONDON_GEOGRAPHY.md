# London geography and reconstruction research

Question: how does Project Overdrive turn a real city into a short racing loop
that still reads as London?

## 1. Problem

**[Desk research]** A real city cannot be reproduced at 1:1 scale inside a
3-lap race that must last 2 to 4 minutes. The game design states that maps are
condensed, not 1:1, and that a real London block is too long for a 6-minute
mission ([GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md), section 7.3).
The game also needs landmarks that a player can recognise, a road width and
corner geometry that the car can hold at race pace, and a route that passes every
Chapter 1 story place.

The map must be a route, not an open city: the design document lists "An open
world with free roaming between missions" as out of scope, and the migration plan
records "No open city grid"
([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
sections 4.1 and 4.2). See [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md),
D-03.

## 2. Options compared

| Option | What it gives | Cost and risk | Licence | Use in Overdrive |
| --- | --- | --- | --- | --- |
| Real road and footprint data at 1:1 | Real street pattern, real building footprints | Huge area, long races, dense junctions, data pipeline, ODbL share-alike duties | OSM: ODbL 1.0 [S25] | Not used for runtime geometry. Courtesy note only on v006 landmarks |
| Condensed fictional loop with real landmark identities | Short lap, story places on one route, controlled road geometry | Needs authored waypoints, kits, gaps and landmarks. Not a map of real London | Project own work | Chosen |
| Generic "London-style" district without specific landmarks | Cheapest | Weak sense of place; no recognisable silhouette; fails the story places | Project own work | Rejected as the only approach; used as a fallback for far chunks (grey box) |

Sources in the table: OpenStreetMap copyright and ODbL page
<https://www.openstreetmap.org/copyright> [S25]; OpenStreetMap
<https://www.openstreetmap.org/> [S24].

**[Desk research]** Other open datasets could supply footprints, roads or
terrain if the project later wants a different map: Overture Maps
transportation (ODbL) [S29], Microsoft Global ML Building Footprints
(CDLA-Permissive-2.0) [S31], and Ordnance Survey OS Open Roads, OS Terrain 50
and OS Open Map Local (Open Government Licence v3.0) [S34][S35][S36][S37]. They
were compared in [CITY_RECONSTRUCTION.md](CITY_RECONSTRUCTION.md); none is
imported into the public London map.

**[Verified conclusion]** The only third-party city geometry in the public
runtime is the converted AccuCities TQ3280 NE sample: two GLBs under CC BY-SA
4.0, placed 120-180 m outside the road loop as mid-range and background blocks
([`game/public/london/accucities/README.txt`](../../game/public/london/accucities/README.txt);
[ASSET_LICENSING.md](ASSET_LICENSING.md)). It is background scenery, not survey
geometry for the route.

## 3. The chosen geography

**[Verified conclusion]** The London loop is defined in
[`game/src/maps/london.js`](../../game/src/maps/london.js):

- Closed loop, `LENGTH = 3300` m, `STAGE = 550` m, `CHUNK = 80` m, 6 sectors of
  550 m, 42 chunks (chunk 41 is 20 m).
- Start and finish at The Half Light (`finishName = 'The Half Light'`).
- Six sectors: Half Light (0 m), Westminster (550 m), South Bank (1,100 m),
  Tower Bridge and the City (1,650 m), Docklands (2,200 m), Camden return
  (2,750 m).
- 32 hand-set waypoints are joined with a centripetal Catmull-Rom spline,
  sampled 240 times per segment, resampled at 1 m and scaled to exactly 3,300 m.
- A periodic elevation formula gives `Y = 20 + 6*sin(d) + 2.5*sin(2d + 0.7)` m,
  with a stated maximum grade of 2.04%.
- The city ground has 10 lateral cuts: road camber, a 0.2 m kerb stone, a 4.2 m
  pavement at +0.12 m, and a flat yard to 60 m. Three kerb drops exist at the
  garage mews, the side-street mouth and the impound gate.

**[Completed experiment]** On 2027-01-01 the loop survey was run from the public
tree and re-run on 2027-01-02 on public head `9218162` with the same result
(E-01). Command:

```sh
cd game
node --input-type=module -e "globalThis.__stradaMap='london'; const L=await import('./src/maps/london.js'); console.log(JSON.stringify(L.survey(),null,2));"
```

Recorded result: `length` 3300, `raw` 3300, `chunks` 42, `closureMeters` 0,
`closureHeading` 0, `minRadius` 28.596 m at `d` 3293 m, `maxGrade` 0.020408
(2.04%), `sectors` 6, `stage` 550. The same limits are asserted by
[`game/tests/london-map.test.js`](../../game/tests/london-map.test.js):
length 3,300 m, closure under 1e-9 m and 1e-9 rad, minimum radius at least
25 m, maximum grade at most 0.03.

**[Desk research]** The track design gives the reason for the 3,300 m length: a
3-lap race at about 140-158 km/h must land in the 2-4 minute window of
[MISSION_DESIGN.md](../../MISSION_DESIGN.md), with a target hero lap of
1:15-1:25 ([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md),
sections 2.1 and 2.4). That lap target is a design target, not a measured result.
No scripted hero-car lap time is recorded in the public tree.

## 4. Story places and landmarks

**[Desk research]** The design places every Chapter 1 story place on one lap
([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section
2.3): The Half Light at d = 0; Daniel's garage at about 250 m; the police impound
gate at about 480 m; Camden at about 550 m; Westminster and Parliament at about
960-1,100 m; South Bank and a planned London Eye silhouette at about
1,140-1,440 m; Tower Bridge at about 1,650-1,770 m; the City at 1,770-2,200 m;
the old film set at 2,220-2,370 m; the rail yard and docks at 2,370-2,630 m;
Canary Wharf and the underground service road at 2,630-2,830 m; Adrian's yard
at about 2,870 m. The route is laid out in map data, not by survey.

**[Verified conclusion]** Two landmark LOD chains are in the public runtime
(`game/public/london/v006/`): Elizabeth Tower at d = 1,140 m, lateral +19.8 m,
and Tower Bridge at d = 1,594 m, lateral 0 m, compressed to 244 m on import
([`game/src/london-landmarks.js`](../../game/src/london-landmarks.js);
[`game/public/london/v006/README.md`](../../game/public/london/v006/README.md)).
They derive from 3DMR models 117 and 122 by ysimonx (CC0 1.0) and ambientCG
textures (CC0 1.0) [S60][S61][S55][S54]. A water and quay patch covers the bridge
gap (`riverPatches` in
[`game/src/maps/london.js`](../../game/src/maps/london.js); rendered by
[`game/src/london-river.js`](../../game/src/london-river.js)).

**[Desk research]** The London Eye silhouette is listed in the art direction and
track design but is not built in the public tree
([README.md](../../README.md); [OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 3.1).

## 5. Real London references and limits

**[Desk research]** London's real geography is much larger than the loop. The
Wikipedia geography article and the Greater London Authority's London Datastore
are reference starting points [S39][S38]. The Department for Transport publishes
Great Britain road length statistics [S50]. These sources are context, not data
inputs to the loop.

**[Desk research]** The public project record does not claim a survey-accurate
reconstruction:

- The map is "a fictional, compressed London", not real London geography
  ([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section
  2.1).
- The road geometry is a spline, not OSM or OS road centre-lines.
- The v006 credits carry a courtesy note for OpenStreetMap footprint data
  (ODbL), but no OSM-derived geometry is loaded by the public London runtime
  ([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 2).
- The districts use invented building counts, storey ranges and facade tones.
- **The project rule is that the game is not open world**: a city street grid
  with free turns is not supported. Each race or mission needs its own route
  ([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
  section 4).

**[Desk research] Left-hand traffic is unverified in this snapshot.** The track
design records a decision that traffic drives on the left, UK rules
([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section 0,
item 5). The base traffic code uses a lane side and a signed direction
([`game/src/traffic.js`](../../game/src/traffic.js)); a search of that file and
the London modules on 2027-01-02 found no `CITY` lane-side switch. Do not report
UK lane behaviour as working until it has a test and a playtest.

## 6. Decision

**[Verified conclusion]** Build London as a condensed, fictional, closed
3,300 m loop with authored waypoints, real landmark identities where a cleared
asset exists, and story places placed along the route. Do not import a real road
network or build an open city grid. Record the decision in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-03 and D-04.

Implementation links:

- Map data: [`game/src/maps/london.js`](../../game/src/maps/london.js) (added in
  public commit `da8aaa4`, updated in `6e2899e`).
- Map switch: [`game/src/maps/index.js`](../../game/src/maps/index.js).
- Map delegation: [`game/src/route.js`](../../game/src/route.js).
- Loop test: [`game/tests/london-map.test.js`](../../game/tests/london-map.test.js)
  and [`game/tests/london-default.test.js`](../../game/tests/london-default.test.js).
- Track design:
  [`docs/pipeline/OVERDRIVE_LONDON_TRACK.md`](../pipeline/OVERDRIVE_LONDON_TRACK.md)
  (public commit `da8aaa4`).
- Landmarks: [`game/src/london-landmarks.js`](../../game/src/london-landmarks.js)
  (public commit `6e2899e`) and
  [`game/public/london/v006/README.md`](../../game/public/london/v006/README.md).

## 7. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S25 | OpenStreetMap copyright and licence | OpenStreetMap Foundation | <https://www.openstreetmap.org/copyright> | ODbL 1.0 |
| S24 | OpenStreetMap | OpenStreetMap Foundation | <https://www.openstreetmap.org/> | ODbL 1.0 |
| S29 | Transportation Guide | Overture Maps Foundation | <https://docs.overturemaps.org/guides/transportation/> | ODbL (transportation theme) |
| S31 | Global ML Building Footprints | Microsoft | <https://github.com/microsoft/GlobalMLBuildingFootprints> | CDLA-Permissive-2.0 |
| S34 | OS Open Roads | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-roads> | OGL v3.0 |
| S35 | OS Terrain 50 | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-terrain-50> | OGL v3.0 |
| S36 | OS Open Map Local | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-map-local> | OGL v3.0 |
| S37 | Open Government Licence v3.0 | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/> | OGL v3.0 terms |
| S38 | London Datastore | Greater London Authority | <https://data.london.gov.uk/> | Mixed; check each dataset |
| S39 | Geography of London | Wikipedia | <https://en.wikipedia.org/wiki/Geography_of_London> | CC BY-SA 4.0; reference only |
| S50 | Road length statistics | UK Department for Transport | <https://www.gov.uk/government/statistical-data-sets/road-length-statistics-rdl> | OGL v3.0 unless stated |
| S54 | Poly Haven licence | Poly Haven | <https://polyhaven.com/license> | CC0 1.0 |
| S55 | ambientCG licence | ambientCG | <https://ambientcg.com/license> | CC0 1.0 |
| S56 | Asphalt 03 | Poly Haven | <https://polyhaven.com/a/asphalt_03> | CC0 1.0 |
| S57 | Brick Pavement 04 | Poly Haven | <https://polyhaven.com/a/brick_pavement_04> | CC0 1.0 |
| S60 | 3DMR model 117 (Elizabeth Tower) | ysimonx / 3DMR | <https://3dmr.eu/model/117> | CC0 1.0 |
| S61 | 3DMR model 122 (Tower Bridge) | ysimonx / 3DMR | <https://3dmr.eu/model/122> | CC0 1.0 |
