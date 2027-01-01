# STRADA look v2 - handover for Chat 6 (track) and Chat 7 (cars/props)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Look v2 is the wet forest-bend evening look. Target picture: `assets/reviews/strada/` reference `Strada.png`
(attached by Aryan, stored in `.cloud-attachments/`). All look v2 assets sit under `/Game/Strada/`.
`Content/Maps/London/London.umap`, all London assets and `Content/Maps/Strada/StradaTrack.umap` were not changed.

Test scene: `Content/Maps/Strada/Test_StradaLook.umap` (owned by the Look work, rebuilt for look v2).
Builder scripts: `tools/strada/ue_build_lookv2.py` (materials + instances), `tools/strada/ue_build_lookv2_map.py`
(test scene), `tools/strada/ue_lookv2_tune.py` (light/fog/post values), `tools/strada/ue_capture.py` (review shots).
Textures + credits: `docs/pipeline/strada_textures_manifest.json` (32 items; section `cc0_section` lists all CC0 sources).

## 1. New material masters (`/Game/Strada/Materials/`)

| Master | Use | Notes |
| --- | --- | --- |
| `M_Strada_Road_WetV2` | Wet road | Full port of STRADA `surface.js roadFrag`: asphalt grain, wear, shoulder gutter, edge lines, centre dashes, wet darkening, puddle mask, roughness 0.035 inside puddles. Needs UV0 as in `STRADA_WORLD_BUILD.md` (u across 0..1 over 8.4 m, v = d / 8 m). Needs Screen Space Reflections ON in the map post process for the mirror puddles. |
| `M_Strada_Signs` | Sign faces | `T_Strada_SignAtlas` 4x4 atlas, 256 px cells: 0 yellow chevron, 1 warning, 2 speed, 3 tunnel, 4 distance, 5 direction, 6 foot, 7 red reflector, 8 white reflector. Scalar `Tile` picks the cell (0..8). Small emissive for retroreflection. Put it on a face quad / plane with UV0 0..1 per sign. |
| `M_Strada_Steel` | Guardrails, posts, sign posts, lamp poles | World-space galvanised steel with weather streaks. |
| `M_Strada_Lamp` | Lenses / lamps (emissive) | Emissive colour x intensity. |
| `M_Strada_Bark_Birch` | Birch trunks | CC0 `cgbookcase BirchBark01`. |
| `M_Strada_Bark_Broadleaf` | Broadleaf trunks | CC0 Poly Haven `bark_brown_02` diff + ARM. |
| `M_Strada_Foliage_Broadleaf`, `_Birch`, `_Bush`, `_Fern` | Tree canopies, bushes, ferns | Masked, two-sided foliage shading. CC0 leaf-card atlases (ambientCG LeafSet024 + LeafSet022). Scalar `CardIndex` picks one card (0..7). Put each card on a vertical plane, UV0 0..1. |
| `M_Strada_MossRock` | Mossy rocks / boulders | CC0 Poly Haven `mossy_rock` diff + ARM with moss boost and damp roughness. Uses UV0 (tiling scale inside the material, 1.6). |
| `M_Strada_Ground_Forest` | Forest floor, valley hillsides, earth banks | CC0 `T_Strada_CC0_MossRock` diff + ARM tiled as dark mossy earth. Scalars `Tiling` (per plane UV0), `Damp`, `Specular`; vector `Tint`. |
| `M_Strada_MountainRing` | Distant hills ring | Unlit hazy panorama, `T_Strada_aretes`. Use on a wide cylinder around the map (in the test map: scaled cylinder radius ~2.4 km, z ~14 m). |

## 2. Material instances (`/Game/Strada/Materials/Instances/`)

Road
- `MI_Strada_Road_WetV2_Evening` - main look (Damp 0.86, Rain 0.35, PuddleBoost 1.12, MarkingWear 0.3). **Use this on Chat 6 road meshes.**
- `MI_Strada_Road_WetV2_Damp` - lighter wet, fewer puddles (drier sections).
- `MI_Strada_Road_WetV2_Marking` - worn markings (old/abandoned road sections).

Signs / reflectors
- `MI_Strada_Sign_Chevron` (yellow chevron for the outside of a bend), `MI_Strada_Sign_Warning`, `MI_Strada_Sign_Speed`, `MI_Strada_Sign_Tunnel`, `MI_Strada_Sign_Distance`, `MI_Strada_Sign_Direction`, `MI_Strada_Sign_Foot`
- `MI_Strada_Sign_ReflectorRed`, `MI_Strada_Sign_ReflectorWhite` (bright retroreflective faces)
- Reflection with the emissive lamp versions (below) is fine too: the lamp instances glow more.

