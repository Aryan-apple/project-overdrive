// Pure logic for the v009b shop interior rooms. No I/O here so tests can
// import it directly. Used by plan-london-v009b.mjs and the runtime wiring.
// Frame: same bay frame as v009 (blockFrame T, X across the bay, Z out toward
// the road). Room local: open front rim y=-0.1, back wall at y=-0.1+depth,
// floor y=+0.1, ceiling y=+2.6, side walls at x=+/- (W/2 - 0.1).
//
// Draw LOD rule:
//   distance <= lod0MaxMetres          -> room LOD0 (box + counter + shelving + lamp)
//   distance <= cullMetres             -> room LOD1 (box shell only)
//   distance >  cullMetres             -> drop the room, restore the v009 flat lit card
export const INTERIOR_CULL = {lod0MaxMetres: 18, lod1MaxMetres: 45, cullMetres: 45}

export function chooseInteriorLod(distance, cull = INTERIOR_CULL) {
  if (typeof distance !== 'number' || !Number.isFinite(distance) || distance < 0) return null
  if (distance <= cull.lod0MaxMetres) return 0
  if (distance <= cull.lod1MaxMetres) return 1
  if (distance > cull.cullMetres) return null
  return 1
}

// v007 front-wall cut rule: a v007 triangle centroid is dropped when it sits
// inside the bay opening rectangle and within outMin..outMax of the wall plane.
export function inWallOpening(x, y, out, opening) {
  return x >= opening.x0 - 1e-6 && x <= opening.x1 + 1e-6
    && y >= opening.z0 - 1e-6 && y <= opening.z1 + 1e-6
    && out >= opening.outMin - 1e-6 && out <= opening.outMax + 1e-6
}

export function roomsByShop(manifest) {
  const map = new Map()
  for (const [name, v] of Object.entries(manifest.variants)) map.set(v.forShop, name)
  return map
}

export function wallOpeningFor(room) {
  const wi = room.widthInterior ?? room.width_interior
  const fy = room.floorY ?? room.floor_y
  const cy = room.ceilingY ?? room.ceiling_y
  const hw = Math.round((wi / 2) * 100) / 100
  return {
    x0: -hw, x1: hw, z0: fy, z1: cy,
    outMin: -0.05, outMax: 0.35,
    note: 'drop v007 front-wall triangles in this bay-local rect up to 0.35 m proud of the wall plane',
  }
}

// Exact v009 silhouette furniture boxes per shopfront variant, copied from the
// approved v009 builder silhouette() rules: counter, lip, front panel, legs,
// shelf boards/uprights/goods, florist crates/plants, bakery loaves and the
// hanging lamp silhouettes. Coordinates are bay-local glTF: x across the bay,
// y height, o = out from the wall plane (0.1..0.4). A v009 trim triangle is a
// flat-card silhouette piece when all 3 of its vertices lie inside one box.
const r3 = v => Math.round(v * 1000) / 1000
const SHOP_WINDOWS = {
  shop_wide_awning_shelf_v009: [{x0: -1.6, x1: 0.7, style: 'shelf'}],
  shop_wide_counter_cafe_v009: [{x0: -1.6, x1: 0.7, style: 'cafe'}],
  shop_wide_bookshop_dark_awning_v009: [{x0: -0.7, x1: 1.6, style: 'books'}],
  shop_wide_double_window_v009: [
    {x0: -1.6, x1: -0.4, style: 'shelf'},
    {x0: 0.4, x1: 1.6, style: 'cafe'},
  ],
  shop_narrow_lit_door_v009: [{x0: -1.0, x1: 0.2, style: 'shelf'}],
  shop_narrow_awning_florist_v009: [{x0: -1.0, x1: 0.2, style: 'florist'}],
  shop_narrow_bakery_awning_v009: [{x0: -1.0, x1: 0.2, style: 'bakery'}],
}

function lampSilhouette(lx, shadeW) {
  return [
    {x0: lx - 0.1, x1: lx + 0.1, y0: 2.3, y1: 2.5, o0: 0.3, o1: 0.4},          // stem
    {x0: lx - shadeW / 2, x1: lx + shadeW / 2, y0: 2.1, y1: 2.3, o0: 0.3, o1: 0.4}, // shade
    {x0: lx - 0.1, x1: lx + 0.1, y0: 2.0, y1: 2.1, o0: 0.3, o1: 0.4},          // bulb
  ]
}

