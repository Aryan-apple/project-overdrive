# OVERDRIVE London v006 handoff — chat 7 (sourcing lane → placement/look lane)

Date: 2026-12-22. From: sourcing lane (Buffy). To: Chat 7. Scope: make the v006 external assets ready to enter the game. Placement, road fitting, material merge, LOD wiring and import stay with Chat 7. Nothing here is imported, placed or in a map; no game code, shader, map or canon file was edited.

**Read this first:** the ready files are cleaned copies in `assets/london/v006/ready/v1/`. The two landmarks now have LOD chains with one 1024 atlas and one material each in `ready/landmarks/` (section 6b). The originals in `models/` are unchanged. Do not import the mixed runtime atlas pages as-is (section 4).

---

## 1. Ready files (16 items, 19,201,024 B)

Base path for all paths: `assets/london/v006/ready/v1/`. Size is glTF space X width × Y height × Z depth/length in metres, +Y up. Machine-readable copy of this table: `ready/v1/ready_manifest.json`; per-file strip/scale logs: `ready/v1/logs/*.json`.

| Ready file | What it is | Tris | LOD grade | Size X × Y × Z (m) | Maps / materials | Notes |
|---|---|---:|---|---|---|---|
| `elizabeth_tower_3dmr117_r4.glb` | Elizabeth Tower (Big Ben) landmark, 3DMR 117 rev 4 | 6,194 | **hero** | 16.58 × 96.5 × 16.58 | 10 × 1024, 5 mats | CC0, no credit. Byte-identical copy of the source. Bounds y −0.5 to 96.0 (0.5 m pier base below ground is part of the model). |
| `tower_bridge_3dmr122_r4_scaled_v1.glb` | Tower Bridge landmark, 3DMR 122 rev 4 | 9,184 | **hero** | 141.0 × 69.0 × 303.0 | 10 × 1024, 4 mats | CC0, no credit. Rescaled to 141 × 303 × 69 m; transforms baked to metres +Y up. Bounds y −4.0 to 65.0 (submerged pier base kept). See section 3 for the length note. |
| `vinish_london/gothic-riverside-palace_clean_v1.glb` | Gothic Riverside Palace (Parliament-style river range) | 19,558 | **hero** | 271.3 × 118.0 × 63.61 | 4 × 1024, 7 mats | CC BY 4.0, credit required. Ground slab removed, re-based to y = 0. Merge the 7 materials into masonry/trim families at import. Own-design, not a Parliament replica. |
| `vinish_london/gothic-clock-tower_clean_v1.glb` | Gothic Clock Tower (stylised own-design) | 2,356 | **mid** | 14.4 × 101.6 × 14.4 | 4 × 1024, 7 mats | CC BY 4.0, credit. Ground slab removed, y = 0. Not the Elizabeth Tower replica; backdrop option. |
| `vinish_london/green-iron-bridge_clean_v1.glb` | Green Iron Bridge (122 × 32 m arch bridge) | 9,650 | **mid** | 122.0 × 10.58 × 32.39 | 6 × 512, 5 mats | CC BY 4.0, credit. Water slab removed, deck footways kept, y = 0. Deck at y 5.8–6.55 m with its own Asphalt; not fitted to the London road profile. |
| `vinish_london/twin-tower-bascule-bridge_clean_v1.glb` | Twin Tower Bascule Bridge (31 × 217 × 73 m) | 10,900 | **mid** | 31.4 × 73.0 × 216.8 | 6 × 512, 8 mats | CC BY 4.0, credit. Water slab removed, deck footways kept, y = 0. Deck at y 8.8–9.4 m; not fitted to the road profile. |
| `vinish_london/medieval-castle_clean_v1.glb` | Medieval Castle (Tower of London–style mass) | 22,073 | **mid** | 148.96 × 42.35 × 130.96 | 2 × 512, 4 mats | CC BY 4.0, credit. Ground slab removed, y = 0. |
| `vinish_london/castle-keep_clean_v1.glb` | Castle Keep (43 m keep) | 2,348 | **mid** | 43.49 × 42.35 × 39.49 | 2 × 512, 4 mats | CC BY 4.0, credit. Ground slab removed, y = 0. Companion to Medieval Castle. |
| `vinish_london/portland-stone-row_clean_v1.glb` | Portland Stone Row (24 m terrace row) | 387 | **backdrop** | 24.0 × 22.36 × 16.77 | 14 × 512, 7 mats | CC BY 4.0, credit. Ground slab removed, y = 0. Too coarse for near frontage; far street wall / LOD1–2. |
| `vinish_london/brick-warehouse-row_clean_v1.glb` | Brick Warehouse Row (28.8 m brick row) | 513 | **backdrop** | 28.8 × 27.75 × 18.42 | 8 × 512, 5 mats | CC BY 4.0, credit. Ground slab removed, y = 0. Far street wall / Docklands background. |
| `vinish_london/double-decker-bus_clean_v1.glb` | Double Decker Bus | 820 | **backdrop** | 2.61 × 4.26 × 11.36 | flat colours, 6 mats, 0 maps | CC BY 4.0, credit. Ground slab removed, y = 0. Far or parked traffic colour only (hero traffic band is 12–15k tris). |
| `vinish_london/city-black-cab_clean_v1.glb` | City Black Cab | 572 | **backdrop** | 1.93 × 1.86 × 4.77 | flat colours, 7 mats, 0 maps | CC BY 4.0, credit. Ground slab removed, y = 0. Far or parked traffic only. |
| `vinish_london/red-phone-box_clean_v1.glb` | Red Phone Box | 1,480 | **hero** (prop) | 0.98 × 2.73 × 0.98 | flat colours, 2 mats, 0 maps | CC BY 4.0, credit. Ground slab removed, y = 0. Under the 3k prop budget; usable at kerbside close range. |
| `vinish_london/river-tour-boat_clean_v1.glb` | River Tour Boat | 163 | **backdrop** | 34.0 × 4.4 × 6.6 | flat colours, 5 mats, 0 maps | CC BY 4.0, credit. Water slab removed, y = 0. Moored / Thames silhouette. |
| `vinish_london/london-westminster-riverside_clean_v1.glb` | Full scene "London Westminster Riverside" (pack assembly) | 41,002 unique / 134,994 drawn | **reference** | 400.97 × 124.11 × 334.7 | 30 maps ≤1024, 42 mats, 267 mesh objects | CC BY 4.0, credit. Ground mesh removed (embankment, roads, square, water), y = 0. Layout reference only; do not place as one asset. |
| `vinish_london/london-tower-bridge_clean_v1.glb` | Full scene "London Tower Bridge and Castle" (pack assembly) | 48,347 unique / 148,646 drawn | **reference** | 460.4 × 73.2 × 464.7 | 34 maps ≤512, 50 mats, 360 mesh objects | CC BY 4.0, credit. Ground mesh removed (roads, banks, water), y = 0. Layout reference only; do not place as one asset. |

