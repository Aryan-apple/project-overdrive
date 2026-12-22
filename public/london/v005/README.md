# London v005 runtime shop glow kit

Runtime copy of the London shop glow kit (v005). These files are original
PROJECT OVERDRIVE work. No external model, texture, font, logo or brand is
used. No credit duty.

- `exports/`: 26 GLB 2.0 files. 13 variants, each with LOD0 and `_lod1`.
  Total 1,382 triangles at LOD0 and 496 at LOD1.
- `textures/`: three original atlases.
  - `shop_interiors_atlas_1024.png` (1,024 x 1,024), recommended emissive 1.8
  - `shop_signs_atlas_2048x256.png` (2,048 x 256), recommended emissive 1.9 / 1.35 / 1.35
  - `shop_pavement_spill_512x256.png` (512 x 256), recommended emissive 1.3
- Format: metres, +Y up. Emissive strength is stored with
  `KHR_materials_emissive_strength` on every GLB.
- Source Blender files, build scripts and the large Cycles contact sheet stay
  in `E:/PROJECT_OVERDRIVE_WEB/assets/london/v005/` (`london_shop_glow_kit_v005.blend`
  or the build `.blend`, `src/`, `review/`). They are not copied into `public/`
  and stay out of git.
- Kit notes: `assets/london/v005/README.md`.

Runtime merging (`shop-kit.json`) is owned by the shopfront placement task and
is not part of this asset copy.
