# Project Overdrive engineering research hub

Status: first edition, 2027-01-01; updated 2027-01-02 for public head
`9218162`. This hub records the research, experiments, comparisons and
engineering decisions behind Project Overdrive. It is a
public work record, not canon design. The design target lives in the five root
documents. The working production record lives in
[docs/pipeline/](../pipeline/) (47 notes plus the gameplay audit in
`docs/pipeline/audit/GAMEPLAY_AUDIT.md`). See the
[pipeline docs index](../README.md).

The hub explains and compares. It does not repeat the pipeline notes. Where a
pipeline note already holds a detailed design or build record, this hub links to
it.

## Scope and snapshot

- **[Verified conclusion]** This hub describes the public tree on branch
  `public`. The `game/` folder is the published snapshot of the `overdrive`
  game repository at commit `2c777b8` (recorded in
  [README.md](../../README.md) and
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md)).
- **[Verified conclusion]** Public commit `da8aaa4` (2026-12-21) added the
  initial public tree. Commit `6e2899e` (2026-12-22, tag `v0.2.0`) added the
  London kits v004 to v009b and the current game tree. `ARCHITECTURE.md` was
  added in `2468f34` (2026-12-30).
- **[Verified conclusion]** The loader in
  [`game/src/main.js`](../../game/src/main.js) loads London kits v006, v001,
  v005, v004, v007, v009b interiors and v011 street life when `?map=london` is
  active. The v007 loader also loads the v008 facade pages, the v009
  street-detail kit and the AccuCities district blocks. The `Time of day`
  setting selects Day (default), Dusk or Night; Day and Dusk use light weather
  and Night uses rain. See [STRADA_INTEGRATION.md](STRADA_INTEGRATION.md),
  section 4.
- **[Verified conclusion]** The public tree also includes the v011 street-life
  kit and two converted AccuCities TQ3280 NE district GLBs (CC BY-SA 4.0,
  mid-range and background only, 120-180 m outside the road loop). See
  [ASSET_LICENSING.md](ASSET_LICENSING.md).
- **[Desk research]** Pipeline notes refer to game-repository commits that are
  not in this public repository history (for example `4809ba9`, `71bc17e`,
  `c2d3a07`, `b389d47`, `c75ea3e`). This hub quotes them as recorded in the
  named note. A reader cannot reproduce those runs from the public tree alone
  because `game/tools/` is excluded (see
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3).

## Method

Each topic file follows the same order:

1. State the problem.
2. Compare real options, with title, publisher and URL for each source.
3. Record licences or terms for code, data and assets.
4. State limits: what the source does not prove and what was not tested.
5. State what was actually tested, with a method and measured numbers only where
   a measurement exists.
6. State the decision and link the implementation: source paths in this
   repository and commit hashes from its history.

Rules of evidence:

- Never present planned work as done.
- Never invent a benchmark, citation or result.
- A number needs a named source, date, conditions and method. If there is no
  number, say so.
- If a document and the code disagree, stop and report it. Do not pick one
  silently.
- Do not report a feature as working because a document describes it. Only a
  test or a measured run counts.
- No local drive paths, no secrets, no private account details.
- Check every cited URL on the day of publication. Drop it or mark it unverified
  if it does not resolve.

## Claim labels

Every substantive claim is labelled with one of these:

| Label | Meaning |
| --- | --- |
| **[Desk research]** | Read from a named document, paper, dataset page or source file. Not executed and not independently measured. |
| **[Hypothesis]** | A belief or expectation that still needs a test. Not evidence. |
| **[Planned experiment]** | A test that has not run. The method, command and record fields are written down. |
| **[Completed experiment]** | A test that ran. The date, method, source and limits are written down. |
| **[Verified conclusion]** | A statement checked against a named file, test, commit or source on a named date. |

## Files in this hub