LOD grade key: **hero** = close camera / LOD0 (under 120 m): landmark or under-3k prop. **mid** = 120–350 m LOD1 band, or secondary near building. **backdrop** = 350 m+, LOD2/skyline, far or parked filler. **reference** = full pack assembly for layout reference; not a placeable piece.

"Tris" is the unique triangle count in the GLB. "Drawn" (scenes) is the Blender evaluated count including instanced nodes.

---

## 2. Licences and the exact credit lines to show in-game

Full rows (source page, licence, author, files): `docs/knowledge/assets/licences.md`, section "London v006 external assets: owners, credit lines and ready copies (checked 2026-12-22)". Paste-ready credits text: `docs/pipeline/OVERDRIVE_LONDON_V006_CREDITS.md` and `ready/v1/CREDITS_v006.txt`.

| Source | Ready files | Licence | Author | Credit line as it must appear in the game |
|---|---|---|---|---|
| 3DMR model 117 rev 4, `https://3dmr.eu/model/117` | `elizabeth_tower_3dmr117_r4.glb` | CC0 1.0 Universal | ysimonx | **None required.** (Record only: footprint data © OpenStreetMap contributors, ODbL.) |
| 3DMR model 122 rev 4, `https://3dmr.eu/model/122` | `tower_bridge_3dmr122_r4_scaled_v1.glb` | CC0 1.0 Universal | ysimonx | **None required.** (Same OSM footprint note; state the scale change in the asset record.) |
| Vinish.dev, pack `london-westminster-riverside` and `london-tower-bridge` | 14 `vinish_london/*_clean_v1.glb` | **CC BY 4.0**, credit required | vinish.dev | `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified by PROJECT OVERDRIVE: ground slab removed, re-based to y = 0.` Use the title from the table in section 1. For the two scenes write "ground base removed". |