Steel
- `MI_Strada_Steel_Galvanized` - guardrail beams.
- `MI_Strada_Steel_Post` - guardrail posts, sign posts, lamp poles.
- `MI_Strada_Steel_Dark` - brackets, dark hardware.

Lamps / emissive (also good for reflector posts and beacon glass)
- `MI_Strada_Lamp_TailBar` - car full-width red tail light bar (emissive x28).
- `MI_Strada_Lamp_Stop` - brake light / centre stop lamp (x16).
- `MI_Strada_Lamp_Headlight` - warm white headlight lens (x16).
- `MI_Strada_Lamp_Running` - cool white running / DRL lens (x4).
- `MI_Strada_Lamp_Amber` - amber indicator (x8).
- `MI_Strada_Lamp_ReflectorRed` - red reflector post face (x5).
- `MI_Strada_Lamp_ReflectorWhite` - white reflector post face (x4, guardrail posts left side in the picture).

Trees / foliage / rock (per-card instances: `Card0`..`Card7`)
- Broadleaf canopy: `MI_Strada_Broadleaf_Card0` .. `MI_Strada_Broadleaf_Card7`
- Birch canopy: `MI_Strada_Birch_Card0` .. `MI_Strada_Birch_Card7`
- Bush: `MI_Strada_Bush_Card0` .. `MI_Strada_Bush_Card7`
- Fern: `MI_Strada_Fern_Card0` .. `MI_Strada_Fern_Card7`
- Bark: `MI_Strada_Bark_Birch` (birch trunks), `MI_Strada_Bark_Broadleaf` (broadleaf trunks)
- Rock: `MI_Strada_MossRock`, `MI_Strada_MossRock_Wet` (damp rocks near the road)
- Ground: `MI_Strada_Ground_Forest` (dark mossy forest floor, hillsides), `MI_Strada_Ground_Bank` (browner earth banks outside the guardrails)
- Mountain ring: `MI_Strada_MountainRing_Sunset`

Car paint (slot map for Chat 7 bodies). Target car colour is olive grey:
- `MI_Strada_Car_Paint_OliveGrey` (target, wet clear coat), `MI_Strada_Car_Paint_OliveGrey_Satin`
- Palette: `_MeteorGrey`, `_Vermilion`, `_LagoonGreen`, `_Cobalt`, `_Ivory`, `_SlateBlue`, `_BoneWhite` (names mirror `strada_cars_manifest.json`).
- Existing stage-1 instances still valid: `M_Strada_CarGlass` (mirror glass, reflects trees), `MI_Strada_Trim_*` (chrome, alloy, rubber, carbon, lamp red).

Environment
- Sky dome: `MI_Strada_Sky_ForestEvening` on `M_Strada_Sky` (is_sky, sphere radius ~1 km, scale 2000).
- Post process blendable: `MI_Strada_PostGrade_ForestEvening` on `M_Strada_PostGrade`, weight 1.0.
- Older: `MI_Strada_Sky_Afternoon/_Sunset/_Rain`, `MI_Strada_PostGrade_Sunset/_Afternoon`.

## 3. How to assign to Chat 6 meshes

Road
1. Select the road mesh(es). Material slot -> `MI_Strada_Road_WetV2_Evening`.
2. Check UV0: u across the full road width 0..1, v = along distance / 8 m (same convention as `STRADA_WORLD_BUILD.md`). Without that the lines and puddles land in the wrong place.
3. Map world settings: enable Screen Space Reflections (quality 100, intensity 100, max roughness 0.6) - the puddles are mirror-like only with SSR. Enable Bloom (1.1). Fix exposure: Manual, min = max = 1.0, bias 0.
4. Puddles are procedural in the material (same noise as the WebGL shader). No separate puddle decals are needed.

Terrain / banks
- Keep `MI_Strada_Terrain_SampleGround` or the terrain instance you already use; look v2 did not change terrain masters. Terrain in shadow stays dark green-brown. Optionally darken via your terrain MI.

