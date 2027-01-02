# City reconstruction research

Question: how should Project Overdrive build a dense city that is legal to
publish, cheap to draw and recognisably London?

## 1. Problem

**[Desk research]** A city street needs many buildings and props per 80 m chunk.
The base STRADA environment has one procedural mountain road and an Italian
village kit, no city ground mode and no building LOD system
([STRADA_WEB_ENVIRONMENT.md](../pipeline/STRADA_WEB_ENVIRONMENT.md), sections
0 and 4). The city must also be built inside a frame budget of 60 fps at High on
the target laptop and inside a licence budget of £0
([OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), section 9;
[OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md), section
1).

The geometry must fit the existing renderer contract: four merged material
families per chunk (`masonry`, `trim`, `glass`, `glow`), three LODs, and no new
runtime material per building
([OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md),
section 1).

## 2. Options compared

| Option | Method | Strength | Limit | Licence / terms | Outcome |
| --- | --- | --- | --- | --- | --- |
| Real open geodata | Import footprints, roads or terrain from OSM, Overture, OS or Microsoft building footprints | Real street pattern and real footprints | Needs decimation, roof extrusion, textures, LODs, licence duties, and a much bigger map than the 3.3 km loop. Not point-of-interest accurate | OSM: ODbL 1.0; Overture transportation: ODbL; Microsoft: CDLA-Permissive-2.0; OS OpenData: OGL v3.0 | Not imported. Compared and kept as future input |
| Procedural city generation | L-system road growth and lot subdivision (Parish and Müller, CityEngine), or parcel/building rules | Large cities from few inputs, reproducible | Tends to produce a generic city; street identity and story places need hand authoring; integration cost into a route-based game | CityEngine is commercial; the research paper is reference only | Paris/Italy may reuse the idea. London uses authored blocks |
| Hand-built modular kits in Blender | Author kits, export GLB, pack into LDN1 binary pages | Exact story control, low polycounts, clean licences, matches the 4-family contract | Manual labour; no automatic city coverage; needs placement tables | Project own work; CC0/CC BY where sourced | Chosen |
| Commercial scanned city assets | Buy or use a free scanned sample (AccuCities TQ3280) | High detail quickly, low authoring cost | Paid assets break the £0 rule; CC BY-SA 4.0 share-alike applies to adaptations; raw source cannot be shared | Fab EULA; AccuCities free sample under CC BY-SA 4.0 [S99][S101] | Paid assets rejected. Two converted AccuCities GLBs are included as mid/background only, outside the loop, under CC BY-SA 4.0 |

Sources for the table:

- OpenStreetMap and its copyright page [S24][S25].
- Overture Maps transportation guide (ODbL) [S29] and attribution page [S28].
- Microsoft Global ML Building Footprints (CDLA-Permissive-2.0) [S31] and the
  CDLA Permissive 2.0 terms [S30].
- Ordnance Survey OS Open Roads, OS Terrain 50, OS Open Map Local and OS Data
  Hub [S34][S35][S36][S32], under Open Government Licence v3.0 [S37].
- Parish and Müller, "Procedural Modeling of Cities" (SIGGRAPH 2001) [S44], and
  the SIGGRAPH history entry [S45].
- Esri ArcGIS CityEngine [S43].
- Blender manual [S48] and glTF 2.0 exporter manual [S49].
- CityJSON [S40], OGC CityGML [S41] and 3D Tiles [S42] as open city/3D exchange
  formats that were reviewed as possible pipelines.
- AccuCities [S85][S99], CC BY-SA 4.0 [S101] and Fab EULA [S76].

## 3. What was actually built

**[Verified conclusion]** The public London assets, all in `game/public/london/`:

| Kit | Contents | Measured by project record | Licence | Loaded in the public snapshot? |
| --- | --- | --- | --- | --- |
| v001 slice pack | Half Light bar front, terraces, street furniture, road paint, Parliament frontage, skyline; chunks 0-14 plus skyline | 33.3 MB; worst chunk 44,381 LOD0 tris; 15 real chunks of 42 | Project original | Yes, `london-pack.js` |
| v004 street props | 12 variants, 24 GLBs, LOD0 and LOD1 | 3,148 / 1,520 tris total | Project original | Yes, `london-props.js` |
| v005 shop glow | 13 pieces, 26 GLBs, 3 atlases | 1,382 / 496 tris total | Project original | Yes, `london-shops.js` |
| v006 landmarks | Elizabeth Tower and Tower Bridge, LOD0-LOD2, 6 `.bin` meshes, atlases | Two landmarks; Tower Bridge compressed to 244 m | 3DMR CC0 + ambientCG CC0 | Yes, `london-landmarks.js` |
| v007 buildings | 11 variants, 22 GLBs, LOD0 and LOD1 | 37,218 / 4,382 tris total | Project original | Yes, `london-buildings.js` |
| v008 facade pages | Albedo, normal and roughness pages, 6 tiles x 3 maps at 1,024 px, packed into three 2048 x 1024 runtime pages | 18 source tiles; 3 runtime PNGs | Project original | Yes, through `london-buildings.js` |
| v009 street detail | 14 variants, 28 GLBs, LOD0 and LOD1; geometry only | 9,395 / 1,206 tris total | Project original | Yes, read by `london-buildings.js` |
| v009b interiors | 7 shallow shop rooms, 14 GLBs, LOD0 and LOD1 | 1,456 / 70 tris; 152 rooms in placement plan (144 live after the gap filter) | Project original | Yes, `london-interiors.js` |
| v011 street life | Phone booths, pillar boxes, cafe sets, planters, bollards, bus stops; one JSON kit (`streetlife-kit.json`, 310,489 B) | 80 merged meshes (LOD0 and LOD1 per built street chunk); 214,008 tris before the district rollout, 209,308 after | Project original | Yes, `london-streetlife.js` |
| accucities district blocks | Two converted AccuCities TQ3280 NE GLBs (mid 32,181 tris, far 7,151 tris) | About 5.5 MB; placed 120-180 m outside the road loop | CC BY-SA 4.0 (not MIT) | Yes, `london-accucities.js`, mounted by `london-buildings.js` |

Sources: [ARCHITECTURE.md](../../ARCHITECTURE.md); kit READMEs
([v006](../../game/public/london/v006/README.md),
[v007](../../game/public/london/v007/README.md),
[v008](../../game/public/london/v008/README.md),
[v009](../../game/public/london/v009/README.md),
[v009b](../../game/public/london/v009b_interiors/README.md),
[accucities](../../game/public/london/accucities/README.txt));
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md);
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md).

**[Verified conclusion]** The runtime path is in
[`game/src/london-buildings.js`](../../game/src/london-buildings.js). It reads
`building-kit.json` and `placements.json`, removes blocks that fall inside a
river gap, fills a plan gap with existing v007 assets, and merges each chunk into
LOD0/LOD1/LOD2 geometry in the four existing families. It loads the v008 pages
as albedo (sRGB), normal (raw) and roughness (raw), and passes them to the
surface shader through `londonV008*` uniforms in
[`game/src/london-surface.js`](../../game/src/london-surface.js).
[`game/src/london-pack.js`](../../game/src/london-pack.js) decodes the LDN1
binary pack (header `LDN1`, version 1, 48-byte header, 104-byte directory
entries, quantised positions and normals, family ids 0-3).

**[Verified conclusion]** The same loader also reads the v009 detail kit and
placements, loads the two AccuCities GLBs through
[`game/src/london-accucities.js`](../../game/src/london-accucities.js), and
merges procedural street architecture from
[`game/src/london-architecture.js`](../../game/src/london-architecture.js) into
the same families. [`game/src/london-interiors.js`](../../game/src/london-interiors.js)
adds v009b room LOD0/LOD1 states inside the existing four family draws. In
[`game/src/london-streetlife.js`](../../game/src/london-streetlife.js), the
v011 kit builds one merged vertex-colour LOD0/LOD1 mesh per built street chunk.