- Each cleaned Vinish GLB keeps the original credit line in `asset.copyright` / `extras.credit` and adds `asset.extras.modifications`.
- Poly Haven picks (runtime atlases, HDRI) are CC0 1.0, no credit required. The Rollershutter graffiti map is excluded and must not ship.
- Vinish credit must be visible in the shipped credits list (one line per title used). The titles are: Gothic Clock Tower, Gothic Riverside Palace, Green Iron Bridge, Twin Tower Bascule Bridge, Brick Warehouse Row, Portland Stone Row, Medieval Castle, Castle Keep, Double Decker Bus, City Black Cab, Red Phone Box, River Tour Boat, London Westminster Riverside, London Tower Bridge and Castle.

---

## 3. What was changed in the ready copies

- **Ground slabs:** removed from all 12 Vinish pieces (12–24 tris each: `Base_Earth` with `Sidewalk` / `Paving` / `Asphalt` / `Mall_Grass`, or `Water_Canal` for the two bridges and the boat). Bridge deck footpaths stay. Pieces re-based to y = 0 (root shift −0.4 to −0.95 m). Unused slabs' meshes/materials/images dropped, BIN repacked.
- **Scenes:** the ground node and its whole mesh removed (`london-tower-bridge`: `River_Banks_And_Roads`, 2,934 tris → 56 → 50 materials, 44 → 34 images, re-based −3.0 m; `london-westminster-riverside`: `River_Embankments_And_Square`, 3,983 tris → 47 → 42 materials, 38 → 30 images, re-based −4.2 m). 48,347 and 41,002 unique tris remain.
- **Tower Bridge scale:** baked the root rotation (−90° X) and 0.001 scale into world metres +Y up. Source bounds 140.998 × 69.0 × 303.328 m → target 141.00 (X) × 303.00 (Z, length) × 69.00 (Y, height) m. Scale factors X 1.000014, Y 1.0, Z 0.998919. New bounds [−70.616, −4.0, −151.223] to [70.384, 65.0, 151.777]. File 2,786,640 → 2,786,592 B.
- **Length note:** the published real Tower Bridge length is 244 m between abutments. At 303 m the model's deck reads about 24 % long against the real river span. It is the model's own proportion, kept at the headmaster's 303 m target. Decide at placement whether to use 303 m as is or compress it.
- **Blender re-check:** all 16 ready files load and render in Blender 5.3.1 EEVEE with no error (`ready/v1/logs/blender_verify_ready_v1.txt`, previews `previews/ready_v1/*.png`). Previews of Tower Bridge scaled, Brick Warehouse Row, Red Phone Box, both scenes, Medieval Castle, Portland Stone Row and Gothic Riverside Palace were viewed: clean, no slab, sitting at y = 0.
- **Not touched:** the originals in `models/`, every other v006 file, the runtime atlases, all game code, shaders, map, canon.

---

## 4. Runtime atlases: test result and the import rule

The three 2048² atlases in `v006/runtime/` were tested in the real renderer: three r180 from `game/node_modules/three/build`, WebGL2 in Microsoft Edge (ANGLE D3D11, AMD Radeon Pro 5300M). Full numbers: `docs/pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md` §5.1; raw data `ready/v1/logs/atlas_three_test.json`; sample render `previews/atlas_three_test.png`.

