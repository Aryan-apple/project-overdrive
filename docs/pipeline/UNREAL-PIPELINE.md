# Unreal asset pipeline

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: **accepted export rule**. Version 1.0, 2026-12-16.

This document adds the Unreal Engine 4.27.2 stage to the asset pipeline. Chat 6
(buildings) and Chat 7 (street kit) must follow the export rule in section 1 for
every FBX they prepare for Unreal.

The Blender source and Roblox rules stay in
[BLENDER-PIPELINE.md](BLENDER-PIPELINE.md). Unreal exports are separate files and
never replace a Roblox export.

## 1. Accepted Blender to Unreal FBX export rule

The coordinator accepted this rule on 2026-12-16 after the London test import.

- Export **binary FBX** to `assets/blender/exports/unreal/` only.
- Never overwrite, move or mix with files in `assets/blender/exports/roblox/`.
- Do not edit Blender source files or Roblox exports to make an Unreal export.
  Export a separate copy into `assets/blender/exports/unreal/`.
- Model in metres at unit scale 1.0. Apply rotation and scale on every mesh.
  Pivot at the bottom centre; ground at Z = 0.
- Export selected meshes only. No cameras, lights, animation, embedded textures
  or FBX auto materials/textures.

Blender FBX settings:

| Setting | Value |
| --- | --- |
| Format | Binary FBX |
| Apply Scalings | **All Local** (`apply_scale_options='FBX_SCALE_NONE'`) |
| Apply Unit Scale | On (`apply_unit_scale=True`) |
| Bake Transform / Bake Space Transform | On (`bake_space_transform=True`) |
| Forward / Up | `-Z` / `Y` |
| Global Scale | `1.0` |
| Selection | Selected meshes only (`use_selection=True`) |
| Animation | Off (`bake_anim=False`) |
| Embedded textures | Off (`embed_textures=False`) |
| Cameras and lights | Off |

Why this setting: with `FBX_SCALE_UNITS` the 1 m reference cube imported at the
wrong size in Unreal 4.27.2. With **All Local / `FBX_SCALE_NONE`** plus Apply Unit
Scale and bake transform, the reference cube measured 100 cm at actor scale 1.0,
and the 11 London test FBXs imported at the expected centimetre sizes.

The Roblox FBX rule (`apply_unit_scale=False` in `STREET_PROPS_BUILD_REPORT.md`,
private studio record, not in this public copy) belongs to the Roblox upload
path and does not apply to `assets/blender/exports/unreal/`.

## 2. Unreal import settings

- Import into the final London Unreal content folders
  (`/Game/Environment/.../London/`).
- Static mesh import: `convert_scene=True`, `convert_scene_unit=True`,
  `import_uniform_scale=1.0`.
- Do not auto-import FBX materials or textures (`import_materials=False`,
  `import_textures=False`).
- Import textures separately with controlled settings:
  - Colour maps: sRGB on, `TC_DEFAULT`.
  - Normal maps: sRGB off, green channel flipped, `TC_NORMALMAP`.
  - Roughness, metalness and opacity maps: sRGB off, `TC_GRAYSCALE`.
- Use master materials plus material instances. Assign material slots explicitly.
- Keep dynamic lighting. Do not change StarterContent, existing maps, project
  config or other assets.
- After each import, measure world bounds in Unreal and check material slots.
  Do not trust exported numbers; record the measured result.
- Do not use full-mesh collision on walkable meshes. Use simple collision and
  keep door and gate openings clear.

## 3. Test basis

- Test map: `/Game/Maps/TestMaps/Test_LondonImport`.
- Manifest: `assets/blender/exports/unreal/test_import_manifest.json`.
- Screenshot: `assets/reviews/unreal/Test_LondonImport.png`.
- Test set: 11 FBX, 11 static meshes, 37 textures, 3 master materials and 9
  material instances.
- Only the test import is done. The full London import waits for the corrected
  block n/w FBX files from Chat 6 and the street kit FBX files from Chat 7 in
  `assets/blender/exports/unreal/`. Characters stay paused.