**[Verified conclusion]** The grey-box generator in
[`game/src/city.js`](../../game/src/city.js) still builds all 42 chunks. Where a
real kit covers a chunk, kit geometry replaces the grey box; where no kit exists
(for example the City tunnel mouth and the loop seam), the grey box stays
([`game/src/london-buildings.js`](../../game/src/london-buildings.js);
[OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
section 1.1).

## 4. What was tested and what was not

**[Completed experiment, recorded in project docs]** Source-file checks on
staged CC0 assets: Blender 5.3.1 headless loaded Poly Haven models and maps
(including `rollershutter_window_01`, 3 mesh objects / 1,110 triangles, asphalt
2048 x 2048, HDRI 2048 x 1024). This was a file-load check only; atlas packing,
Three.js rendering and placement were not tested
([OVERDRIVE_LONDON_FREE_ASSETS.md](../pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md),
last section).

**[Completed experiment, recorded in project docs]** Building kit v007 was
checked with `verify_glb.py` (exit 0; LOD bounds within 0.15 m on rooflines) and
a Cycles contact sheet, according to the project record
([OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
section 2). The public tree does not include the Blender source or verification
script, so the check cannot be repeated here.

**[Completed experiment, recorded in project docs]** London test suite run on
the working tree: 502 tests, 502 pass, so the kit tests (including
`london-pack.test.js` and `london-map.test.js`) passed on that tree
([OVERDRIVE_LOOK_AUDIT.md](../pipeline/OVERDRIVE_LOOK_AUDIT.md), section 8.4).
That 502-test run belongs to the working tree at Step 2. On the public tree,
`npm test` runs 85 files and 550 tests from a clean clone: 550 pass, 0 fail,
0 skipped (E-19, 2027-01-02; [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md)).

**[Verified conclusion]** The only third-party city geometry in the public
runtime is the converted AccuCities TQ3280 NE sample: two GLBs (mid 32,181
tris, far 7,151 tris) placed 120-180 m outside the road loop as mid-range and
background blocks, under CC BY-SA 4.0
([`game/src/london-accucities.js`](../../game/src/london-accucities.js);
[game/public/london/accucities/README.txt](../../game/public/london/accucities/README.txt)).
The Poly Haven candidates (asphalt, brick pavement, roller shutter, night HDRI)
are staged source references only and are not in the public tree
([OVERDRIVE_LONDON_FREE_ASSETS.md](../pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md);
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3).

## 5. Why open geodata was not used for the loop

**[Desk research]** Open geodata is a strong option for a larger, later city,
but it does not solve four problems for this slice:

1. **Scale.** The loop is 3.3 km by design. A real district would add junctions
   and streets the route model cannot turn into
   ([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
   section 4).
2. **Geometry budget.** The renderer merges buildings into four families per
   80 m chunk with an 80k LOD0 triangle cap per chunk. Raw footprints need roof
   extrusion, facade UVs, LODs and atlas packing before they fit
   ([OVERDRIVE_LONDON_RENDERING.md](../pipeline/OVERDRIVE_LONDON_RENDERING.md),
   sections 1.4-1.5; [OVERDRIVE_PERF_STRATEGY.md](../pipeline/OVERDRIVE_PERF_STRATEGY.md),
   section 5).
3. **Licence duties.** OSM and Overture transportation are ODbL; OS OpenData is
   OGL v3.0 and needs a Crown copyright acknowledgement; Microsoft footprints are
   CDLA-Permissive-2.0. Each imposes attribution or share-alike rules that must
   be recorded before use [S25][S29][S37][S30].
4. **Story and look control.**    The project needs invented shop names, facade tone ids and specific story
   places. A real footprint set does not supply them ([OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), section
   4).

**[Hypothesis]** A hybrid (OSM/Overture footprints for far blocks, authored kits
for the playable street) could cut authoring work later. It has not been tested
for licence duties, memory or frame time.

## 6. Decision

**[Verified conclusion]** Build the London city from authored Blender kits with
project ownership, merged per chunk into the four existing material families,
and use CC0 or CC BY sources only after a licence row is recorded. Use 2,048 px or smaller atlases. Do not import paid scans or unscanned open data into the
public runtime; the free AccuCities sample is used only as converted mid-range
and background GLBs under CC BY-SA 4.0, outside the loop. Recorded in
[TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-05 and D-08.

Implementation links:

- Kit loader and LOD merge:
  [`game/src/london-buildings.js`](../../game/src/london-buildings.js) (public
  commit `6e2899e`).
- Binary pack decoder:
  [`game/src/london-pack.js`](../../game/src/london-pack.js) (public commit
  `da8aaa4`).
- City generator and kit swap:
  [`game/src/city.js`](../../game/src/city.js) (public commits `da8aaa4`,
  `6e2899e`).
- Facade and ground shader:
  [`game/src/london-surface.js`](../../game/src/london-surface.js).
- Street architecture: [`game/src/london-architecture.js`](../../game/src/london-architecture.js)
  (public commit `c776e3e`).
- Interior rooms and street life:
  [`game/src/london-interiors.js`](../../game/src/london-interiors.js) and
  [`game/src/london-streetlife.js`](../../game/src/london-streetlife.js)
  (public commit `b479c97`; district rollout `9c87b81`).
- AccuCities blocks: [`game/src/london-accucities.js`](../../game/src/london-accucities.js)
  and [game/public/london/accucities/README.txt](../../game/public/london/accucities/README.txt)
  (public commit `c776e3e`).
- Kits: [`game/public/london/v007/README.md`](../../game/public/london/v007/README.md),
  [`game/public/london/v008/README.md`](../../game/public/london/v008/README.md),
  [`game/public/london/v009/README.md`](../../game/public/london/v009/README.md),
  [`game/public/london/v009b_interiors/README.md`](../../game/public/london/v009b_interiors/README.md).
- Pipeline design:
  [`docs/pipeline/OVERDRIVE_LONDON_RENDERING.md`](../pipeline/OVERDRIVE_LONDON_RENDERING.md)
  (public commit `da8aaa4`) and
  [`docs/pipeline/OVERDRIVE_LONDON_ART_ASSETS.md`](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md).

## 7. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S24 | OpenStreetMap | OpenStreetMap Foundation | <https://www.openstreetmap.org/> | ODbL 1.0 |
| S25 | OpenStreetMap copyright and licence | OpenStreetMap Foundation | <https://www.openstreetmap.org/copyright> | ODbL 1.0 |
| S28 | Attribution and Licensing (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/attribution/> | Per-theme licences and attribution |
| S29 | Transportation Guide (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/guides/transportation/> | ODbL |
| S30 | CDLA Permissive 2.0 | CDLA | <https://cdla.dev/permissive-2-0/> | CDLA-Permissive-2.0 terms |
| S31 | Global ML Building Footprints | Microsoft | <https://github.com/microsoft/GlobalMLBuildingFootprints> | CDLA-Permissive-2.0 |
| S32 | OS Data Hub | Ordnance Survey | <https://osdatahub.os.uk/> | OGL v3.0 |
| S34 | OS Open Roads | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-roads> | OGL v3.0 |
| S35 | OS Terrain 50 | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-terrain-50> | OGL v3.0 |
| S36 | OS Open Map Local | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-map-local> | OGL v3.0 |
| S37 | Open Government Licence v3.0 | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/> | OGL v3.0 terms |
| S40 | CityJSON | CityJSON community | <https://www.cityjson.org/> | Open standard |
| S41 | CityGML | Open Geospatial Consortium | <https://www.ogc.org/standards/citygml/> | OGC standard |
| S42 | 3D Tiles | Open Geospatial Consortium | <https://www.ogc.org/standards/3dtiles/> | OGC standard |
| S43 | ArcGIS CityEngine | Esri | <https://www.esri.com/en-us/arcgis/products/arcgis-cityengine/overview> | Commercial product |
| S44 | Procedural Modeling of Cities (SIGGRAPH 2001) | Yoav I. H. Parish, Pascal Müller (ETH Zürich) | <https://cgl.ethz.ch/Downloads/Publications/Papers/2001/p_Par01.pdf> | Paper; reference only |
| S45 | Procedural modeling of cities (SIGGRAPH history) | ACM SIGGRAPH | <https://history.siggraph.org/learning/procedural-modeling-of-cities-by-parish-and-muller/> | Reference only |
| S48 | Blender Manual | Blender Foundation | <https://docs.blender.org/manual/en/latest/> | Reference only; Blender GPL |
| S49 | glTF 2.0 (Blender Manual) | Blender Foundation | <https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html> | Reference only |
| S54 | Poly Haven licence | Poly Haven | <https://polyhaven.com/license> | CC0 1.0 |
| S55 | ambientCG licence | ambientCG | <https://ambientcg.com/license> | CC0 1.0 |
| S58 | Rollershutter Window 01 | Poly Haven | <https://polyhaven.com/a/rollershutter_window_01> | CC0 1.0 |
| S60 | 3DMR model 117 | ysimonx / 3DMR | <https://3dmr.eu/model/117> | CC0 1.0 |
| S61 | 3DMR model 122 | ysimonx / 3DMR | <https://3dmr.eu/model/122> | CC0 1.0 |
| S76 | Fab EULA | Fab (Epic Games) | <https://www.fab.com/eula> | Commercial EULA |
| S85 | AccuCities | AccuCities | <https://www.accucities.com/> | Sample terms recorded per project |
| S99 | AccuCities TQ3280 free textured sample | 3D London | AccuCities | <https://accucities.com/product/tq3280-free-textured-3d-london-sample> | CC BY-SA 4.0 per project record |
| S101 | Creative Commons Attribution-ShareAlike 4.0 | Creative Commons | <https://creativecommons.org/licenses/by-sa/4.0/> | CC BY-SA 4.0 terms |
