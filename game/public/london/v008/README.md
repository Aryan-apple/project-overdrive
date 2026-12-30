# London facade runtime pages v008

Date: 2026-12-22. Original PROJECT OVERDRIVE work (`PROJECT-OVERDRIVE-ORIGINAL`, no
external files, no downloads, no AI images, no brands). Own set in
`game/public/london/v008/`: it does not touch or overwrite the v001 or v007 runtime
files. Pack `london-v008-runtime`, manifest schema
`overdrive.london.runtime_texture_manifest.v3`.

> Status in this public tree: `game/src/london-buildings.js` loads
> `manifest.json` and the three pages inside `loadLondonBuildings()` (called
> from `game/src/main.js` on the London map). It passes them to
> `game/src/london-surface.js` through `setLondonV008()`. Kit faces carry
> `tileCell` 0 to 5, so the v008 sampling path runs on the v007 kit. If a page
> fails to load, the game logs a warning and falls back to the v001 atlas. The
> notes below describe the asset set at the time of import. Paths such as
> `assets/london/v008/` and the "chat 13" label are from the private studio
> tree.

Three single-purpose pages for the six v008 facade tiles used by the v007 building
kit. Source tiles: `assets/london/v008/` (`london-facade-v008`, 6 tiles x 3 maps at
1,024 px, 12,679,994 B). Packed by `assets/london/v008/src/pack_runtime_pages.py`.

## Files

| File | Role | Pixels | Bytes | sha256 (first 16) |
| --- | --- | --- | ---: | --- |
| `tex_facade_albedo_2048x1024_v008.png` | Albedo, sRGB 8-bit RGB (`SRGBColorSpace`) | 2048 x 1024 | 1,035,841 | `f68a4eafdcc24662` |
| `tex_facade_normal_2048x1024_v008.png` | Normal, linear 8-bit RGB, OpenGL +Y (`NoColorSpace`) | 2048 x 1024 | 3,017,227 | `baf332f31b329656` |
| `tex_facade_roughness_2048x1024_v008.png` | Roughness, linear greyscale in RGB (`NoColorSpace`) | 2048 x 1024 | 714,244 | `f9db986d90cf1251` |
| `manifest.json` | Pages, sampler, layout, rects, tile + material tables, recipe, budget, checks, verification | - | 23,163 | in git |
| `README.md` | This file | - | - | in git |
| `HANDOFF.md` | Exact sampling change for chat 13 (`src/london-buildings.js`, `src/london-surface.js`) | - | - | in git |

Pages total: **4,767,312 B (4.77 MB)** on disk. Decoded GPU estimate with full mip
chains: 3 x 2048 x 1024 x 4 x 4/3 = **33,554,432 B (33.55 MB)**. Full sha256, byte and
mean values are in `manifest.json`.

## Page layout

Every page: 2048 x 1024 px POT, 4 x 2 grid of 512 x 512 px cells. Each cell is a
496 x 496 px content rect at offset (8, 8) plus an 8 px wrap-around gutter (copy of
the opposite content edge on all four sides). Content is the source 1,024 tile
resized to 496 px with LANCZOS (normal re-normalised). Cells 6 and 7 are spare
(filled with the page mean / flat normal 128,128,255) and never sampled.

| Cell | Slot | Tile | Material | Family | Tile (m) | Content rect px (x, y, w, h) | Content rect UV (u0, v0, u1, v1) |
| ---: | --- | --- | --- | --- | ---: | --- | --- |
| 0 | r0c0 | `brick_dark` | `M_V008_Tone_BrickDark` | masonry | 2.0 | 8, 8, 496, 496 | 0.00390625, 0.5078125, 0.24609375, 0.9921875 |
| 1 | r0c1 | `brick_stock` | `M_V008_Tone_BrickStock` | masonry | 2.0 | 520, 8, 496, 496 | 0.25390625, 0.5078125, 0.49609375, 0.9921875 |
| 2 | r0c2 | `portland` | `M_V008_Tone_Portland` | masonry | 2.0 | 1032, 8, 496, 496 | 0.50390625, 0.5078125, 0.74609375, 0.9921875 |
| 3 | r0c3 | `stucco` | `M_V008_Tone_Stucco` | masonry | 2.0 | 1544, 8, 496, 496 | 0.75390625, 0.5078125, 0.99609375, 0.9921875 |
| 4 | r1c0 | `glass_grid` | `M_V008_Tone_GlassGrid` | glass | 2.9 | 8, 520, 496, 496 | 0.00390625, 0.0078125, 0.24609375, 0.4921875 |
| 5 | r1c1 | `warehouse_painted` | `M_V008_Tone_WarehousePainted` | masonry | 2.0 | 520, 520, 496, 496 | 0.25390625, 0.0078125, 0.49609375, 0.4921875 |
| 6 | r1c2 | spare (page mean) | - | - | - | - | never sampled |
| 7 | r1c3 | spare (page mean) | - | - | - | - | never sampled |

Rect origin: px = top-left [x, y, w, h]; UV = bottom-left [u0, v0, u1, v1] (three.js
/ WebGL, v up). `contentRectUV` is identical for all three pages (same layout);
`cellRectUV` is also in the manifest.