Guardrails, posts, kerbs
- Guardrail beam mesh -> `MI_Strada_Steel_Galvanized`; posts -> `MI_Strada_Steel_Post`; brackets -> `MI_Strada_Steel_Dark`.
- Reflector post faces: small quad on the post face -> `MI_Strada_Lamp_ReflectorWhite` (left of travel) / `MI_Strada_Lamp_ReflectorRed` (right of travel), or `MI_Strada_Sign_ReflectorWhite/Red` if you want them dimmer.
- Kerb blocks: keep `M_Strada_Stone`.
- Sign faces with the atlas: quad with UV0 0..1 -> `MI_Strada_Sign_Chevron` for the yellow chevrons at the outside of the bend; other signs use the matching `MI_Strada_Sign_*`. Sign backs, posts -> `MI_Strada_Steel_Post`.

Trees and plants (Chat 6 / Chat 7 tree meshes or cards)
- Each canopy / bush / fern card plane: material -> one of `MI_Strada_<Type>_Card0..7` (spread the 8 cards over the trees so they do not repeat). Planes must be vertical, two-sided material already handles back faces.
- Trunks: `MI_Strada_Bark_Birch` (white bark) or `MI_Strada_Bark_Broadleaf` (brown bark).
- Rocks: `MI_Strada_MossRock` (or `_Wet` near the road).
- Distant ring: `MI_Strada_MountainRing_Sunset` on a big cylinder.

## 4. Car slot map (Chat 7 FulmineGT / other cars)

Slot name rule used in `ue_build_lookv2_map.py` (`car_slot`):
- `Paint_MeteorGrey` -> `MI_Strada_Car_Paint_OliveGrey` (target car).
- `Glass*` -> `M_Strada_CarGlass`.
- `Lamp_Tail`, `Lamp_Stop`, `Lens_Red` -> `MI_Strada_Lamp_TailBar` (full-width red bar glows).
- `Lamp_Running` -> `MI_Strada_Lamp_Running`; `Lens_Amber` -> `MI_Strada_Lamp_Amber`.
- `Chrome*` -> `MI_Strada_Trim_Chrome`; `Billet*/Alloy*/Plate_Enamel*/Fastener*` -> `MI_Strada_Trim_Alloy`; `Calliper*` -> `MI_Strada_Trim_LampRed`; `Tyre*/Rubber*` -> `MI_Strada_Trim_Rubber`; rest -> `MI_Strada_Trim_Carbon`.
- Headlights: lamp lens slots -> `MI_Strada_Lamp_Headlight`.
- Add a red PointLight right behind the car for the tail glow on the wet road in the test map: intensity 8, radius 700, colour RGB (255, 26, 12), z = 55 cm.
- FulmineGT mesh forward is +Y: spawn body and wheels with yaw `car_heading - 90`. Wheel pivots (UE local frame, metres) are in `docs/pipeline/strada_cars_manifest.json` (`wheel_pivots_ue`).

## 4b. Foliage card rule (look v3)

- Canopy and bush cards now use dense leaf-clump atlases (4x4, 512 px cells, cards 0..7 used; fern 4x2).
  They read as full foliage clumps at 6-12 m card size, not as single twigs.
- Card planes must be vertical, about 6-12 m wide for canopy cards, with the plane yaw turned to the road heading
  (about +-45 deg) so the driver sees leaf faces, not card edges. Keep the card bottom at least 5 m above the road.
- **The texture streamer must not drop these textures to a low mip.** In the test project every `T_Strada_*` texture
  has `never_stream = True` (`tools/strada/ue_texture_lod_fix.py`). Without it a SceneCapture render (and a small
  viewport) shows the cards as flat, blurred colours.

## 5. Map light setup for the look (test map values)

- Directional light (sun): pitch -8.5, yaw -163 (light travels toward -X/-Y, sun sits ahead of the car toward +X, slightly right), intensity 3.9, linear warm colour RGB (255, 238, 214), dynamic shadow distance 12000, 4 cascades, Light Shaft Bloom ON, Bloom Scale 1.7, Bloom Threshold 0.10, tint (1.0, 0.88, 0.66), cast volumetric shadow ON, volumetric scattering intensity 3.0.
  **Important:** in UE 4.27 Python `unreal.Color(a, b, c, d)` takes B, G, R, A. Use keywords `unreal.Color(r=..., g=..., b=..., a=255)`.