1. **Rect decode is exact.** All 9 tiles decode to the right quadrant (max diff 0) with the manifest rect UVs, default `flipY`, ClampToEdge and a linear page. Shader sRGB decode on albedo only is within 1/255.
2. **Load the page linear.** The current `london-pack.js` whole-page sRGB load breaks normal and ORM tiles (e.g. road normal mean [126.5, 126.3, 254.0] → [54.2, 54.2, 253.2]; shutter ORM [211.4, 168.8, 253.8] → [196.7, 102.8, 252.7]). Decode sRGB for the albedo tile in the shader, or split pages per map type.
3. **Flush 2 × 2 tiles bleed under mips.** A texel inside an internal edge reaches the neighbour from LOD 2 (pavement normal already at LOD 1); 43–75 levels off at LOD 2, 65–124 at LOD 4. At LOD 11 (1 × 1 page) every tile centre is the 4-quadrant mix.
4. **The current `tileUV` pattern is unsafe on this page.** The `fract()` derivative spike pulls page neighbours into the seam: worst seam pixel diff 25 (road), 37 (pavement), 74 (shutter albedo) levels. Tiled render at 32 px per tile: 3.4–10.7 % bad pixels; at 4 px per tile: 25 % (max 65–125 levels).
5. **Guarded sampler** (3.5 % inset + `textureGrad` from the un-fractured UV + LOD cap 6) fixes seam and edge bleed for road and pavement at 32, 16 and 8 px per tile (0.0 % bad), but fails once a tile is under 8 px on screen (25–100 % bad at 4 and 2 px), and the 3.5 % inset zooms the high-contrast shutter slats.

**Ruling taken (headmaster, 2026-12-22): split it, do not use the mixed page. Done — runtime set v007.**

- Path: `assets/london/v006/runtime_v007/` — 9 textures of 1024 × 1024 (10.0 MB of PNG, 11,303,053 B) + manifest `london_v006_runtime_manifest_v007.json`. The old `runtime/` keeps the v1 mixed pages unchanged; do not import them.
- One purpose per texture: `<family>_albedo` (sRGB), `<family>_normal` (linear, OpenGL +Y up), `<family>_orm` (linear, R AO / G roughness / B metal); families `road`, `pavement`, `facade_shutter`. No grey reserved area. World tile unchanged (2.0 m road and pavement; 2.0 m nominal shutter panel).
- Every texture: content 1008 × 1008 at px (8, 8) — content rect UV `[0.0078125, 0.0078125, 0.9921875, 0.9921875]` — with an 8 px wrap-around gutter. Load albedo with `SRGBColorSpace`, normal and ORM with `NoColorSpace`; `RepeatWrapping`, `LinearMipmapLinearFilter`, `generateMipmaps = true`, anisotropy 4, `flipY = true`. Plain mips work; no LOD cap.
- **How to sample a repeat in the LDN1 importer / shader:** map surface UV into the content rect and repeat inside it with `fract`, using `textureGrad` with the gradient of the un-fractured UV scaled by the content rect size (0.984375): `uvT = uv * N; g = dFdx(uvT), dFdy(uvT); f = fract(uvT); auv = mix(cRect.xy, cRect.zw, f); c = textureGrad(tex, auv, g * 0.984375, g * 0.984375)`. Single tile: just `texture(tex, mix(cRect.xy, cRect.zw, uv))`. Do **not** repeat the full 0..1 texture: that shows the 16 px gutter strip per repeat (measured seam error 4–255 levels).
- Tested in three r180 WebGL2 (`ready/v1/logs/atlas_v007_three_test.json`, numbers in `OVERDRIVE_LONDON_FREE_ASSETS.md` §5.2): content rect and gutters exact; sRGB albedo within 1/255; 1 × 1 mip = own tile mean within 2.2 levels; tiled render at 32 / 16 / 8 / 4 / 2 px per tile: 0 % bad pixels for road and pavement, ≤ 9.2 % for the crisp shutter ORM at 32 px (1024 → 1008 resample, not bleed), 0 % at 4 px and below. Naive `fract` without `textureGrad` is worse at 16–4 px; use the recipe.
- Size: 11.30 MB on disk (old 11.87 MB, −4.78 %); GPU estimate with mips 50.33 MB (old 67.11 MB, −25.0 %). Fits the `OVERDRIVE_PERF_STRATEGY.md` per-page rule and the 520 MB High gate (318–327 MB estimated). Inside the 64 MB London atlas design budget alone (50.33 MB), but not together with the v001 pack (61.1 MB): load only the families used (one family = 16.78 MB) and retire what they replace.
- Keep the STRADA wet-road shader and London LUT sky; the HDRI stays reference only.

