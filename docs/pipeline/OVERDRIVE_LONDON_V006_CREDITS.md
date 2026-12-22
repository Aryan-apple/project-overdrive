# OVERDRIVE London v006 — credits text for the shipped game

Date: 2026-12-22. Source: `docs/knowledge/assets/licences.md` (section "London v006 external assets: owners, credit lines and ready copies"), the ready GLB metadata (checked in three r180 on 2026-12-22, see `OVERDRIVE_LONDON_FREE_ASSETS.md` §6.2) and the runtime v007 manifest. Plain-text copy of the paste block: `assets/london/v006/ready/v1/CREDITS_v006.txt`.

**How to use:** paste the block below into the game credits. Keep one Vinish line for each title that actually ships; delete the lines for titles that do not ship. The CC BY 4.0 lines are required. The CC0 lines are a courtesy only (no credit required).

---

## 1. Paste block (English, final wording)

**London 3D models — Creative Commons Attribution 4.0**

The following models are licensed under Creative Commons Attribution 4.0 (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/ , by vinish.dev (https://vinish.dev/free-3d-models/). They were modified by PROJECT OVERDRIVE: the ground slab or ground base was removed and each model was re-based to y = 0.

"Gothic Riverside Palace" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Gothic Clock Tower" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Medieval Castle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Castle Keep" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Green Iron Bridge" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Twin Tower Bascule Bridge" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Brick Warehouse Row" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Portland Stone Row" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Double Decker Bus" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"City Black Cab" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"Red Phone Box" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"River Tour Boat" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.
"London Westminster Riverside" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground base removed, re-based to y = 0.
"London Tower Bridge and Castle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground base removed, re-based to y = 0.

*(The last two lines are the full reference scenes. Add them only if a scene ships.)*

**Optional courtesy lines — CC0 1.0 sources, no credit required**

Elizabeth Tower and Tower Bridge models: 3DMR (https://3dmr.eu/model/117, https://3dmr.eu/model/122), CC0 1.0 Universal, author ysimonx. Tower Bridge modified by PROJECT OVERDRIVE: transforms baked and scaled to 141 x 303 x 69 m. Footprint data © OpenStreetMap contributors (ODbL).
Surface textures (runtime set v007): Poly Haven (https://polyhaven.com), CC0 1.0 — Asphalt 03 (Dario Barresi, Charlotte Baglioni), Brick Pavement 04 (Charlotte Baglioni), Rollershutter Window 01 (MP).

---

## 2. Which titles map to which ready files

| Credit title | Ready file (`assets/london/v006/ready/v1/`) | LOD grade |
|---|---|---|
| Gothic Riverside Palace | `vinish_london/gothic-riverside-palace_clean_v1.glb` | hero |
| Gothic Clock Tower | `vinish_london/gothic-clock-tower_clean_v1.glb` | mid |
| Medieval Castle | `vinish_london/medieval-castle_clean_v1.glb` | mid |
| Castle Keep | `vinish_london/castle-keep_clean_v1.glb` | mid |
| Green Iron Bridge | `vinish_london/green-iron-bridge_clean_v1.glb` | mid |
| Twin Tower Bascule Bridge | `vinish_london/twin-tower-bascule-bridge_clean_v1.glb` | mid |
| Brick Warehouse Row | `vinish_london/brick-warehouse-row_clean_v1.glb` | backdrop |
| Portland Stone Row | `vinish_london/portland-stone-row_clean_v1.glb` | backdrop |
| Double Decker Bus | `vinish_london/double-decker-bus_clean_v1.glb` | backdrop |
| City Black Cab | `vinish_london/city-black-cab_clean_v1.glb` | backdrop |
| Red Phone Box | `vinish_london/red-phone-box_clean_v1.glb` | hero (prop) |
| River Tour Boat | `vinish_london/river-tour-boat_clean_v1.glb` | backdrop |
| London Westminster Riverside | `vinish_london/london-westminster-riverside_clean_v1.glb` | reference scene |
| London Tower Bridge and Castle | `vinish_london/london-tower-bridge_clean_v1.glb` | reference scene |

CC0, no credit line required: `elizabeth_tower_3dmr117_r4.glb` and `tower_bridge_3dmr122_r4_scaled_v1.glb` (3DMR 117 and 122, author ysimonx, CC0 1.0 Universal). Runtime textures in `runtime_v007/` are split from Poly Haven CC0 assets (no credit required). The Rollershutter graffiti map is excluded and must not ship.

## 3. Notes for the credits owner

- The Vinish credit must state the title, the author, the licence, the licence link and that the model was modified. The lines above do all five. Do not shorten the title or drop the modification note.
- The embedded file metadata already carries the base line in `asset.copyright` and `extras.credit` (`"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`) and a change note in `asset.extras.modifications` ("PROJECT OVERDRIVE 2026-12-22: diorama base removed, re-based to y=0."). The paste block is the in-game wording and is the one to show.
- No Sketchfab model and no Grab3D model is part of this set, so no other credit is owed for v006.
- Table row for `game/CREDITS.md` (house style), if wanted:

| London v006 external 3D assets | `public/london/v006/` (external source: `assets/london/v006/ready/v1/`) | https://vinish.dev/free-3d-models/ ; https://3dmr.eu/model/117 ; https://3dmr.eu/model/122 ; https://polyhaven.com | Vinish.dev models: CC BY 4.0, required credit lines in "London 3D models — Creative Commons Attribution 4.0" above (one line per title shipped). 3DMR models and Poly Haven textures: CC0 1.0, no credit required; courtesy lines listed above. |