Mips: plain POT chain 2048x1024 -> 1024x512 -> ... -> 1x1. Cells are 512 px, so mip
levels 0..9 stay inside one cell (level 9 is one texel per cell = own tile mean).
Levels 10-11 average neighbouring cells; clamp the sampled LOD to <= 9 if zero
cross-cell mixture is wanted at extreme minification (`layout.mipSafeDepth = 9`).

## Sampler and sampling recipe (from the v006 runtime_v007 test)

Sampler: `RepeatWrapping` on S/T, `LinearFilter` mag, `LinearMipmapLinearFilter`
min, `generateMipmaps = true`, `anisotropy = 4`, `flipY = true`. Albedo
`SRGBColorSpace`; normal and roughness `NoColorSpace`.

For a kit face (`facadeUV` in metres, `tileCell` = cell index 0..5, -1 = legacy):

```
uvT = facadeUV / tileMetres                 // tileMetres from manifest.tiles[cell]
gx = dFdx(uvT); gy = dFdy(uvT); f = fract(uvT)
r = contentRectUV[cell]; suv = r.zw - r.xy  // contentSizeUV = (496/2048, 496/1024)
auv = mix(r.xy, r.zw, f)
albedo    = textureGrad(londonV008Albedo, auv, gx * suv, gy * suv).rgb
normalTS  = textureGrad(londonV008Normal, auv, gx * suv, gy * suv).xyz * 2 - 1
roughness = textureGrad(londonV008Rough,  auv, gx * suv, gy * suv).r
```

`fract()` gives the GPU a derivative jump at each tile seam; `textureGrad` passes the
gradient of the un-fractured tile UV instead. Do not sample the whole page 0..1: that
shows the gutters and other tiles. Do not load the albedo page as linear or the
normal/roughness pages as sRGB. Exact source change for chat 13 is in `HANDOFF.md`;
no `src/` file was edited by this set.

## Budget (paper, not a probe)

| Gate | Result | Pass |
| --- | --- | --- |
| Page size rule (new London atlas <= 2048 px) | 2048 x 1024 each, 3 pages | yes |
| London atlas design budget 64 MB | new set 33.55 MB with mips (52.4 % of 64 MB) alone; 61.1 + 33.55 = 94.65 MB with the v001 pack | alone: yes; with v001: over |
| High texture memory gate <= 520 MB (probe 267.8-276.4 MB) | estimate 301.3-310.0 MB with the whole set | yes (estimate) |
| Extra draw calls with kit | 0 (same 4 family materials, 3 extra textures) | yes |
| v001 / v007 runtime files from this set | none changed | yes |

Source pages stay at 12.68 MB in `assets/london/v008/` and are not loaded at runtime.

## Verification (done, pass)

Generator (`pack_runtime_pages.py`): 18/18 tile-map cells content-exact after PNG
write-back, 8 px gutters exact wrap copies, normal length 0.993-1.007, albedo content
mean drift <= 0.008/255 vs source tiles.

GPU test (`assets/london/v008/tools/atlas_v008_three_test.mjs`, Three r180 WebGL2,
headless Edge, ANGLE D3D11 AMD Radeon Pro 5300M, log in
`assets/london/v008/review/logs/atlas_v008_three_test.json`):

- Sampler properties and colour spaces match the table above.
- All 6 tiles x 3 pages decoded from the loaded PNG on the GPU: max abs diff
  0.854/255 (albedo, sRGB decode), 0/255 (normal), 0/255 (roughness); wrap gutter
  texels equal the wrapped content texels (max diff 0); mip level 9 equals each
  tile's own cell mean within 2.22/255.
- 4 x 4 repeat via the recipe: seam column step <= 1.10x the strongest normal interior
  column step on all 6 tiles. On this GPU the naive `fract` derivative variant matched
  the recipe (ANGLE folds `dFdx(fract(x))` to `dFdx(x)`); the recipe is kept because
  it is portable.
- Kit look test in a scratch worktree of `overdrive` `ce36d10` + the handoff change
  (not committed; diff `assets/london/v008/review/handoff_tested.diff`): chunks 17,
  20, 24 and 30 built through `loadLondonBuildings` / `buildKitChunk`, real
  `londonMaterial` + `LightRig` uniforms, 5 views at 1280 x 720 (previews in
  `assets/london/v008/review/previews/`): chunk 20 street, chunk 20 brick/stucco,
  chunk 24 glass offices, chunk 30 docks warehouse, chunk 20 brick close-up.
  `tileCell`: LOD0/1 masonry has cells 0-3 (chunk 30 also 5 and 0), glass only cell 4,
  trim/glow and LOD2 stay -1. Geometry without a `tileCell` attribute (default -1)
  renders on the v001 path. Same camera with the legacy v001 atlas path: mean abs
  diff 4.303/255, 12.4 % of pixels differ by > 12/255. Views checked by eye; brick,
  Portland stone, stucco, glass grid and painted warehouse all read on the kit.

Not done at import time: no probe run (`textureMB` after load not measured) and no
full game map render. The `src/` files were untouched when this asset set was built.
In this public tree the wiring now exists: `game/src/london-buildings.js` loads the
manifest and the three pages, and `game/src/london-surface.js` samples them.

## Regenerate

```
python assets/london/v008/src/pack_runtime_pages.py
```

The packer rewrites the three PNGs and `manifest.json` deterministically (same
hashes). It does not write this README or `HANDOFF.md`.
