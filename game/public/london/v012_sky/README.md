# London sky atlas v012

One 2048 x 1024 PNG sky atlas for the London atmosphere layer. It holds the
top half of three free CC0 HDRI skies: overcast day, dusk and rainy night.

## Files

| File | Pixels | Bytes | Use |
| --- | --- | ---: | --- |
| `sky_atlas_v012.png` | 2048 x 1024 | 917,566 | Sky atlas, sRGB PNG, `flipY` true |
| `manifest.json` | - | - | Layout, cells, source URLs, byte sizes, SHA-256 for every file |

SHA-256 of the atlas:
`85ecc48613549e1ac6cfaa0219e820ceecabca7c93ce6c5c67873f94bbde08d9`.

## Layout

A 2 x 2 grid of 1024 x 512 cells. The top half of each equirectangular sky
(zenith to horizon) is resampled into one cell. The runtime sampler uses
`flipY` true and clamp-to-edge on T, so cell UV v = elevation / (pi / 2).

| Mode | Cell (u0, v0, u1, v1) | Position | Mean sRGB |
| --- | --- | --- | --- |
| Night | 0.0, 0.5, 0.5, 1.0 | top-left | 56, 61, 68 |
| Dusk | 0.5, 0.5, 1.0, 1.0 | top-right | 95, 104, 123 |
| Day | 0.0, 0.0, 0.5, 0.5 | bottom-left | 149, 157, 169 |

The bottom-right cell is spare. `manifest.json` holds the same table.

## Sources and licence

All three source HDRIs are from [Poly Haven](https://polyhaven.com) under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). No
credit is required. Courtesy credit: Poly Haven. No AI images, no brands and no
paid files are used.

| Cell | Poly Haven asset | Page | Source file (2k Radiance HDR) |
| --- | --- | --- | --- |
| Day | `kloofendal_overcast_puresky` | https://polyhaven.com/a/kloofendal_overcast_puresky | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_overcast_puresky_2k.hdr |
| Dusk | `kloppenheim_01_puresky` | https://polyhaven.com/a/kloppenheim_01_puresky | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloppenheim_01_puresky_2k.hdr |
| Night | `kloppenheim_07_puresky` | https://polyhaven.com/a/kloppenheim_07_puresky | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloppenheim_07_puresky_2k.hdr |

`manifest.json` records the URL, byte size and SHA-256 of each downloaded
source file.

## How it was made

The runtime atlas was built from the downloaded source HDRIs with our own
Python script (`build_runtime.py` in the private `assets/london/v012_look/src/`
folder; that folder is not published). For each sky the script reads the top
half of the equirectangular image, resamples it to 1024 x 512, applies a fixed
exposure and filmic curve to the target mean, stores it as 8-bit sRGB and packs
the three cells into one PNG. The sky stays display-referred; the runtime
applies its own per-time tint.

## Runtime use

- `game/src/london-atmosphere.js` loads the manifest and the atlas, sets
  `londonSkyMap` and `londonSkyOn = 1`, and returns the active entry.
- `game/src/light.js` (`londonSky`) samples the cell for `londonMode` (0 night,
  1 dusk, 2 day). If the atlas is absent or fails to load, the shader falls back
  to the procedural London sky.
- `game/src/main.js` calls `loadLondonAtmosphere('london/v012_sky/', game.u)`
  once at London startup, after the renderer prepare step.

The atlas adds no draw call and no extra texture sample beyond the one sky
sample it replaces.