---

## 5. Checks done on the ready GLBs in three r180 (2026-12-22)

All 16 ready GLBs were loaded with the game's three r180 + `GLTFLoader` in a separate worktree (`game_wt_v006_assets`, detached `cd7b183`; the main game copy was not written). Log: `ready/v1/logs/glb_three_check.json`; contact sheet: `previews/ready_v1/glb_three_sheet.png` (viewed).

- 16 / 16 load, 0 page errors, 0 console warnings; 3–89 ms each.
- Upright and bounds match `ready/v1/ready_manifest.json` within 0.0004 m on every axis; min y = 0 for all 12 Vinish pieces and the 2 scenes; pier bases kept on purpose: Elizabeth Tower −0.5 m, Tower Bridge −4.0 m.
- Triangles exact: pieces 163–22,073; scenes 41,002 unique / 134,994 drawn and 48,347 unique / 148,646 drawn.
- Textures on: 130 / 130 embedded images decoded (1024 px max on the two landmarks, palace, clock tower and Westminster scene; 512 px elsewhere); base-colour maps `SRGBColorSpace`, normal maps linear, no textured mesh without UVs; Vinish pieces carry base colour + normal maps only (no ORM maps). The bus, cab, phone box and boat are flat-colour (0 images).
- Credit line in place: all 14 Vinish GLBs carry `asset.copyright` and `asset.extras.credit` = `"<Title>" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0`, plus `extras.title`, `author`, `license`, `licenseUrl`, `source`, `modifications`. The 3DMR pair carries no credit fields (CC0); Tower Bridge has `asset.extras.modifications`.
- No breakage found. Visual sheet: every model upright, textured, standing on the y = 0 ground plane.

## 6. Credits text for the shipped game

Paste-ready: `docs/pipeline/OVERDRIVE_LONDON_V006_CREDITS.md` (§1 paste block, §2 title-to-file map). Plain copy: `ready/v1/CREDITS_v006.txt`. It holds the 14 Vinish CC BY 4.0 lines (12 pieces + 2 scenes; keep one line per title that ships) and optional CC0 courtesy lines (3DMR pair with the OpenStreetMap ODbL footprint note, Poly Haven surfaces).

## 6b. Landmark LOD chains for placement (`ready/landmarks/`, v2 2026-12-22)

Base path: `assets/london/v006/ready/landmarks/`. **Use the v2 files** (`*_v2.glb`, manifest `landmarks_manifest_v2.json`, logs `logs/landmark_build_v2.json`, `logs/landmarks_three_check_v2.json` + `_stdout.txt`); v1 files stay in the folder for reference (`docs/pipeline/OVERDRIVE_LONDON_FREE_ASSETS.md` section 6.3). Sources: the ready copies in `ready/v1/` (read-only). CC0 (3DMR / ambientCG), no credit line needed; courtesy note: footprint data © OpenStreetMap contributors (ODbL).

