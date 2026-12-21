# Project Overdrive — London free asset shortlist

**Research date:** 2026-12-21  
**Budget:** £0  
**Scope:** public free sources for the browser-first Three.js London map. Downloaded source assets are staged in `assets/london/v006/`. They have not been placed in the map or sent through the project LDN1 atlas importer.

## Top picks

| Pick | Asset | Licence / credit | What it adds | Size / geometry | Status |
|---|---|---|---|---|---|
| 1 | [Rollershutter Window 01](https://polyhaven.com/a/rollershutter_window_01) | CC0, no credit required | Textured commercial/garage facade module; generic European/industrial, not specifically London | 1,110 triangles after Blender import; GLTF and 1K material maps | **READY TO IMPORT NOW** — downloaded and Blender-loaded; atlas conversion still required |
| 2 | [Asphalt 03](https://polyhaven.com/a/asphalt_03) | CC0, no credit required | Worn, dark urban road surface detail | Diffuse, OpenGL normal and roughness, each 2K | **READY TO IMPORT NOW** — downloaded and Blender-loaded; map only, not a replacement for STRADA wet-road shader |
| 3 | [Brick Pavement 04](https://polyhaven.com/a/brick_pavement_04) | CC0, no credit required | Narrow-joint dark brick paving for forecourts or pavement accents | Diffuse, OpenGL normal and roughness, each 2K | **READY TO IMPORT NOW** — downloaded and Blender-loaded; check scale and atlas fit |
| 4 | [Cobblestone Street Night](https://polyhaven.com/a/cobblestone_street_night) | CC0, no credit required | Night street capture for Blender look-development and reflection reference | 2K HDR, 2048×1024 | **READY TO IMPORT NOW** — downloaded and Blender-loaded; German-looking, so not a London plate or runtime sky |

**Direct suitability:** the first three are useful source inputs. The HDRI is a review/reflection reference only. The Art Bible keeps the STRADA material and lighting pipeline; these downloads do not authorize a new runtime shader, an HDRI sky swap, or direct GLB runtime loading. All imported textures need to be resized/packed into the approved atlas and reviewed against the muted wet-black-road palette. Keep only one warm or red accent in a frame.

## Asset-by-asset shortlist

| Asset and source | Licence / credit | What it is | Geometry / textures / format | London fit and decision |
|---|---|---|---|---|
| [Rollershutter Window 01 — Poly Haven](https://polyhaven.com/a/rollershutter_window_01) | CC0; none required | Reusable shutter and window facade piece | 1,104 triangles on the source metadata; 1,110 measured triangles after Blender import. GLTF, 1K maps (albedo/diffuse, normal, ARM and graffiti diffuse), 54432-byte geometry buffer. | Generic urban commercial frontage, not a London-specific design. Downloaded to `v006/models/rollershutter_window_01/`. Useful as a garage/shop secondary module if the surface and graffiti pass the no-brand, no-slogan review. **Ready to import now** into Blender/asset prep. |
| [Asphalt 03 — Poly Haven](https://polyhaven.com/a/asphalt_03) | CC0; none required | Worn, dark, granular asphalt material | Diffuse, OpenGL normal, roughness; 2048×2048 JPEG files. | Generic urban asphalt, no location identity. Downloaded to `v006/materials/asphalt_03/`. The source is 8K maximum, but 2K copies were chosen to stay within the project’s 2,048-pixel atlas ceiling. Treat it as source data for bake/atlas review; preserve the road shader and reflection model. **Ready to import now** into Blender/asset prep. |
| [Brick Pavement 04 — Poly Haven](https://polyhaven.com/a/brick_pavement_04) | CC0; none required | Dark clay brick walkway/pavement surface | Diffuse, OpenGL normal, roughness; 2048×2048 JPEG files. | Generic European paving; brick is compatible with London material language but this is not a photographed London surface. Downloaded to `v006/materials/brick_pavement_04/`. Check world scale before bake. **Ready to import now** into Blender/asset prep. |
| [Cobblestone Street Night — Poly Haven](https://polyhaven.com/a/cobblestone_street_night) | CC0; none required | Night-time urban street HDRI with lamps, cars and cobbles | 2K HDR, 2048×1024. | European/German-looking, not London. Downloaded to `v006/hdri/`. Use only as an offline comparison/reflection source. It must not introduce the capture’s street, signs, vehicles, colour cast or skyline into the map. **Ready to import now** into Blender/look-development. |
| [Bethnal Green Entrance — Poly Haven](https://polyhaven.com/a/bethnal_green_entrance) | CC0; none required | Real London street HDRI; brick and street furniture | 16K source, public API offers 1K–16K HDRI files; no geometry | London-specific reference, but it is a daytime entrance capture and does not satisfy the wet night treatment. Keep as an optional London material/reference probe, not as the London map background. Not downloaded in v006. |
| [Canary Wharf — Poly Haven](https://polyhaven.com/a/canary_wharf) | CC0; none required | London district HDRI with modern towers, street and concrete | 16K source; HDRI | Genuine London skyline reference, but its contemporary office district is wrong for the Half Light terrace slice, and daytime capture does not match the default rain-night preset. Consider only for the distant Canary Wharf skyline later. Not downloaded. |
| [Fire Hydrant — Poly Haven](https://polyhaven.com/a/fire_hydrant) | CC0; none required | Textured urban hydrant model | Source metadata: 86,316 triangles; 4K maximum maps; FBX available. | Generic hydrant, not a verified UK model. Too dense for a repeated street prop relative to the project’s few-hundred-triangle v004 props. A hand-authored or decimated LOD around 2,000–4,000 triangles would be the sensible target, with silhouette/material review after roughly 95–98% reduction. Rejected for direct import. |
| [Concrete Road Barrier — Poly Haven](https://polyhaven.com/a/concrete_road_barrier) | CC0; none required | Weathered concrete traffic barrier with painted blocks | Source metadata: 80,776 triangles; 8K maximum maps; FBX available | Too dense, industrial and not a canon London street prop. Would need an estimated 1,000–2,000 triangle hero LOD and a much smaller atlas texture to be useful. Rejected for direct import. |
| [Standing Chalkboard 01 — Poly Haven](https://polyhaven.com/a/standing_chalkboard_01) | CC0; none required | Textured menu board | Source metadata: 2,372 triangles; 1K–4K maps; GLTF/FBX/Blend | Could sit outside a cafe but is not a canon-specific Half Light prop; text/branding content must be checked and likely replaced. Existing project sign/awning props are a closer fit. Not downloaded. |
| [Painted Wooden Bench — Poly Haven](https://polyhaven.com/a/painted_wooden_bench) | CC0; none required | Aged painted wood bench | Source metadata: 630 triangles; up to 4K maps; GLTF/FBX/Blend | Small enough, but rustic/farmhouse styling is a poor match for the London street furniture set. The project already has a 200-triangle authored bench in v004. Rejected as redundant/style mismatch. |

## Source screening

Licence claims below come from the source-level terms pages. Each individual asset still needs its own licence and content check before use; no asset with unclear rights is approved by this document.

| Source | Terms checked | Screening result for this task |
|---|---|---|
| [Poly Haven](https://polyhaven.com/license) | Source licence page says all assets are CC0; no attribution is required. | Best fit for verified picks above. Asset API pages expose file formats, resolutions, poly counts and downloads. |
| [ambientCG](https://ambientcg.com/license) | CC0 terms; no attribution. | Good backup for surface materials. No additional ambientCG asset was staged because the Poly Haven surface candidates already cover the immediate street/pavement gap and were load-checked. |
| [Kenney](https://kenney.nl/support) | Asset pages state public-domain release. | Licence is suitable, but the packs reviewed are stylised/game-kit assets and do not meet the filmic realistic London look. No download. |
| [Quaternius](https://quaternius.com/) | Free asset packs advertise CC0/public-domain-style use; confirm the exact pack file before use. | Useful for generic low-poly foliage/props, but the available city packs are too stylised for the Art Bible. No download. |
| [Sketchfab](https://sketchfab.com/licenses) | Licence is selected per model; CC0/CC BY options exist. CC BY requires the model’s creator credit. Download availability and login requirements vary by model. | No exact landmark candidate was promoted without checking the individual model’s licence, download state and textures. Search results alone are not enough to approve a model. |
| [Blend Swap](https://www.blendswap.com/) | Licence varies per blend; individual page must be checked. | No model was staged because the required per-file rights, texture provenance and download conditions were not established for a London candidate. |
| [Grab3D](https://grab3d.com/) | Site advertises free CC0 models. | Candidate source only; model detail/quality and individual downloads still require inspection. No verified London street or landmark file selected. |
| [Poly Pizza](https://poly.pizza/) | Model licences vary; check the item page. | Most useful assets are stylised low-poly. No London item was selected as a visual fit, and no file was staged. |
| [Fab](https://www.fab.com/eula) | Fab’s EULA governs downloads; free price does not by itself make an asset CC0, and listing licence/terms must be checked. | No free-section model was approved because the brief requires a clear reusable licence and free-of-charge terms at the specific listing. No purchase or account-gated download attempted. |
| GitHub open-source city projects | Repository licence and included asset licences can differ. | No project is cleared merely because source code is public. Any future candidate needs a clear repository licence plus source licences for models, textures, fonts and signs. |

## Existing London assets and gaps

The v001 importer folder already includes the London chunk and skyline packets, a masonry/data atlas, Half Light textures, signs, bus flag, phone strip and pavement texture. The v004 README records project-authored, flat-material props including two low-poly trees (228 triangles each), railing/fence segments, bench (200 triangles), awning/sign, parked cars (448 triangles each), chimneys and facade details. Those are closer to the target’s simple geometry and atlas workflow than the high-poly scanned assets found during this search.

The immediate gap is material variation and source reference, not another high-poly landmark. London landmarks are explicitly to sit 300+ studs from the road and read as silhouettes/lit windows. The existing London design already names Elizabeth Tower, Parliament, London Eye, Shard, St Paul’s, Tower Bridge and Tower of London; this research did not find and individually clear a free, suitably budgeted model for one of them. The HDRI sources are not substitutes for those models.

| Need | Current status | Recommendation |
|---|---|---|
| Trees / planting | v004 has two 228-triangle street-tree variants. | Keep v004 for now. High-detail Poly Haven tree geometry ranges into hundreds of thousands or millions of triangles; use a new low-poly LOD only if current trees fail visual review. |
| Shopfronts / pub fronts | Project-authored Half Light and blank awning/fascia work already exists. Roller shutter is a modest generic facade piece. | Use roller shutter only for Daniel’s garage or an appropriate secondary commercial frontage; repaint/bake to the seven London tones and remove any graffiti/text that conflicts with canon. |
| Street furniture | v004 contains authored bench, railings and signs; no approved free London-specific phone box/post box/lamp found here. | Preserve existing authored props. Do not drop in a generic high-poly hydrant as a shortcut. |
| Facades | Existing London kit and atlases cover terrace shells; Asphalt 03 and Brick Pavement 04 supply optional source textures. | Bake only after checking 2 m world scale and the 2K atlas cap. Keep facade family and 30% fixed warm window-mask rule. |
| Parked vehicles | v004 has 448-triangle charcoal/grey/oxblood city cars. | Keep the project vehicles; no generic branded or high-poly street car is needed. |
| Landmarks | Canon list exists, but no new free candidate with both verified licence and a suitable web budget was cleared. | Continue with original Blender landmark work or a new item-by-item licence/model review. Keep landmarks off the racing line. |
| Night sky / reflections | v006 has a 2K European night HDRI; it is not London. | Use only for offline reflection/look comparison. Keep the London rain preset’s grey-blue mist and fixture-only warm pools in runtime. |

## Import and budget notes

- v006 is a source staging area, not a runtime pack. The downloaded files occupy **30,081,661 bytes (about 30 MB)** and are intentionally not proposed for Git tracking. Keep the small `README.md` as the handoff record if the folder is ignored or managed outside the game repository.
- Blender 5.3.1 imported the roller-shutter GLTF and found three mesh objects, **1,110 triangles total**, with bounds/material references available from the imported nodes. It also loaded the selected 2K asphalt diffuse image and the 2K HDRI. A second pass loaded all six surface images and the HDRI and confirmed dimensions; no external request is needed to reopen them.
- Runtime preparation still needs the project importer to pack material data into approved pages, map the OpenGL normal convention correctly, and add the asset’s licence/source record. Do not use the HDRI as a runtime backdrop or replace STRADA’s wet-road shader.
- For the 86,316-triangle hydrant, a repeated street-prop LOD target of 2,000–4,000 triangles would cut about 95–98% of source triangles. That is an estimate, not a claimed tested decimation result; the practical safe choice is reject until a silhouette-preserving LOD is reviewed. The 80,776-triangle barrier would need about 1,000–2,000 triangles (roughly 97–99% reduction) and is rejected as the wrong prop in any case.

## Sources and verification

- Poly Haven asset pages and download API: metadata (`polycount`, dimensions, maps, downloadable format/resolution) checked for each named candidate; license rule checked at [polyhaven.com/license](https://polyhaven.com/license).
- Other source policies checked at the links in the screening table. A pack/site-level permission does not replace an individual item check where licences vary.
- Load verification: Blender **5.3.1**, headless, GLTF import plus image/HDRI loads. Result: 3 meshes / 1,110 triangles; asphalt 2048×2048; HDRI 2048×1024. This is a source-file load check only; LDN1 packing, Three.js rendering, atlas compatibility, placement and game performance were not tested.
- Canon/look sources: `OVERDRIVE_ART_BIBLE.md`, `OVERDRIVE_LONDON_TRACK.md`, `OVERDRIVE_LONDON_RENDERING.md`, `assets/london/import/v001/` and `assets/london/v004/README.md`.

## Canon and clearance gaps

No canon contradiction was found. The story and London asset list already constrain landmark identities; no external model should introduce a new named location, real brand, real signage or altered landmark placement. The remaining clearance gap is an individually licence-checked, suitably low-poly, free London landmark model (and, if needed, genuinely UK-specific phone box/post box/street lamp). The UK street-sign detail should stay project-authored to preserve canon names and avoid copying real symbols or brands.
