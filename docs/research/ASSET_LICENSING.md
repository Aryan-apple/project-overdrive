# Asset, dataset and licence research

Question: which assets, textures, models, music, fonts and datasets can Project
Overdrive publish in a public repository, and which must stay out?

## 1. Problem

**[Desk research]** The public tree ships code, documentation and runtime game
assets. Each third-party item has its own licence and attribution rule. Some
licences allow redistribution with a credit line; some impose share-alike;
some forbid sharing the source files at all; some are unproven. A public
release must not include an item whose terms are unknown. The project asset
rules also require a licence row before an asset enters the game
([OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
section 1; [OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
section 10).

The questions are:

1. which licences are allowed for shipped assets;
2. what ships in the public tree, with which credit line and notice;
3. what is left out and why;
4. which open datasets were compared but not imported;
5. what the public licence records do not prove.

## 2. Licence rules used by the project

**[Desk research]** The project asset rules in
[OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md), section 10, and
[OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
section 1:

- Write a licence row before an asset enters the game.
- Allowed: MIT [S62], Apache-2.0, CC0 1.0 [S63], CC BY 4.0 [S64] and SIL OFL
  1.1 [S65].
- Rejected for shipped assets: CC BY-NC, CC BY-ND, paid asset stores and
  AI-generated images.
- Keep the required credit line and licence notice with the file.
- When in doubt, leave the file out and record why in
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md).
- No paid asset is in the project.

**[Verified conclusion]** The public licence gate is recorded in
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) (checked 2026-12-22,
updated 2027-01-01), mapped per asset group in
[ASSETS_LICENCE.md](../../ASSETS_LICENCE.md), credited in
[game/CREDITS.md](../../game/CREDITS.md), and shipped in the built game as
[game/public/THIRD_PARTY_NOTICES.md](../../game/public/THIRD_PARTY_NOTICES.md)
(which Vite copies to `dist/THIRD_PARTY_NOTICES.md`). The credits screen in
the game shows the same notices.

## 3. Options compared

| Option | What it allows | Cost or risk | Licence / terms | Outcome |
| --- | --- | --- | --- | --- |
| Project original work | Full control of look, edits and redistribution | Authoring time; no automatic city coverage | Project MIT [LICENCE](../../LICENCE) | Chosen for the London runtime kits v001, v004, v005, v007, v008, v009, v009b and v011 |
| CC0 1.0 sources | Redistribution with no conditions | Source quality varies; provenance still worth recording | CC0 1.0 [S63][S96] | Used for the v006 landmark LOD chains (3DMR models 117 and 122, ambientCG textures) [S60][S61][S55] |
| CC BY 4.0 sources | Redistribution with required attribution | Credit line must stay with the file | CC BY 4.0 [S64][S97] | Used for the two Kevin MacLeod music tracks; Vinish.dev models were staging only and excluded |
| CC BY-SA 4.0 source | Redistribution with attribution and share-alike on adaptations | Adapted files stay under CC BY-SA 4.0, not MIT; credit and change note required | CC BY-SA 4.0 [S101][S102] | Used only for the two converted AccuCities TQ3280 NE district GLBs (background and mid-range blocks) |
| Open geodata: OSM / Overture / OS / Microsoft | Real street and footprint data | Attribution or share-alike duties; scale, junction and geometry mismatch for the 3.3 km route | ODbL 1.0 [S66], OGL v3.0 [S37], CDLA-Permissive-2.0 [S30] | Compared and not imported; OSM appears only as a courtesy note for v006 footprint data |
| Paid stores / scanned city samples | High detail quickly | Breaks the £0 rule; redistribution terms often unclear | Fab EULA and vendor terms [S76][S85] | Rejected; no paid asset in the project |
| Mixamo character rigs | Free to use in projects | Terms forbid sharing the source rig and animation files | Adobe terms [S84] | Base rig and animations excluded from the public tree; stand-in figures used |
| Unknown or unverified sources | — | Cannot be cleared for release | Unknown | Left out and recorded in [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3 |

## 4. What ships in the public tree

**[Verified conclusion]** The shipped inventory at public head `9218162`
(2027-01-02), from
[ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) and
[game/CREDITS.md](../../game/CREDITS.md):

| Item | Paths in the public tree | Licence | Credit line / notice |
| --- | --- | --- | --- |
| Project Overdrive original work | Root docs and code, `game/src/` original modules, `game/public/london/v001/`, `v004/`, `v005/`, `v007/`, `v008/`, `v009/`, `v009b_interiors/`, `v011/`, `game/public/plates/` | MIT, © 2026 Project Overdrive contributors | Root [LICENCE](../../LICENCE). London folder notice: [game/public/london/NOTICE.md](../../game/public/london/NOTICE.md). Kit manifests state original work. |
| STRADA engine, vehicles and world data | `game/src/` STRADA-derived modules, `game/public/models/`, `game/public/surface/` | MIT, © 2026 Leonxlnx and Strada contributors [S69][S70][S71] | [game/LICENSE](../../game/LICENSE); required line: "Vehicle models, cockpits, props and world assets from Strada by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada, commit 49c6e86), MIT licence." |
| London v006 landmark LOD chains | `game/public/london/v006/` (6 `.bin` meshes, 7 atlas PNGs, `landmarks.json`) | CC0 1.0 [S63] | Derived from 3DMR models 117 (Elizabeth Tower) and 122 (Tower Bridge) by ysimonx [S60][S61] and ambientCG textures [S55]. Modified: LOD chains, atlas bake, Tower Bridge compressed to 244 m, dial emissive mask. Courtesy note: footprint data © OpenStreetMap contributors (ODbL) [S24][S25]. |
| AccuCities TQ3280 NE district blocks | `game/public/london/accucities/AccuCities_TQ3280NE_mid.glb` (32,181 tris, 2k diffuse atlas), `AccuCities_TQ3280NE_far.glb` (7,151 tris, 1k diffuse atlas) | CC BY-SA 4.0 [S101][S102] — not MIT | Free AccuCities Textured Sample (TQ3280) [S99] (Fab listing [S100]); credit line: "3D London sample model by 3D London | AccuCities (TQ3280, NE tile), modified: decimated, diffuse atlas downscaled, recentred and exported to GLB in Blender." Adaptations shared under CC BY-SA 4.0. Used only as mid-range and background blocks 120-180 m outside the road loop. Raw uasset/FBX source is not published. |
| Music: "Hypnothis" and "Water Prelude" | `game/public/sound/Afterglow.mp3`, `game/public/sound/Highline.mp3` | CC BY 4.0 [S64] | Kevin MacLeod (incompetech.com); required credit lines in [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 4, and [game/public/sound/NOTICE.md](../../game/public/sound/NOTICE.md). The files keep the legacy STRADA names. |
| Inter font (Regular, SemiBold) | `game/public/fonts/Inter-Regular.woff2`, `Inter-SemiBold.woff2`, `INTER-LICENSE.txt` | SIL OFL 1.1 [S65] | © 2016 The Inter Project Authors [S74]; licence text kept beside the fonts. |
| Three.js 0.180.0 | Installed from npm by `game/package.json`; notice in `game/THREE-LICENSE.txt` | MIT, © 2010-2025 three.js authors [S72] | Installed from npm; no library code is vendored in this tree. |
| qrcode-generator 2.0.4 | Installed from npm; notice in `game/QR-LICENSE.txt` | MIT, © 2009 Kazuhiko Arase [S73] | Installed from npm; no library code is vendored in this tree. |
| Contributor Covenant 2.1 text | `CODE_OF_CONDUCT.md` (contact section adapted) | CC BY 4.0 [S64] | Contributor Covenant authors [S75]; attribution kept at the end of the file. |

**[Verified conclusion]** The repository root [LICENCE](../../LICENCE) covers
Project Overdrive original work. [game/LICENSE](../../game/LICENSE) covers
STRADA-derived files only and keeps the STRADA MIT notice. Everything under
`game/public/` is MIT under the root licence except the music (CC BY 4.0), the
Inter font (SIL OFL 1.1), the v006 landmarks (CC0 1.0) and the AccuCities
district blocks (CC BY-SA 4.0). [game/README.md](../../game/README.md) states
this boundary.

## 5. What is excluded and why

**[Verified conclusion]** Items left out of the public tree, recorded in
[PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md), section 3, and
[ASSETS_LICENCE.md](../../ASSETS_LICENCE.md):

| Item | Terms | Why it is out |
| --- | --- | --- |
| Mixamo-sourced character files (`elias.glb`, `elias_animations.glb`) | Adobe Mixamo terms [S84]: source rig and animation files may not be shared | Excluded; the game uses stand-in figures. `game/src/campaign/characters.js` is the project's own retargeting code with no rig or animation data. |
| AccuCities raw Unreal `uasset`/`FBX` source | Raw source files kept off the public tree | Only the converted, decimated GLBs are public, under CC BY-SA 4.0. |
| Unreal Engine 4.27.2 project | Mixed third-party and AccuCities material; frozen | Not part of the browser game and not licence-cleared for publication. |
| STRADA brand marks and reference image (`game/brand/`, `game/media/Strada.png`) | Marked **to check** in [game/CREDITS.md](../../game/CREDITS.md) | In doubt, so left out. |
| `game/art/` (Blender scenes and generators) | Marked **to check** | Left out; not needed to run or build the game from the included assets. |
| `game/tools/` (capture and check scripts) | Marked **to check**; one script contains a local-only path | Excluded; the public test suite and build do not use it. |
| `game/FILMS.md` and the upstream STRADA readme | Docs that link excluded folders and film music | Replaced by the public `README.md` and `game/README.md`. |
| Vinish.dev 14 GLBs (CC BY 4.0; 167,338 triangles) | Attribution required; too heavy for props | Staging only; rejected for the public runtime and excluded (F-06). |
| Poly Haven hydrant (86,316 tris) and concrete barrier (80,776 tris) | CC0 1.0 [S54] | Rejected as props because of triangle count (F-07). |
| London source Blender files and build scripts (`assets/london/`) | Project original work | Source files; only the runtime copies are public. |
| Private studio records and non-Markdown pipeline data | Internal | Not part of the public docs or game. |
| Everything marked **to check** in [game/CREDITS.md](../../game/CREDITS.md) | Unknown or unverified | Left out. |

## 6. Datasets compared but not imported

**[Desk research]** These datasets could supply footprints, roads or terrain
for a different map. None is imported into the public London runtime; the
comparison is in [CITY_RECONSTRUCTION.md](CITY_RECONSTRUCTION.md).

| Dataset | Publisher | Licence / terms | Use in this public tree |
| --- | --- | --- | --- |
| OpenStreetMap | OpenStreetMap Foundation [S24] | ODbL 1.0 [S25][S66]; attribution guidelines [S67] | Not loaded. Courtesy note only on the v006 landmark credits ("footprint data © OpenStreetMap contributors (ODbL)"). |
| Overture Maps transportation | Overture Maps Foundation [S27] | ODbL for the transportation theme [S28][S29] | Not imported. |
| Microsoft Global ML Building Footprints | Microsoft [S31] | CDLA-Permissive-2.0 [S30] | Not imported. |
| Ordnance Survey OS Open Roads, OS Terrain 50, OS Open Map Local, OS Data Hub | Ordnance Survey [S32][S33][S34][S35][S36] | Open Government Licence v3.0 [S37][S98]; attribution: "Contains OS data © Crown copyright and database right (year)" | Not imported. |
| London Datastore | Greater London Authority [S38] | Mixed; each dataset page has its own terms | Reference starting point only. |
| Google Open Buildings | Google | Licence text was not clear enough in the research session | Dropped and not cited. |
| AccuCities TQ3280 free sample | 3D London | AccuCities | CC BY-SA 4.0 [S101] per project record | The only third-party city geometry in the public tree: two converted GLBs, mid/background only, outside the loop. |

## 7. Open questions and record gaps

- **[Verified conclusion] Elias licence record.** [game/CREDITS.md](../../game/CREDITS.md)
  says the Elias test model is built with MPFB2 and CC0 MakeHuman assets, while
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) says the
  Mixamo-sourced rig and animations are excluded. Both may be true (base mesh
  vs rig and animation), but the public record does not say so in one place.
  The owner should reconcile the two rows. The hub keeps the character files
  outside the public tree.
- **[Desk research] Licence wording for `docs/research/`.** Section 3 of
  [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) lists
  `docs/research/` among docs-repo internal records marked not published.
  That refers to the private docs repository. This public research hub is
  original MIT work. The owner should clarify the row.
- **[Desk research] Root vs `game/` licence boundary.** The boundary is now
  stated in [game/README.md](../../game/README.md) and
  [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md). The 2027-01-01 open-source
  audit listed asset licence ownership clarity as a finding; the owner should
  confirm the wording closes it.
- **[Desk research] Record gaps.** No licence row for the v004 and v005 kits
  appeared in the 2026-12-21 asset register snapshot; the current public record
  ([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md) and
  [game/CREDITS.md](../../game/CREDITS.md)) lists both as original work and
  their manifests state original work.

## 8. Limits

- **[Verified conclusion]** This hub did not re-audit binary asset contents
  and did not open every vendor licence page. It reads the public licence
  records, kit READMEs and manifests
  ([PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
  [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
  [game/CREDITS.md](../../game/CREDITS.md), kit READMEs). The external URLs in
  the register were checked for resolution, not for legal effect.
- **[Verified conclusion]** This is not legal advice. Where a licence has a
  condition (ODbL share-alike, CC BY-SA 4.0 share-alike, CC BY 4.0
  attribution, OGL attribution, Mixamo no-sharing), the own assessment is in
  the project records cited above.
- **[Desk research]** The Stripe of evidence for the v006 courtesy OSM note is
  not recorded: the public runtime loads no OSM geometry. Treat the note as a
  courtesy credit, not as proof of OSM-derived data in the runtime.
- **[Verified conclusion]** No paid asset is in the project; AccuCities was
  used from its free Textured Sample, and only the converted GLBs are public.

## 9. Decision

**[Verified conclusion]** Keep the licence gate: publish only licence-cleared
files with their credit lines and notices; leave everything else out and
record it. Ship the public kits as original MIT work, v006 landmarks as CC0,
the two AccuCities GLBs as CC BY-SA 4.0 (background and mid-range only), the
music as CC BY 4.0 and the Inter font as SIL OFL 1.1. Do not import open
geodata into the playable route and do not add paid or unknown assets. Recorded
in [TECHNICAL_DECISIONS.md](TECHNICAL_DECISIONS.md), D-05, D-09 and D-10.

Implementation links:

- Root licence: [LICENCE](../../LICENCE); game boundary:
  [game/LICENSE](../../game/LICENSE), [game/README.md](../../game/README.md).
- Licence records: [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
  [ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
  [game/CREDITS.md](../../game/CREDITS.md),
  [game/public/THIRD_PARTY_NOTICES.md](../../game/public/THIRD_PARTY_NOTICES.md).
- London folder notice:
  [game/public/london/NOTICE.md](../../game/public/london/NOTICE.md).
- AccuCities runtime loader and notice:
  [`game/src/london-accucities.js`](../../game/src/london-accucities.js),
  [game/public/london/accucities/README.txt](../../game/public/london/accucities/README.txt)
  (added in public commit `c776e3e`).
- Licence gate and notices in the public tree: commits `da8aaa4`, `6e2899e`,
  `8d8a0fa`.

## 10. Sources

| ID | Title | Publisher | URL | Licence / terms |
| --- | --- | --- | --- | --- |
| S24 | OpenStreetMap | OpenStreetMap Foundation | <https://www.openstreetmap.org/> | ODbL 1.0 |
| S25 | OpenStreetMap copyright and licence | OpenStreetMap Foundation | <https://www.openstreetmap.org/copyright> | ODbL 1.0 |
| S27 | Overture Maps | Overture Maps Foundation | <https://overturemaps.org/> | Per-dataset licences |
| S28 | Attribution and Licensing (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/attribution/> | Explains per-theme licences |
| S29 | Transportation Guide (Overture docs) | Overture Maps Foundation | <https://docs.overturemaps.org/guides/transportation/> | ODbL |
| S30 | Community Data License Agreement — Permissive 2.0 | CDLA | <https://cdla.dev/permissive-2-0/> | CDLA-Permissive-2.0 |
| S31 | Global ML Building Footprints | Microsoft | <https://github.com/microsoft/GlobalMLBuildingFootprints> | CDLA-Permissive-2.0 |
| S32 | OS Data Hub | Ordnance Survey | <https://osdatahub.os.uk/> | OGL v3.0 |
| S33 | OS Open Data downloads | Ordnance Survey | <https://osdatahub.os.uk/data/downloads/open> | OGL v3.0 |
| S34 | OS Open Roads | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-roads> | OGL v3.0 |
| S35 | OS Terrain 50 | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-terrain-50> | OGL v3.0 |
| S36 | OS Open Map Local | Ordnance Survey | <https://www.ordnancesurvey.co.uk/products/os-open-map-local> | OGL v3.0 |
| S37 | Open Government Licence v3.0 | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/> | OGL v3.0 |
| S38 | London Datastore | Greater London Authority | <https://data.london.gov.uk/> | Mixed; check each dataset |
| S54 | Poly Haven licence | Poly Haven | <https://polyhaven.com/license> | CC0 1.0 |
| S55 | ambientCG licence | ambientCG | <https://ambientcg.com/license> | CC0 1.0 |
| S60 | 3DMR model 117 (Elizabeth Tower) | ysimonx / 3DMR | <https://3dmr.eu/model/117> | CC0 1.0 |
| S61 | 3DMR model 122 (Tower Bridge) | ysimonx / 3DMR | <https://3dmr.eu/model/122> | CC0 1.0 |
| S62 | MIT License | Open Source Initiative | <https://opensource.org/license/mit> | MIT |
| S63 | CC0 1.0 Universal | Creative Commons | <https://creativecommons.org/publicdomain/zero/1.0/> | CC0 1.0 |
| S64 | Creative Commons Attribution 4.0 | Creative Commons | <https://creativecommons.org/licenses/by/4.0/> | CC BY 4.0 |
| S65 | SIL Open Font License | Open Font License | <https://openfontlicense.org/> | OFL 1.1 |
| S66 | Open Data Commons Open Database License 1.0 | Open Data Commons | <https://opendatacommons.org/licenses/odbl/1-0/> | ODbL 1.0 |
| S67 | OSMF Licence Attribution Guidelines | OpenStreetMap Foundation | <https://osmfoundation.org/wiki/Licence/Attribution_Guidelines> | Reference only |
| S69 | STRADA repository | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada> | MIT |
| S70 | STRADA commit 49c6e86 | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada/commit/49c6e86> | MIT |
| S71 | STRADA LICENSE | Leonxlnx and Strada contributors | <https://github.com/Leonxlnx/Strada/blob/main/LICENSE> | MIT |
| S72 | three.js repository | Three.js authors | <https://github.com/mrdoob/three.js> | MIT |
| S73 | qrcode-generator repository | Kazuhiko Arase | <https://github.com/kazuhikoarase/qrcode-generator> | MIT |
| S74 | Inter font | Rasmus Andersson / Inter Project Authors | <https://github.com/rsms/inter> | SIL OFL 1.1 |
| S75 | Contributor Covenant | Contributor Covenant authors | <https://www.contributor-covenant.org/> | CC BY 4.0 (project record) |
| S76 | Fab EULA | Fab (Epic Games) | <https://www.fab.com/eula> | Commercial EULA; reference only |
| S77 | Vinish.dev free 3D models | vinish.dev | <https://vinish.dev/free-3d-models/> | CC BY 4.0 per project record; excluded |
| S84 | Mixamo | Adobe | <https://www.mixamo.com/> | Adobe terms; source rig excluded |
| S85 | AccuCities | AccuCities | <https://www.accucities.com/> | Sample terms recorded per project |
| S96 | CC0 1.0 legal code | Creative Commons | <https://creativecommons.org/publicdomain/zero/1.0/legalcode> | CC0 1.0 |
| S97 | CC BY 4.0 legal code | Creative Commons | <https://creativecommons.org/licenses/by/4.0/legalcode> | CC BY 4.0 |
| S98 | Open Government Licence v3.0 (alternative link) | The National Archives (UK) | <https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3> | OGL v3.0 |
| S99 | AccuCities TQ3280 free textured sample | 3D London | AccuCities | <https://accucities.com/product/tq3280-free-textured-3d-london-sample> | CC BY-SA 4.0 per project record |
| S100 | AccuCities Textured Sample (TQ3280) Fab listing | Fab | <https://www.fab.com/listings/201c29d9-7bcb-4339-b921-200178d19601> | Reference only |
| S101 | Creative Commons Attribution-ShareAlike 4.0 | Creative Commons | <https://creativecommons.org/licenses/by-sa/4.0/> | CC BY-SA 4.0 |
| S102 | CC BY-SA 4.0 legal code | Creative Commons | <https://creativecommons.org/licenses/by-sa/4.0/legalcode> | CC BY-SA 4.0 |

Local sources: [PUBLIC_REPO_LICENCES.md](../../PUBLIC_REPO_LICENCES.md),
[ASSETS_LICENCE.md](../../ASSETS_LICENCE.md),
[game/CREDITS.md](../../game/CREDITS.md),
[game/public/THIRD_PARTY_NOTICES.md](../../game/public/THIRD_PARTY_NOTICES.md),
[game/public/london/NOTICE.md](../../game/public/london/NOTICE.md),
[game/public/london/accucities/README.txt](../../game/public/london/accucities/README.txt),
[OVERDRIVE_ART_BIBLE.md](../pipeline/OVERDRIVE_ART_BIBLE.md),
[OVERDRIVE_ASSET_REGISTER.md](../pipeline/OVERDRIVE_ASSET_REGISTER.md),
[OVERDRIVE_LONDON_ART_ASSETS.md](../pipeline/OVERDRIVE_LONDON_ART_ASSETS.md).