| Landmark | LOD | File | Tris v1 -> v2 | Budget | Share of LOD0 | Bytes v2 | Bounds X × Y × Z (m) |
|---|---:|---|---:|---:|---:|---:|---|
| Elizabeth Tower | 0 | `elizabeth_tower_lod0_v2.glb` | 6,194 -> 6,194 | 15,000 | 100 % | 3,097,792 | 16.578 × 96.5 × 16.578 |
| | 1 | `elizabeth_tower_lod1_v2.glb` | 1,452 -> 1,452 | 1,500 | 23.4 % | 2,843,280 | 16.578 × 96.5007 × 16.578 |
| | 2 | `elizabeth_tower_lod2_v2.glb` | 556 -> 598 | < 600 | 9.7 % | 2,721,392 | 16.578 × 96.5028 × 16.578 |
| Tower Bridge | 0 | `tower_bridge_lod0_v2.glb` | 9,184 -> 9,184 | 15,000 | 100 % | 3,543,748 | 141.0 × 69.0 × 303.0 |
| | 1 | `tower_bridge_lod1_v2.glb` | 1,406 -> 1,492 | 1,500 | 16.2 % | 2,924,648 | 141.0 × 69.0182 × 303.0 |
| | 2 | `tower_bridge_lod2_v2.glb` | 519 -> 567 | < 600 | 6.2 % | 2,794,672 | 141.0 × 69.0182 × 303.0 |

- **Pivot and base:** unchanged from v1: origin at the footprint centre (x = 0, z = 0), lowest vertex at y = 0 on all three LODs (three r180: pivot deviation 0, min y 0 on all six v2 GLBs). Tower Bridge scale stays locked at 141 × 303 × 69 m (LOD1/LOD2 69.02 m).
- **One material each:** `landmark_elizabeth_tower_v2`, `landmark_tower_bridge_v2`. Elizabeth Tower adds a fifth 1024² page, `atlas/elizabeth_tower_emissive_1024_v2.png` (sRGB mask in the same atlas UV space, lit only on the 8 dial-glass discs, 8,075 B), bound as `emissiveTexture` with `emissiveFactor` [1,1,1] and `KHR_materials_emissive_strength` 1.8 in all three LODs (three r180 GLTFLoader sets `emissiveIntensity` = 1.8 on load). Albedo / normal / ORM pages are byte-identical to v1. GPU estimate: 4 × 5.59 = 22.37 MB (Elizabeth Tower) + 3 × 5.59 = 16.78 MB (Tower Bridge) = 39.15 MB both.
- **Three r180 check v2:** 6 / 6 load, 0 console errors/warnings, tris exact, 1 material each, maps 1024 with the right colour spaces, ET emissive map present with `emissiveIntensity` 1.8 at load (TB none), bounds and pivot ok (`logs/landmarks_three_check_v2.json`).
- **Previews v2 (viewed):** `previews/elizabeth_tower_night_noflood_v2.png` (night rig, floodlights off: only the dials glow), `elizabeth_tower_night_v2.png` (floodlights + dial mask on; compare `elizabeth_tower_night_v1.png`), `elizabeth_tower_dusk_v2.png` (dusk, lamps off), `tower_bridge_dusk_v2.png`, `tower_bridge_night_v2.png`, `elizabeth_tower_lods_v2.png`, `tower_bridge_lods_v2.png`.
- **LOD notes:** Elizabeth Tower LOD2 keeps the corner chamfer, cornice and balustrade (bounds match LOD0), dial glass / frames / hands are clean; UV/AO repair removes the black slashes seen in v1. Tower Bridge LOD1/LOD2 walkways are truss member boxes (5 boxes = 60 tris, 3 boxes = 36 tris each) instead of convex hulls; LOD1/LOD2 height 69.02 m.
- **Day/night:** `emissiveIntensity` = 0 by day, 1.8 at night (as previewed); the import/look stage sets it from the night factor.
- **Old ready/v1 landmark files:** keep for reference; the v2 LOD chains in `ready/landmarks/` replace them for import.