function windowSilhouetteBoxes(x0, x1, style) {
  const g0 = x0 + 0.1, g1 = x1 - 0.1
  const B = []
  const add = (ax0, ax1, ay0, ay1, ao0, ao1) => {
    if (ax1 - ax0 > 1e-9 && ay1 - ay0 > 1e-9 && ao1 - ao0 > 1e-9) {
      B.push({x0: r3(ax0), x1: r3(ax1), y0: r3(ay0), y1: r3(ay1), o0: r3(ao0), o1: r3(ao1)})
    }
  }
  add(g0, g1, 0.6, 0.9, 0.1, 0.2)          // counter
  add(g0, g1, 0.9, 1.0, 0.1, 0.2)          // counter lip
  add(g0, g1, 0.6, 0.7, 0.2, 0.3)          // front panel
  for (let x = g0 + 0.3; x + 0.1 <= g1 - 0.2 + 1e-9; x += 0.4) add(x, x + 0.1, 0.7, 0.9, 0.2, 0.3) // legs
  if (['shelf', 'books', 'cafe', 'bakery'].includes(style)) {
    const zs = style === 'books' ? [1.1, 1.5, 1.9] : [1.1, 1.5]
    for (const z of zs) {
      add(g0, g1, z, z + 0.1, 0.1, 0.2)              // board
      add(g0, g0 + 0.1, z + 0.1, z + 0.4, 0.1, 0.2)  // upright L
      add(g1 - 0.1, g1, z + 0.1, z + 0.4, 0.1, 0.2)  // upright R
    }
    const bw = [0.2, 0.3, 0.2, 0.2, 0.3, 0.2], bh = [0.3, 0.2, 0.3, 0.2, 0.3, 0.2]
    for (let r = 0; r < zs.length; r++) {
      const z = zs[r]
      if (style === 'books') {
        for (let x = g0 + 0.1; x + 0.1 <= g1 - 0.1 + 1e-9; x += 0.2) add(x, x + 0.1, z + 0.1, z + 0.4, 0.2, 0.3)
      } else {
        let k = 0
        for (let x = g0 + 0.2; x + 0.2 <= g1 - 0.1 + 1e-9;) {
          const w = Math.min(bw[(k + r) % 6], g1 - 0.1 - x), h = bh[(k + r * 2) % 6]
          if (w >= 0.1) add(x, x + w, z + 0.1, z + 0.1 + h, 0.2, 0.3)
          x += w + 0.1; k++
        }
      }
    }
  }
  if (style === 'cafe') {
    add(g0, g1, 1.4, 1.5, 0.1, 0.2)
    let x = g0 + 0.2
    for (const w of [0.2, 0.3, 0.2, 0.3]) {
      if (x + w <= g1 - 0.1 + 1e-9) add(x, x + w, 1.5, 1.8, 0.2, 0.3)
      x += w + 0.1
    }
    B.push(...lampSilhouette(g0 + 0.4, 0.4), ...lampSilhouette(g1 - 0.4, 0.4))
  } else if (style === 'shelf') {
    B.push(...lampSilhouette(g0 + 0.5, 0.4))
  } else if (style === 'books') {
    B.push(...lampSilhouette(g1 - 0.5, 0.2))
  } else if (style === 'florist') {
    add(g0 + 0.1, g0 + 0.5, 1.0, 1.3, 0.1, 0.3)
    add(g0 + 0.1, g0 + 0.5, 1.3, 1.7, 0.1, 0.3)
    add(g1 - 0.5, g1 - 0.1, 1.0, 1.2, 0.1, 0.3)
    add(g1 - 0.5, g1 - 0.1, 1.2, 1.6, 0.1, 0.3)
    add(g0, g1, 1.8, 1.9, 0.1, 0.2)
    let x = g0 + 0.2
    for (let k = 0; k < 3; k++) {
      if (x + 0.2 <= g1 - 0.1 + 1e-9) add(x, x + 0.2, 1.9, 2.2, 0.2, 0.3)
      x += 0.4
    }
    B.push(...lampSilhouette(g0 + 0.4, 0.2), ...lampSilhouette(g1 - 0.4, 0.2))
  } else if (style === 'bakery') {
    for (const [x, w, h] of [[g0 + 0.1, 0.3, 0.2], [g0 + 0.5, 0.4, 0.2], [g0 + 1.0, 0.3, 0.3], [g0 + 1.4, 0.3, 0.2]]) {
      if (x + w <= g1 - 0.1 + 1e-9) add(x, x + w, 1.0, 1.0 + h, 0.2, 0.3)
    }
    B.push(...lampSilhouette(g0 + 0.5, 0.4))
  }
  return B
}

export function silhouetteBoxesForShop(shopVariant) {
  const wins = SHOP_WINDOWS[shopVariant]
  if (!wins) return []
  const boxes = []
  for (const w of wins) boxes.push(...windowSilhouetteBoxes(w.x0, w.x1, w.style))
  return boxes
}

