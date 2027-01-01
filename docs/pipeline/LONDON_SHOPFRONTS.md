# London shopfront card kit v2 — handover (Chat 13 → Chat 10)

> **Archive:** This note describes past Unreal or Blender work. It is not a current build instruction. See [docs/CURRENT_BUILD.md](../CURRENT_BUILD.md).

Status: built and checked in Blender. **Not imported into Unreal.**
Version 2.0, updated 2026-12-19. v1 backup is in
`assets/blender/source/shopfronts/backup_v1_20261219/`.

## What it is

12 pieces for the London grid: 11 flat photo-card fronts and 1 recessed-door
variant. Each is 3.60 m wide, 3.00 m tall, 0.20 m deep. The mesh origin is
bottom centre on the wall plane, front = +X. In the world the piece bottom sits
on the pavement top z = 0.30 m (top z = 3.30 m). 62 tris per flat piece, 72 tris
for the door variant.

## Files

| What | Path |
| --- | --- |
| FBX (12) | `assets/blender/exports/unreal/london_real/shopfronts/` |
| Card textures (12 PNG) | `assets/blender/exports/unreal/london_real/shopfronts/textures/` |
| Manifest (names, licences, sizes, slots) | `docs/pipeline/london_shopfronts_manifest.json` |
| Placement proposal (52 pieces, 9 faces) | `docs/pipeline/london_shopfronts_placement.json` |
| Build script | `tools/blender/build_london_shopfronts.py` |
| Rebrand script (PIL) | `tools/blender/shopfront_rebrand.py` |
| Preview render script | `tools/blender/render_london_shopfronts_preview.py` |
| Review shots | `assets/reviews/shopfronts/` |

## New trade names (Aryan approved: real names replaced, photos kept)

| Piece | Category | New made-up name | Old name in photo |
| --- | --- | --- | --- |
| `SM_London_Shopfront_Card_CornerShop` | newsagent | Northgate News | Winton (broker) |
| `SM_London_Shopfront_Card_FishChipsTannys` | takeaway | Marlow's Fish & Chips | Tanny's |
| `SM_London_Shopfront_Card_FishChipsJiaLun` | takeaway | Albion Fish Bar | Jia Lun |
| `SM_London_Shopfront_Card_IndianTakeawayRaj` | takeaway | Tamarind Tandoori | The Raj |
| `SM_London_Shopfront_Card_CoffeeOnline` | cafe | Lockside Coffee | Coffee Online |
| `SM_London_Shopfront_Card_GreenTimber` | dry cleaner | Brightwell Dry Cleaners | none (sign added) |
| `SM_London_Shopfront_Card_ShutterMars` | minicab office | Kestrel Minicabs | Mars |
| `SM_London_Shopfront_Card_ShutterFungCheung` | phone shop | Skyline Mobile | Court Restaurant / Cherry Lane |
| `SM_London_Shopfront_Card_Barber` (NEW) | barber | Albert's Barbers | Oven Fresh Bakery (unused photo) |

- `PubOld`, `UpperStoreysSash` and the door-variant window card have no
  lettering; they stay as photos.
- The barber piece is new. The pack has no barber photo, so it uses the pack's
  unused `shop_front10.png` (bakery), cropped to the door and window bays. The
  fascia is repainted and a painted barber pole is added on the mullion. No
  brand; plain name only.
- The minicab phone number 020 7946 0821 is a UK drama number, not a real line.
- Small reflections or tiny stickers inside the original photos are not shop
  names and were left.

## Placement (Aryan approved: 9 faces, 52 pieces)

- 52 pieces on 9 blank brick/stucco faces, 6 per face (N_W keeps 4).
- Blocks are Story Bible London areas only: N/NW (The Half Light, Camden, police
  impound), W (Daniel's garage), NE/E/SE (docks, old film set, rail yard,
  Adrian's yard, Canary Wharf). Blocks S and SW have no story location and stay
  plain. Landmarks get no shopfronts.
- Ring faces with facade-kit pieces, modelled shop-bay faces and portland /
  oxblood faces are not used. N_W keeps 1.09 m clear of the pub front at
  x = -13, y ~ -40.
- **z heights:** new pavement top = kerb top = z 0.30 m. Every piece base is
  z 0.30, top z 3.30. Piece top clears the lowest first-floor window
  (z 3.912 m) by 0.612 m. The 3.30 top is 0.10 m above the 3.2 m ground-floor
  line, on blank walls with no fascia band.
- Used faces are blank walls: no door clear box, no facade-kit door or window.
  Checks found 0 overlaps with facade pieces and 0 overlaps with door boxes.

## Licences

- Scouser card photos (OpenGameArt, "Free Urban Textures: Buildings,
  Apartments, Shop Fronts"): CC0 1.0. Credit not required.
- ambientCG Door001: CC0 1.0. Credit not required.
- New lettering, painted barber pole and painted posters: original work for this
  project.
- Timber frame and facade glass: existing project textures.

## For Chat 10 (Unreal import)

1. Import the 12 FBX and 12 card PNG from the two folders above.
2. Reuse the timber wall material for `M_London_Shopfront_Timber`, the facade
   glass material for `M_London_Shopfront_DarkGlass`, and make one CC0 Door001
   material. Make one lit card material per card (base colour = card PNG,
   roughness 0.5-0.6, no metal, no normal).
3. **Set actor z = 0.30** (pavement top) from `world_m` + `yaw_deg` in
   `docs/pipeline/london_shopfronts_placement.json`. Do not place at z = 0.
4. In Unreal check: piece base flush on the new pavement top (no float, no
   sink); one brick face and one stucco face at street level; lettering reads
   clean; no z-fighting (move 0.01-0.02 m out if needed).
5. Report problems back to ENVIRONMENT.

## Checks done

- Full Blender rebuild (`build_london_shopfronts.py --replace`): all pass.
  12 FBX, 12 card textures, 52 placements on 9 faces. All bases on z 0.30, all
  used faces exist as brick/stucco in the blocks v2 manifest, 0 facade/door
  overlaps, pub front clear 1.086 m, upper window clearance 0.612 m.
- Review shots rendered in Blender at z 0.30 and checked by eye:
  - `assets/reviews/shopfronts/london_shopfronts_street_preview.png`
  - `assets/reviews/shopfronts/london_shopfronts_brick_closeup.png`
  - `assets/reviews/shopfronts/london_shopfronts_stucco_closeup.png`
  - `assets/reviews/shopfronts/london_shopfronts_cards_contact_sheet.jpg`
- Not checked in Unreal. That is Chat 10's task.