**Placement recommendation (metres from the loop; read-only probe of `game/src/maps/london.js` on 2026-12-22, no map edit; full numbers in `landmarks_manifest_v2.json` -> `placementNotes`):**
- Frame: `roadPoint(d, l)`: d = loop distance along the road centre line (LENGTH 3,300 m), +l = right of travel, y = road altitude; pavement edge l = 9.0 m, kerb l = 4.585 m; yaw `rotation.y` = −heading(d) for a +Z-front model.
- **Elizabeth Tower:** d = 1,140 m, right side, footprint centre l = +19.8 m (footprint 16.58 × 16.58 m; d 1,131.7–1,148.3, l 11.51–28.09, 2.51 m behind the pavement edge); world centre (487.71, 22.59, 866.02); heading 84.56°, yaw −84.56°; base y = road altitude 22.59 m; inside map gap [1115, 1170] right; the placeholder (d 1,140, l 16, front 11.5 m) matches the model front 11.51 m.
- **Tower Bridge — recommendation: 244 m, not 303 m:** the GLB AABB is 141 × 303 × 69 m, but the deck axis runs diagonally inside it (22.52° off Z); deck-aligned length 320.74 m, deck width 19.26 m, piers 57.72 m wide, towers 82.66 m apart, deck top 13.6 m at the ends / 13.9 m at the portals / 11.5–12.4 m between the towers above the pivot base, waterline 4.0 m. As delivered: yaw = 22.52° − heading(d). **Compress to 244 m along the deck axis** (rotate the mesh −22.52° about Y, scale Z × 0.7607): deck 19.26 m × 244.0 m, piers 57.72 m, height 69.0 m, towers 62.9 m apart, water gap about 43 m. **Place at centre d = 1,594 m, l = 0** (ends d 1,472–1,716; chord (761.40, 691.87) -> (834.97, 459.86), chord length 243.39 m, chord heading 17.59°, midpoint (798.19, 575.87)); road deviation −3.45..+3.42 m from the chord (fits the 19.26 m deck); road heading at 1,594 = 15.90°, altitude 21.81 m; yaw −15.90°; base y = road altitude − 12.0 = 9.81 m (bascule near road level, ends about +1.5 m ramp; or ramp the road +12 m). River 90 m wide, centred 1,594 -> d 1,549–1,639; both compressed piers (d 1,552–1,567 and 1,611–1,631) in the water; towers at d 1,560.2 and 1,623.1.
- **Why not 320.7 m as-is:** best centre d 1,590; road deviation −8.42..+9.16 m from the chord, outside the 19.26 m deck -> road edge leaves the deck.
- **Why not d 1,650–1,770 (track doc section 2.2; sector 4 starts at 1,650):** the road bends 29° there (heading 15.9° → 44.7°, R ≈ 150 m at d 1,730); 244 m centred at 1,710 is 26.1 m off the road, 320.7 m is 38.2 m off. Moving the crossing to d 1,472–1,716 is a Chat 13 / headmaster decision; the track doc was not edited.

## 7. Open items

- **Placement and road fit** — Chat 13 / headmaster: use the section 6b numbers; the Tower Bridge crossing move (d 1,472–1,716) and the 244 m compression are decisions / import steps (the v2 GLBs keep the 141 × 303 × 69 m lock). The other bridges (Green Iron, Twin Tower) have their own deck heights and are not cut to the London road profile.
- **Landmark import** — the v2 LOD chains in `ready/landmarks/` await the LDN1 importer; LOD bands 120 m / 350 m / 900 m per `OVERDRIVE_LONDON_RENDERING.md`. The dial emissive map is in the ET v2 GLBs (`emissiveIntensity` 1.8 at load): the importer / look stage must set `emissiveIntensity` = 0 by day and scale by the night factor at night.
- **Material merge / grade** — Vinish pieces carry 2–8 materials each and painted textures in a fairly colourful palette; they need merging and the London grade/tint at bake.
- **Atlas import route** — LDN1 importer does not exist yet; use runtime set v007 with the recipe in section 4.
- **Sketchfab 57 candidates** — wait on Aryan's login; nothing downloaded, measured or staged.
- **Grab3D** — blocked (ruling: no AI-generated content); stays in the rejected list in `OVERDRIVE_LONDON_FREE_ASSETS.md` §2.5.
- **Credits UI** — the paste-ready text exists (section 6); adding it to the shipped credits list and any in-game credits screen is still open.
- **Not tested** — no ready file, texture or landmark LOD has been imported into the game pack (no LDN1 importer), no perf-probe run for the landmarks, no night-street look test in the game.
