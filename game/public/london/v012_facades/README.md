# London facade pages v012

Runtime facade texture pages for the London upper storeys. They replace the
v008 pages one for one: same 4 x 2 page grid, same six cells, same material
names and same tile sizes. No building, material count or draw call changes.

## Files

| File | Pixels | Bytes | Channels |
| --- | --- | ---: | --- |
| `tex_facade_albedo_2048x1024_v012.png` | 2048 x 1024 | 2,360,455 | Albedo, sRGB |
| `tex_facade_normal_2048x1024_v012.png` | 2048 x 1024 | 2,391,777 | Normal, linear tangent space (OpenGL, +Y up) |
| `tex_facade_roughao_2048x1024_v012.png` | 2048 x 1024 | 1,654,701 | R roughness, G ambient occlusion, B height (0.5) |
| `manifest.json` | - | - | Layout, tiles, channels, source URLs, byte sizes, SHA-256 |

The three pages total 6,406,933 B on disk. `manifest.json` records the SHA-256
of every page.

## Layout and channels

- 4 x 2 grid of 512 px cells: 496 px content plus an 8 px wrap gutter.
- Cells 0 to 5 hold the six facade tiles. Cells 6 and 7 are spare page mean.
- `contentRectUV`, tile order and `tileMetres` match the v008 manifest.
- Sampler: repeat on both axes, linear mip filter, anisotropic. The shader uses
  `textureGrad` with the v008 content rect and wrap mapping.
- Roughness page: R = roughness (0.04 to 1.0), G = ambient occlusion, B = height.
  An older page without AO still works; the shader derives roughness from the
  albedo and normal and sets AO to 1.

## Tiles

| Cell | Tile | Material | Family | Source | Kind | Tile (m) | Mean colour | Rough mean | AO mean |
| ---: | --- | --- | --- | --- | --- | ---: | --- | ---: | ---: |
| 0 | `brick_dark` | `M_V008_Tone_BrickDark` | masonry | `brick_wall_10` | Poly Haven CC0 | 2.0 | 88, 62, 54 | 0.787 | 0.846 |
| 1 | `brick_stock` | `M_V008_Tone_BrickStock` | masonry | `yellow_bricks` | Poly Haven CC0 | 2.0 | 132, 102, 76 | 0.780 | 0.882 |
| 2 | `portland` | `M_V008_Tone_Portland` | masonry | `seaworn_sandstone_brick` | Poly Haven CC0 | 2.0 | 198, 190, 170 | 0.769 | 0.823 |
| 3 | `stucco` | `M_V008_Tone_Stucco` | masonry | `painted_plaster_wall` | Poly Haven CC0 | 2.0 | 204, 196, 180 | 0.919 | 0.957 |
| 4 | `glass_grid` | `M_V008_Tone_GlassGrid` | glass | v008 original tile | original | 2.9 | 34, 42, 52 | 0.163 | 1.000 |
| 5 | `warehouse_painted` | `M_V008_Tone_WarehousePainted` | masonry | `painted_worn_brick` | Poly Haven CC0 | 2.0 | 152, 148, 136 | 0.718 | 0.764 |

## Sources and licence

Five texture sets are from [Poly Haven](https://polyhaven.com) under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). No
credit is required. Courtesy credit: Poly Haven. For each set we downloaded
four 1k JPG maps: Diffuse, nor_gl, Rough and AO. `manifest.json` lists the URL,
byte size and SHA-256 for each downloaded map.

| Tile | Poly Haven texture | Page |
| --- | --- | --- |
| `brick_dark` | `brick_wall_10` | https://polyhaven.com/a/brick_wall_10 |
| `brick_stock` | `yellow_bricks` | https://polyhaven.com/a/yellow_bricks |
| `portland` | `seaworn_sandstone_brick` | https://polyhaven.com/a/seaworn_sandstone_brick |
| `stucco` | `painted_plaster_wall` | https://polyhaven.com/a/painted_plaster_wall |
| `warehouse_painted` | `painted_worn_brick` | https://polyhaven.com/a/painted_worn_brick |

The `glass_grid` tile is the original v008 glass grid texture
(`assets/london/v008/textures/tone_glass_grid_*`), made for this project by our
own scripts. It is original PROJECT OVERDRIVE work under the root `LICENCE`
(MIT). Its albedo reuses the v008 calmer night tone.

No AI images, no real brands and no paid files are used. The pack licence id in
`manifest.json` is `mixed-cc0-and-original`; commercial use is allowed and no
attribution is required.

## How it was made

The pages were built from the downloaded sources and the v008 glass tile with
our own Python script (`build_runtime.py` in the private
`assets/london/v012_look/src/` folder; that folder is not published). For each
Poly Haven tile the script grades the diffuse map to the v008 palette mean,
converts `nor_gl` to a tangent-space normal map, takes roughness and AO from
their maps, resizes to 496 x 496, adds an 8 px wrap gutter and packs the three
pages. No photo is used ungraded and no pixel comes from an AI generator.

## Runtime use

- `game/src/london-facades.js` loads the manifest and pages, records tile index
  and content rects, and passes them to `setLondonV008` from
  `game/src/london-surface.js`. That replaces the v008 page textures and
  disposes the old ones. If the kit is missing, the v008 pages stay active.
- `game/src/london-surface.js` samples the roughness page in `v008Alb` when the
  uniform `londonV008HasAO` is 1: `rough = rho.r`, `ao = rho.g`.
- `game/src/main.js` calls `loadLondonFacades('london/v012_facades/')` once at
  London startup, after `loadLondonBuildings`.

The kit reuses the v008 draw calls, UV layout and material names. It adds no
mesh and no draw call.