| File | Question it answers |
| --- | --- |
| [README.md](README.md) | Index, method, claim labels, source register, naming rules |
| [LONDON_GEOGRAPHY.md](LONDON_GEOGRAPHY.md) | How a real city becomes a condensed 3.3 km racing loop without losing London |
| [CITY_RECONSTRUCTION.md](CITY_RECONSTRUCTION.md) | Which open datasets and modelling methods were compared, and why the project hand-built kits |
| [THREEJS_RENDERING.md](THREEJS_RENDERING.md) | How Three.js and WebGL 2 are used, and why the STRADA shader path is kept |
| [LIGHTING_RESEARCH.md](LIGHTING_RESEARCH.md) | Real-time urban lighting: bounded lamp pools, shadows, wet streets and the Day / Dusk / Night look |
| [PBR_MATERIALS.md](PBR_MATERIALS.md) | PBR, display-referred shading, texture pages and the material contract |
| [ROAD_GENERATION.md](ROAD_GENERATION.md) | Road networks, junctions, racing geometry and the arc-length route model |
| [OPEN_WORLD_STREAMING.md](OPEN_WORLD_STREAMING.md) | LOD, culling and chunk streaming in a game that is not open world |
| [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md) | What was measured, on which commit, with which method, and what is still unmeasured |
| [ASSET_LICENSING.md](ASSET_LICENSING.md) | Third-party assets, datasets and licences, including what is excluded and why |
| [STRADA_INTEGRATION.md](STRADA_INTEGRATION.md) | How Project Overdrive sits on the STRADA engine, what is compatible and what is not |
| [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md) | Decision register: context, options, outcome, date and links |
| [EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md) | Experiment tracker: completed, failed and planned |

The hub is a first pass. It needs independent checking. It is not
comprehensive.

## Naming and ID rules

- File names are upper snake case, for example `LONDON_GEOGRAPHY.md`.
- Source IDs are `S01`, `S02`, and so on. They match the register below.
- Decision IDs are `D-01`, `D-02`, and so on in
  [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md).
- Experiment IDs are `E-01` for completed experiments, `F-01` for failed or
  rejected attempts, and `P-01` for planned experiments, in
  [EXPERIMENTS_AND_RESULTS.md](EXPERIMENTS_AND_RESULTS.md).
- Dates use ISO 8601 (`YYYY-MM-DD`).
- Commit hashes are short public-repository hashes where the commit exists in
  this repository. A hash recorded only in a pipeline note is marked
  "recorded in pipeline note" and never presented as a public commit.
- File links are relative and point to files in this repository.
- External links are clickable and cite title, publisher and URL.
- No local drive paths, no private folders and no secrets.

## Source reference register

URL check status: **[Completed experiment]** all URLs in this register were
requested on 2027-01-01 and re-checked on 2027-01-02 with `curl -L` (Chrome
user agent, 20 s timeout, `Accept: */*`) and returned HTTP 200, unless the row
notes otherwise. The final list of URLs cited in the hub was re-checked with
the same method before the last commit. Sources marked "reference only" were
not copied into this repository.

