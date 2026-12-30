# London v004 runtime props

Runtime copy of the London street prop kit (v004). These files are original
PROJECT OVERDRIVE work. No external asset is used. No credit duty.

- `exports/`: 24 GLB 2.0 files. 12 variants, each with LOD0 and `_lod1`.
  Total 3,148 triangles at LOD0 and 1,520 at LOD1.
- Format: metres, +Y up, ground-centre pivot for freestanding props.
- Source Blender files, build scripts and large review PNGs stay in
  `assets/london/v004/` (`london_street_kit_v004.blend`,
  `src/`, `review/`). They are not copied into `public/` and stay out of git.
- Placement plan: `docs/pipeline/LONDON_V004_ASSETS_PLACEMENT_PLAN.md` in the
  docs repo.

In the game: `game/src/london-props.js` loads these files when the London map
is active (`game/src/main.js` calls `loadLondonProps` with `london/v004/`).