- SkyLight: movable, real-time capture, intensity 0.80, colour RGB (176, 200, 222), lower hemisphere dark green ground bounce (0.07, 0.09, 0.07).
- ExponentialHeightFog (final tuned values): density 0.009, height falloff 0.12, max opacity 0.85, start distance 220, inscattering colour (0.56, 0.61, 0.60), directional inscattering exponent 2.5, directional start 400. Volumetric fog ON: scattering distribution 0.22, albedo (226, 232, 222), extinction scale 2.2, distance 12000.
- PostProcessVolume (unbound): manual exposure 1.0/1.0, bloom 1.1, SSR 100/100 max roughness 0.6, AO 0.65 radius 140, vignette 0, motion blur 0, film slope 0.92 toe 0.4 shoulder 0.3, blendable `MI_Strada_PostGrade_ForestEvening` weight 1.0.

## 6. CC0 credits

All tree, bark, leaf-card, fern, bush and moss rock textures are CC0 from ambientCG, Poly Haven and cgbookcase. The full credits and URLs are in `docs/pipeline/strada_textures_manifest.json`, items `T_Strada_CC0_*` and section `cc0_section`.

## 7. Review shots (`assets/reviews/strada/`)

- `look_v2_01_driver.png` - driver-height view behind the car: car rear, tail bar, red road glow, guardrails, reflectors, kerbs, chevrons, rocks, bushes.
- `look_v2_03_behind_car.png` - close behind the car.
- `look_v2_04_bend_ahead.png` - over the bonnet toward the bend.
- `look_v2_dbg_over.png`, `look_v2_dbg_side.png`, `look_v2_dbg_left.png`, `look_v2_dbg_down.png`, `look_v2_dbg_top.png` - debug views.

## 7b. Look v3 changes (this pass)

- Fixed the road master: it never compiled before (`mix` is not HLSL, and the `W` custom input clashed with `w`).
  `M_Strada_Road_WetV2` now compiles (320 instructions) and shows asphalt grain, edge lines, centre dashes and puddles.
- Road base made darker and cooler (multiply 0.56 / 0.63 / 0.74, neutral-cool gutter colour) so warm sun does not turn it brown.
- New dense foliage clump atlases from the CC0 leaf sheets (`tools/strada/export_strada_cc0_textures_v3.py`):
  `T_Strada_CC0_BroadleafCards`, `_BirchCards`, `_BushCards`, `_FernCards` (same sizes and cell grid as before).
- All look textures set to `never_stream` so full mip detail survives in SceneCapture and small viewports.
- Test map: valley hillsides (right 27 deg steep slope, left 15 deg rise) built from ground planes plus hillside forest,
  canopy boughs over the road with shadow casting (sun shafts), denser canopy rows, rocks and ferns on the slope.
- Light and fog re-graded: cooler sky light, weaker and less orange sun, cool grey-green haze, stronger volumetric scattering.

## 8. How the shots were made (test copy project)

The real project editor could not start during this work (C++ module `PROJECT_OVERDRIVE` out of date; UBT wants a full engine rebuild).
A copy project at `scratch/StradaLookUE/` was used to open `Test_StradaLook`, rebuild the scene and capture shots
(`tools/strada/lookv2_session.py`, `tools/strada/ue_build_lookv2_map.py`, tune json in temp `po_story/lookv2_tune.json`).
The final `Test_StradaLook.umap`, all `M_Strada_*` and `MI_Strada_*` are copied back into `UnrealProject/Content/`.
Review shots are SceneCapture2D renders (screen-space reflections are weak in SceneCapture, real viewport shows more mirror puddle).

## 9. Open items

- `StradaTrack.umap` was not edited. A copy of the route with look v2 materials was not made (editor shared with other chats).
- Broadleaf/Birch cards did render all along; the cards were sparse twig textures and the textures were sampled at a low mip,
  so they read as flat blobs. Both causes are fixed (new clump atlases + `never_stream`).
- Foliage still reads as soft clumps, not individual leaves, at driver distance; card size (8-12 m) is coarse.
  A final pass with smaller cards (4-6 m) and more of them would sharpen it, at a higher actor count.
- Sunlit foliage on the left is still too yellow against the target's deeper green; one more tint/grade pass would help.
- Thin horizontal line artefacts remain where distant cards are seen edge-on.
- Light shafts: volumetric fog + cast volumetric shadow are ON and the sun glow reads, but no strong defined shafts yet.
- Road puddles reflect the fog well in SceneCapture; check the mirror look in the real viewport (SSR works better there).
- London map, London assets and `StradaTrack.umap` untouched.