| ID | Title | Publisher / author | URL | Licence or terms | Checked |
| --- | --- | --- | --- | --- | --- |
| S01 | Three.js documentation | Three.js authors | <https://threejs.org/docs/> | Reference only; Three.js is MIT | 2027-01-01 |
| S02 | Three.js manual | Three.js authors | <https://threejs.org/manual/> | Reference only | 2027-01-01 |
| S03 | WebGLRenderer (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/renderers/WebGLRenderer> | Reference only | 2027-01-01 |
| S04 | MeshStandardMaterial (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/materials/MeshStandardMaterial> | Reference only | 2027-01-01 |
| S05 | LOD (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/objects/LOD> | Reference only | 2027-01-01 |
| S06 | SpotLight (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/lights/SpotLight> | Reference only | 2027-01-01 |
| S07 | Texture (Three.js docs) | Three.js authors | <https://threejs.org/docs/#api/en/textures/Texture> | Reference only | 2027-01-01 |
| S08 | How to dispose of objects (Three.js manual) | Three.js authors | <https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects> | Reference only | 2027-01-01 |
| S09 | Optimize lots of objects (Three.js manual) | Three.js authors | <https://threejs.org/manual/#en/optimize-lots-of-objects> | Reference only | 2027-01-01 |
| S10 | WebGL 2.0 Specification | Khronos Group | <https://registry.khronos.org/webgl/specs/latest/2.0/> | Specification; reference only | 2027-01-01 |
| S11 | glTF 2.0 Specification | Khronos Group | <https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html> | Specification; reference only | 2027-01-01 |
| S12 | WebGL API (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API> | Reference only | 2027-01-01 |
| S13 | WebGL best practices (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices> | Reference only | 2027-01-01 |
| S14 | LearnOpenGL: PBR Theory | Joey de Vries | <https://learnopengl.com/PBR/Theory> | Reference only | 2027-01-01 |
| S15 | LearnOpenGL: Shadow Mapping | Joey de Vries | <https://learnopengl.com/Advanced-Lighting/Shadows/Shadow-Mapping> | Reference only | 2027-01-01 |
| S16 | Filament Materials Guide | Google | <https://google.github.io/filament/Materials.html> | Reference only; Filament is Apache-2.0 | 2027-01-01 |
| S17 | Physically Based Rendering: From Theory to Implementation | Matt Pharr, Wenzel Jakob, Greg Humphreys | <https://pbr-book.org/> | Free online edition; reference only | 2027-01-01 |
| S18 | EXT_disjoint_timer_query_webgl2 | Khronos Group | <https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/> | Specification; reference only | 2027-01-01 |
| S19 | Three.js r155 release notes | Three.js authors (GitHub) | <https://github.com/mrdoob/three.js/releases/tag/r155> | Reference only | 2027-01-01 |
| S20 | Three.js r180 release notes | Three.js authors (GitHub) | <https://github.com/mrdoob/three.js/releases/tag/r180> | Reference only | 2027-01-01 |
| S21 | WebGL2 Fundamentals | WebGL Fundamentals | <https://webgl2fundamentals.org/> | Reference only | 2027-01-01 |
| S22 | WebGL2RenderingContext (MDN) | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext> | Reference only | 2027-01-01 |
| S23 | khronos.org/gltf | Khronos Group | <https://www.khronos.org/gltf/> | Reference only | 2027-01-01 |
| S24 | OpenStreetMap | OpenStreetMap Foundation | <https://www.openstreetmap.org/> | Data: ODbL 1.0 (see S26) | 2027-01-01 |
| S25 | OpenStreetMap copyright and licence | OpenStreetMap Foundation | <https://www.openstreetmap.org/copyright> | ODbL 1.0 terms | 2027-01-01 |
| S26 | Key:highway (OpenStreetMap Wiki) | OpenStreetMap contributors | <https://wiki.openstreetmap.org/wiki/Key:highway> | Reference only; wiki content has its own licence | 2027-01-01 |
| S27 | Overture Maps | Overture Maps Foundation | <https://overturemaps.org/> | Data: per dataset (transportation is ODbL) | 2027-01-01 |
| S28 | Attribution and Licensing (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/attribution/> | Explains per-theme licences and attribution | 2027-01-01 |
| S29 | Transportation Guide (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/guides/transportation/> | Transportation theme: ODbL | 2027-01-01 |
| S30 | Community Data License Agreement — Permissive 2.0 | CDLA | <https://cdla.dev/permissive-2-0/> | CDLA-Permissive-2.0 terms | 2027-01-01 |
| S31 | Global ML Building Footprints | Microsoft | <https://github.com/microsoft/GlobalMLBuildingFootprints> | CDLA-Permissive-2.0 (repository licence) | 2027-01-01 |
| S32 | OS Data Hub | Ordnance Survey | <https://osdatahub.os.uk/> | OS OpenData: OGL v3.0 | 2027-01-01 |
| S33 | OS Open Data downloads | Ordnance Survey | <https://osdatahub.os.uk/data/downloads/open> | OGL v3.0 | 2027-01-01 |
| S34 | OS Open Roads | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-roads> | OGL v3.0 | 2027-01-01 |
| S35 | OS Terrain 50 | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-terrain-50> | OGL v3.0 | 2027-01-01 |
| S36 | OS Open Map Local | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-map-local> | OGL v3.0 | 2027-01-01 |
| S37 | Open Government Licence v3.0 | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/> | OGL v3.0 terms | 2027-01-01 |
| S38 | London Datastore | Greater London Authority | <https://data.london.gov.uk/> | Mixed; check each dataset page | 2027-01-01 |
| S39 | Geography of London | Wikipedia | <https://en.wikipedia.org/wiki/Geography_of_London> | CC BY-SA 4.0; reference only | 2027-01-01 |
| S40 | CityJSON | CityJSON community | <https://www.cityjson.org/> | Open standard; reference only | 2027-01-01 |
| S41 | CityGML | Open Geospatial Consortium | <https://www.ogc.org/standards/citygml/> | OGC standard; reference only | 2027-01-01 |
| S42 | 3D Tiles | Open Geospatial Consortium | <https://www.ogc.org/standards/3dtiles/> | OGC standard; reference only | 2027-01-01 |
| S43 | ArcGIS CityEngine | Esri | <https://www.esri.com/en-us/arcgis/products/arcgis-cityengine/overview> | Commercial product; reference only | 2027-01-01 |
| S44 | Procedural Modeling of Cities (SIGGRAPH 2001) | Yoav I. H. Parish, Pascal Müller (ETH Zürich) | <https://cgl.ethz.ch/Downloads/Publications/Papers/2001/p_Par01.pdf> | Paper; reference only | 2027-01-01 |
| S45 | Procedural modeling of cities (SIGGRAPH history entry) | ACM SIGGRAPH | <https://history.siggraph.org/learning/procedural-modeling-of-cities-by-parish-and-muller/> | Reference only | 2027-01-01 |
| S46 | OSMnx: New Methods for Acquiring, Constructing, Analyzing, and Visualizing Complex Street Networks | Geoff Boeing (arXiv) | <https://arxiv.org/abs/1704.00121> | Paper; reference only | 2027-01-01 |
| S47 | OSMnx documentation | OSMnx project | <https://osmnx.readthedocs.io/> | Reference only | 2027-01-01 |
| S48 | Blender Manual | Blender Foundation | <https://docs.blender.org/manual/en/latest/> | Reference only; Blender is GPL | 2027-01-01 |
| S49 | glTF 2.0 (Blender Manual) | Blender Foundation | <https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html> | Reference only | 2027-01-01 |
| S50 | Road length statistics (RDL) | UK Department for Transport | <https://www.gov.uk/government/statistical-data-sets/road-length-statistics-rdl> | OGL v3.0 unless stated; reference only | 2027-01-01 |
| S51 | CIE 115:2010 Lighting of roads for motor and pedestrian traffic, 2nd Edition | International Commission on Illumination (CIE) | <https://www.cie.co.at/publications/lighting-roads-motor-and-pedestrian-traffic-2nd-edition> | CIE publication; reference only | 2027-01-01 |
| S52 | Illuminating Engineering Society | IES | <https://www.ies.org/> | Reference only | 2027-01-01 |
| S53 | Road lighting code of practice (BSI page) | BSI | <https://knowledge.bsigroup.com/products/road-lighting-code-of-practice-for-the-design-of-road-lighting> | BSI standard page; reference only | 2027-01-01 |
| S54 | Poly Haven licence | Poly Haven | <https://polyhaven.com/license> | CC0 1.0 | 2027-01-01 |
| S55 | ambientCG licence | ambientCG | <https://ambientcg.com/license> | CC0 1.0 | 2027-01-01 |
| S56 | Asphalt 03 | Poly Haven | <https://polyhaven.com/a/asphalt_03> | CC0 1.0 | 2027-01-01 |
| S57 | Brick Pavement 04 | Poly Haven | <https://polyhaven.com/a/brick_pavement_04> | CC0 1.0 | 2027-01-01 |
| S58 | Rollershutter Window 01 | Poly Haven | <https://polyhaven.com/a/rollershutter_window_01> | CC0 1.0 | 2027-01-01 |
| S59 | Cobblestone Street Night (HDRI) | Poly Haven | <https://polyhaven.com/a/cobblestone_street_night> | CC0 1.0 | 2027-01-01 |
| S60 | 3DMR model 117 (Elizabeth Tower) | ysimonx / 3DMR | <https://3dmr.eu/model/117> | CC0 1.0 (recorded in PUBLIC_REPO_LICENCES.md) | 2027-01-01 |
| S61 | 3DMR model 122 (Tower Bridge) | ysimonx / 3DMR | <https://3dmr.eu/model/122> | CC0 1.0 (recorded in PUBLIC_REPO_LICENCES.md) | 2027-01-01 |
| S62 | MIT License | Open Source Initiative | <https://opensource.org/license/mit> | MIT terms | 2027-01-01 |
| S63 | CC0 1.0 Universal | Creative Commons | <https://creativecommons.org/publicdomain/zero/1.0/> | CC0 1.0 terms | 2027-01-01 |
| S64 | Creative Commons Attribution 4.0 | Creative Commons | <https://creativecommons.org/licenses/by/4.0/> | CC BY 4.0 terms | 2027-01-01 |
| S65 | SIL Open Font License | Open Font License | <https://openfontlicense.org/> | OFL 1.1 terms | 2027-01-01 |
| S66 | Open Data Commons Open Database License 1.0 | Open Data Commons | <https://opendatacommons.org/licenses/odbl/1-0/> | ODbL 1.0 terms | 2027-01-01 |
| S67 | OSMF Licence Attribution Guidelines | OpenStreetMap Foundation | <https://osmfoundation.org/wiki/Licence/Attribution_Guidelines> | Reference only | 2027-01-01 |
| S68 | SPDX License List | SPDX | <https://spdx.org/licenses/> | Reference only | 2027-01-01 |
| S69 | STRADA repository | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada> | MIT | 2027-01-01 |
| S70 | STRADA commit 49c6e86 | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada/commit/49c6e86> | MIT | 2027-01-01 |
| S71 | STRADA LICENSE | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada/blob/main/LICENSE> | MIT (© 2026 Leonxlnx and Strada contributors) | 2027-01-01 |
| S72 | three.js repository | Three.js authors | <https://github.com/mrdoob/three.js> | MIT | 2027-01-01 |
| S73 | qrcode-generator repository | Kazuhiko Arase | <https://github.com/kazuhikoarase/qrcode-generator> | MIT | 2027-01-01 |
| S74 | Inter font | Rasmus Andersson / Inter Project Authors | <https://github.com/rsms/inter> | SIL OFL 1.1 | 2027-01-01 |
| S75 | Contributor Covenant | Contributor Covenant authors | <https://www.contributor-covenant.org/> | CC BY 4.0 (project record) | 2027-01-01 |
| S76 | Fab EULA | Fab (Epic Games) | <https://www.fab.com/eula> | Commercial EULA; reference only | 2027-01-01 |
| S77 | Vinish.dev free 3D models | vinish.dev | <https://vinish.dev/free-3d-models/> | CC BY 4.0 per project record; excluded from public tree | 2027-01-01 |
| S78 | Kenney | Kenney | <https://kenney.nl/> | CC0 per project screening | 2027-01-01 |
| S79 | Quaternius | Quaternius | <https://quaternius.com/> | CC0 per project record; confirm per pack | 2027-01-01 |
| S80 | Sketchfab licences | Sketchfab | <https://sketchfab.com/licenses> | Per-model licence | 2027-01-01 |
| S81 | Grab3D | Grab3D | <https://grab3d.com/> | CC0 per site; project record only | 2027-01-01 |
| S82 | Poly Pizza | Poly Pizza | <https://poly.pizza/> | Per-model licence | 2027-01-01 |
| S83 | Blend Swap | Blend Swap | <https://www.blendswap.com/> | Per-file licence | 2027-01-01 |
| S84 | Mixamo | Adobe | <https://www.mixamo.com/> | Adobe terms; source rig excluded | 2027-01-01 |
| S85 | AccuCities | AccuCities | <https://www.accucities.com/> | Sample terms not proven for redistribution; excluded | 2027-01-01 |
| S86 | "Hypnothis" (Kevin MacLeod) | incompetech.com | <https://incompetech.com/music/royalty-free/mp3-royaltyfree/Hypnothis.mp3> | CC BY 4.0 | 2027-01-01 |
| S87 | Vite | Vite team | <https://vite.dev/> | MIT | 2027-01-01 |
| S88 | Node.js | OpenJS Foundation | <https://nodejs.org/> | MIT-style licence | 2027-01-01 |
| S89 | Playwright | Microsoft | <https://playwright.dev/> | Apache-2.0 | 2027-01-01 |
| S90 | Performance panel overview (Chrome DevTools) | Google | <https://developer.chrome.com/docs/devtools/performance/overview> | Reference only | 2027-01-01 |
| S91 | Project Overdrive repository | Aryan-apple | <https://github.com/Aryan-apple/project-overdrive> | MIT (project) | 2027-01-01 |
| S92 | Project Overdrive live build | Project Overdrive | <https://project-overdrivebeta.vercel.app/> | Prototype site | 2027-01-01 |
| S93 | World Partition in Unreal Engine | Epic Games | <https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine> | Reference only | 2027-01-01 |
| S94 | GPU Gems, Chapter 29: Efficient Occlusion Culling | NVIDIA | <https://developer.nvidia.com/gpugems/gpugems/part-v-performance-and-practicalities/chapter-29-efficient-occlusion-culling> | Reference only | 2027-01-01 |
| S95 | MDN WebGL API tutorial | Mozilla | <https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Tutorial> | Reference only | 2027-01-01 |
| S96 | CC0 1.0 legal code | Creative Commons | <https://creativecommons.org/publicdomain/zero/1.0/legalcode> | CC0 1.0 terms | 2027-01-01 |
| S97 | CC BY 4.0 legal code | Creative Commons | <https://creativecommons.org/licenses/by/4.0/legalcode> | CC BY 4.0 terms | 2027-01-01 |
| S98 | Open Government Licence v3.0 (alternative link) | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3> | OGL v3.0 terms | 2027-01-01 |
| S99 | AccuCities TQ3280 free textured sample | 3D London | AccuCities | <https://accucities.com/product/tq3280-free-textured-3d-london-sample> | CC BY-SA 4.0 per project record | 2027-01-02 |
| S100 | AccuCities Textured Sample (TQ3280) Fab listing | Fab | <https://www.fab.com/listings/201c29d9-7bcb-4339-b921-200178d19601> | Reference only | 2027-01-02 |
| S101 | Creative Commons Attribution-ShareAlike 4.0 | Creative Commons | <https://creativecommons.org/licenses/by-sa/4.0/> | CC BY-SA 4.0 terms | 2027-01-02 |
| S102 | CC BY-SA 4.0 legal code | Creative Commons | <https://creativecommons.org/licenses/by-sa/4.0/legalcode> | CC BY-SA 4.0 terms | 2027-01-02 |

## Project rules recorded in this hub

- **[Verified conclusion] The game is not open world.** The
  [GAME_DESIGN_DOCUMENT.md](../../GAME_DESIGN_DOCUMENT.md) section 5 lists "An
  open world with free roaming between missions" as out of scope and section 7.3
  says maps are condensed, not 1:1. The migration plan records that each
  mission/race is a route on an arc-length road axis and "No open city grid"
  ([STRADA_WEB_MIGRATION_PLAN.md](../pipeline/STRADA_WEB_MIGRATION_PLAN.md),
  section 4). The browser build uses separate map packs (`game/src/maps/`). The
  London map is a closed 3,300 m loop
  ([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section 2).
  Recorded in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-03.
- **[Verified conclusion] STRADA benchmark preservation rule.** Keep the STRADA
  shaders, display-referred grade, post order, wet-road mirror, puddle formula,
  car rig, light palettes, 80 m chunks and quality presets. A simplification is a
  look break and needs the owner's approval. "Lower a preset, never the STRADA
  shader"
  ([OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), sections 1 and
  9; [OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
  section 4). Passo Sera is the default map and London work is gated behind the
  `CITY` flag ([GAMEPLAY_AUDIT.md](../pipeline/audit/GAMEPLAY_AUDIT.md)).
  Recorded in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-02.
- **[Verified conclusion] Licence gate.** Publish a file only when its licence
  allows redistribution and the credit and notice stay with it. When in doubt,
  leave it out and record why in
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md).
- **[Verified conclusion] No number, no pass.** The performance baseline gate
  requires a saved run with commit, conditions and `quietRun` status. A
  milestone without a probe result does not pass
  ([OVERDRIVE_PERF_BASELINE.md](../pipeline/OVERDRIVE_PERF_BASELINE.md),
  section 4).
- **[Desk research] Row before use.** The project asset rules require a licence
  row before an asset enters the game, allow MIT, Apache-2.0, CC0, CC BY 4.0 and
  SIL OFL only, and reject CC BY-NC, CC BY-ND, paid stores and AI-generated
  images in shipped assets
  ([OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), section 10;
  [OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
  section 1).

## What is thin or unverified

- **[Verified conclusion]** No performance measurement of the public snapshot
  was made for this hub. All benchmark numbers in
  [PERFORMANCE_BENCHMARKS.md](PERFORMANCE_BENCHMARKS.md) are copied from saved
  runs recorded in pipeline notes against other game commits or from the single
  London loop survey run on 2027-01-01 (which is a geometry check, not a frame
  test).
- **[Verified conclusion]** The performance probe, shader check and
  portrait/export scripts live in `game/tools/` and are not in the public tree,
  so their recorded runs cannot be repeated here. `game/tools/` holds internal
  build helpers that the public code does not use. The public test suite runs
  from a clean clone: 85 test files, 550 tests, all pass (E-19, 2027-01-02;
  [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md)).
- **[Verified conclusion]** The v009 street-detail kit, v009b interior rooms
  and v011 street-life kit are loaded by the game code at `9218162` (v009
  through `london-buildings.js`, v009b through `london-interiors.js`, v011
  through `london-streetlife.js`). The v009 README status note and
  `ARCHITECTURE.md` "How a map is chosen" step 3 are stale on this point; see
  [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), O-03.
- **[Desk research]** Left-hand UK traffic is a recorded design decision
  ([OVERDRIVE_LONDON_TRACK.md](../pipeline/OVERDRIVE_LONDON_TRACK.md), section
  0, item 5). A search of `game/src/traffic.js` on 2027-01-02 did not find a
  London-specific lane-side switch. Treat UK lane behaviour as unverified in this
  snapshot.
- **[Desk research]** The London map is a fictional, condensed loop. It is not a
  survey-accurate reconstruction of real London. The OSM reference in the v006
  credits is a courtesy note for footprint data, not a full OSM-derived map.
- **[Desk research]** The hub does not re-audit binary asset contents or vendor
  licence pages beyond the records in
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
  [game/CREDITS.md](../../game/CREDITS.md) and the kit READMEs. It rechecked the
  URLs in the register, not the terms behind every download.
- **[Verified conclusion]** This hub needs independent checking. It is not
  comprehensive.