export function pointInSilhouetteBox(p, b, eps = 1e-3) {
  return p[0] >= b.x0 - eps && p[0] <= b.x1 + eps
    && p[1] >= b.y0 - eps && p[1] <= b.y1 + eps
    && p[2] >= b.o0 - eps && p[2] <= b.o1 + eps
}

export function triangleInSilhouetteBoxes(pts, boxes) {
  for (const b of boxes) if (pts.every(p => pointInSilhouetteBox(p, b))) return true
  return false
}

export function planInteriorRows(v009Plan, manifest) {
  const byShop = roomsByShop(manifest)
  const rooms = manifest.variants
  const placements = [], unplaced = [], byVariant = {}, byShopCount = {}
  const chunks = {}
  let placedLod0 = 0, placedLod1 = 0
  for (const row of v009Plan.placements) {
    const roomName = byShop.get(row.variant)
    if (!roomName) continue
    const room = rooms[roomName]
    const roomTris = room.triangles
    const out = {
      chunk: row.chunk, side: row.side, sideName: row.sideName,
      blockId: row.blockId, blockAsset: row.blockAsset, district: row.district,
      v009Variant: row.variant, variant: roomName, kind: row.kind,
      bayPattern: row.bayPattern, bayIndex: row.bayIndex,
      width: row.width, bayCentreX: row.bayCentreX, x0: row.x0, x1: row.x1, u0: row.u0, u1: row.u1,
      widthInterior: room.widthInterior, depth: room.depth,
      floorY: room.floorY, ceilingY: room.ceilingY, frontY: room.frontY, backY: room.backY,
      trisLod0: roomTris.lod0, trisLod1: roomTris.lod1, litPanels: room.litPanels,
      lamp: room.lamp,
      attach: 'blockFrame T + X*(bayCentreX) + room local; same bay transform as the v009 row',
      frontCut: {
        suppressV009Glow: true,
        skipV009GlowReason: 'drop the placed v009 bay glow panes (flat lit window cards, door glass, transom) so the room shows through the v009 frames; keep masonry, trim and glass families',
        v009Silhouettes: {
          boxes: silhouetteBoxesForShop(row.variant),
          dropFamily: 'trim',
          match: 'drop a v009 trim triangle when all 3 of its vertices lie inside one box (bay-local x across bay, y height, o out from wall)',
          keep: 'v009 masonry, glass, non-bay glow panes, the shopfront frame (pilasters, fascia, sign, frame uprights, mullions, sill, stall riser), awning, door and every non-silhouette trim piece',
          restoreWithGlowBeyondCull: true,
          reason: 'the v009 flat-card display furniture in front of the lit card would block the room; drop it per room bay so the real room reads through the unchanged front',
        },
        v007WallOpening: wallOpeningFor(room),
      },
      cull: {...room.cull, restoreV009GlowBeyondCull: true},
    }
    placements.push(out)
    byVariant[roomName] = (byVariant[roomName] || 0) + 1
    byShopCount[room.variant || row.variant] = (byShopCount[row.variant] || 0) + 1
    placedLod0 += roomTris.lod0; placedLod1 += roomTris.lod1
    if (!chunks[row.chunk]) chunks[row.chunk] = {rooms: 0, placedLod0: 0, placedLod1: 0}
    chunks[row.chunk].rooms++
    chunks[row.chunk].placedLod0 += roomTris.lod0
    chunks[row.chunk].placedLod1 += roomTris.lod1
  }
  for (const u of v009Plan.unplaced) {
    const roomName = byShop.get(u.suggestedVariant)
    if (!roomName) continue
    unplaced.push({
      chunk: u.chunk, side: u.side, sideName: u.sideName,
      blockId: u.blockId, blockAsset: u.blockAsset, district: u.district,
      bayPattern: u.bayPattern, bayIndex: u.bayIndex, kind: u.kind, width: u.width,
      bayCentreX: u.bayCentreX, x0: u.x0, x1: u.x1, u0: u.u0, u1: u.u1,
      suggestedV009Variant: u.suggestedVariant,
      suggestedRoomVariant: roomName,
      trisLod0: rooms[roomName].triangles.lod0,
      trisLod1: rooms[roomName].triangles.lod1,
      reason: 'no v009 shopfront placed at this bay (see v009 placements.unplaced); the room sits behind the front',
    })
  }
  const sortedChunks = Object.fromEntries(Object.keys(chunks).map(Number).sort((a, b) => a - b).map(c => [String(c), chunks[c]]))
  return {
    placements, unplaced, chunks: sortedChunks,
    summary: {
      chunks: Object.keys(chunks).length,
      rooms: placements.length,
      unplaced: unplaced.length,
      byVariant, byShop: byShopCount,
      placedLod0, placedLod1,
      maxRoomLod0: Math.max(...placements.map(p => p.trisLod0)),
      cull: {...INTERIOR_CULL},
    },
  }
}
