# Asset licence map

This file maps the asset groups in the public tree to their licence, source
and credit. The full third-party inventory, including excluded items, is in
[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md). The notices that ship with
the built game are in [game/public/THIRD_PARTY_NOTICES.md](game/public/THIRD_PARTY_NOTICES.md).

## Shipped assets

| Asset group | Paths | Licence | Source and credit |
| --- | --- | --- | --- |
| Project Overdrive original work | `game/src/` (original code), `game/public/london/v001/`, `v004/`, `v005/`, `v007/`, `v008/`, `v009/`, `v009b_interiors/`, `v011/`, `game/public/plates/` | MIT, © 2027 Project Overdrive contributors | Made for this project by our own scripts; original PROJECT OVERDRIVE work. Root [LICENCE](LICENCE). The v006 landmarks are CC0 (row below). |
| STRADA-derived engine and assets | `game/src/` (STRADA-derived modules), `game/public/models/`, `game/public/surface/` | MIT, © 2026 Leonxlnx and Strada contributors | [Strada](https://github.com/Leonxlnx/Strada) commit `49c6e86`. Notice in [game/LICENSE](game/LICENSE). Credit: "Vehicle models, cockpits, props and world assets from Strada by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada, commit 49c6e86), MIT licence." |
| Music track 1 | `game/public/sound/Afterglow.mp3` | CC BY 4.0 | "Hypnothis" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/. The file keeps the legacy STRADA name. |
| Music track 2 | `game/public/sound/Highline.mp3` | CC BY 4.0 | "Water Prelude" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/. The file keeps the legacy STRADA name. |
| Inter font | `game/public/fonts/Inter-Regular.woff2`, `Inter-SemiBold.woff2` | SIL Open Font License 1.1, © 2016 The Inter Project Authors | https://github.com/rsms/inter. Licence text in [game/public/fonts/INTER-LICENSE.txt](game/public/fonts/INTER-LICENSE.txt). |
| London v006 landmarks | `game/public/london/v006/` | CC0 1.0 | Derived from 3DMR models 117 (Elizabeth Tower) and 122 (Tower Bridge) by ysimonx, https://3dmr.eu/model/117 and https://3dmr.eu/model/122; ambientCG textures, https://ambientcg.com. Courtesy note: footprint data © OpenStreetMap contributors (ODbL). |
| London sky atlas v012 | `game/public/london/v012_sky/` | CC0 1.0 | Three Poly Haven HDRIs, https://polyhaven.com: `kloofendal_overcast_puresky` (day), `kloppenheim_01_puresky` (dusk) and `kloppenheim_07_puresky` (night). Resampled and packed into one atlas by our own script. No credit required; courtesy credit to Poly Haven. No AI images, no brands. Source URLs and SHA-256 are in the kit manifest and README. |
| London facade pages v012 | `game/public/london/v012_facades/` | CC0 1.0 (5 tiles) and MIT (original glass tile) | Five Poly Haven texture sets, https://polyhaven.com: `brick_wall_10`, `yellow_bricks`, `seaworn_sandstone_brick`, `painted_plaster_wall` and `painted_worn_brick` (CC0 1.0, no credit required, courtesy credit to Poly Haven). The `glass_grid` tile is original v008 work by our own scripts (MIT). Graded, packed and recorded by our own script. No AI images, no brands. |
| AccuCities London district blocks | `game/public/london/accucities/` | CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ | Free AccuCities Textured Sample (TQ3280), https://accucities.com/product/tq3280-free-textured-3d-london-sample. Credit: "3D London sample model by 3D London | AccuCities (TQ3280, NE tile), modified: decimated, diffuse atlas downscaled, recentred and exported to GLB in Blender." Adaptations shared under CC BY-SA 4.0. These GLBs are not MIT. |
| Three.js runtime dependency | Installed from npm by `game/package.json` | MIT, © 2010-2025 three.js authors | https://threejs.org/. Notice in [game/THREE-LICENSE.txt](game/THREE-LICENSE.txt). |
| qrcode-generator runtime dependency | Installed from npm by `game/package.json` | MIT, © 2009 Kazuhiko Arase | https://github.com/kazuhikoarase/qrcode-generator. Notice in [game/QR-LICENSE.txt](game/QR-LICENSE.txt). |

The repository root [LICENCE](LICENCE) covers Project Overdrive original work.
[game/LICENSE](game/LICENSE) covers STRADA-derived files only; it keeps the
STRADA MIT notice. Everything under `game/public/` is MIT under the root
LICENCE, except the music (CC BY 4.0), the Inter font (SIL OFL 1.1), the
London v006 landmarks (CC0 1.0), the v012 sky atlas (CC0 1.0), the five CC0
tiles in the v012 facade pages (CC0 1.0), the AccuCities district blocks
(CC BY-SA 4.0) and any licensed file listed in this file. See
[game/README.md](game/README.md).

## Per-folder notices

- `game/public/models/NOTICE.md`
- `game/public/surface/NOTICE.md`
- `game/public/london/NOTICE.md`
- `game/public/plates/NOTICE.md`
- `game/public/sound/NOTICE.md`
- `game/public/fonts/NOTICE.md` (plus `INTER-LICENSE.txt`)
- `game/public/THIRD_PARTY_NOTICES.md` (copied to `dist/THIRD_PARTY_NOTICES.md` at build)

## Not in the public tree

Items that are not licence-cleared for publication are listed in
[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md), section 3. They include the raw
AccuCities Unreal source files and Mixamo-sourced character files, STRADA brand
marks and the private studio tools and source folders. The converted AccuCities
district GLBs are published under CC BY-SA 4.0 (row above and
[PUBLIC_REPO_LICENCES.md](PUBLIC_REPO_LICENCES.md)). No paid asset is in the project.
