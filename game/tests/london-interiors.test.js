// London shop interior rooms v009b runtime data: interiors kit, geometry-only
// GLB check, room frame/grid, lamp glow hash, materials, pure cull/opening
// logic and the deterministic placement plan. Data only; no src/ change.
// The model helpers live here so the test has no dependency on the private
// tools/ folder.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PUB = path.resolve(HERE, '../public/london')
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'))
const kit = read(path.join(PUB, 'v009b_interiors/interiors-kit.json'))
const man = read(path.join(PUB, 'v009b_interiors/manifest.json'))
const plan = read(path.join(PUB, 'v009b_interiors/placements.json'))
const v9kit = read(path.join(PUB, 'v009/detail-kit.json'))
const v9plan = read(path.join(PUB, 'v009/placements.json'))
const v7kit = read(path.join(PUB, 'v007/building-kit.json'))
const v7plan = read(path.join(PUB, 'v007/placements.json'))
const v8 = read(path.join(PUB, 'v008/manifest.json'))
const v1 = read(path.join(PUB, 'v001/manifest.json'))
// Silhouette boxes are the bay-local trim target list generated from the v009
// detail-kit geometry by the offline plan tool.
const silhouetteBoxes = read(path.resolve(HERE, 'fixtures/london-v009-silhouette-boxes.json'))
const BAY = 1.45

const INTERIOR_CULL = {lod0MaxMetres: 18, lod1MaxMetres: 45, cullMetres: 45}
function chooseInteriorLod(distance) {
  if (!(distance >= 0)) return null
  if (distance <= INTERIOR_CULL.lod0MaxMetres) return 0
  if (distance <= INTERIOR_CULL.lod1MaxMetres) return 1
  return null
}
function inWallOpening(x, y, out, op) {
  return x >= op.x0 && x <= op.x1 && y >= op.z0 && y <= op.z1 && out >= op.outMin && out <= op.outMax
}
function roomsByShop(manifest) {
  const map = new Map()
  for (const [room, v] of Object.entries(manifest.variants)) if (v.forShop) map.set(v.forShop, room)
  return map
}
function wallOpeningFor(room) {
  const width = room.width_interior ?? room.widthInterior
  return {
    x0: -width / 2,
    x1: width / 2,
    z0: 0.1,
    z1: 2.6,
    outMin: -0.05,
    outMax: 0.35,
    note: 'drop v007 front-wall triangles in this bay-local rect up to 0.35 m proud of the wall plane',
  }
}
function silhouetteBoxesForShop(shop) {
  return (silhouetteBoxes[shop] ?? []).map(b => ({...b}))
}
function triangleInSilhouetteBoxes(tri, boxes) {
  const inside = ([x, y, o], b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && o >= b.o0 && o <= b.o1
  return boxes.some(b => tri.every(p => inside(p, b)))
}
function planInteriorRows(v9, manifest) {
  const byShop = roomsByShop(manifest)
  const placements = []
  for (const row of v9.placements) {
    if (!['W', 'N'].includes(row.kind) || v9kit.variants[row.variant].kind !== 'shop') continue
    const variant = byShop.get(row.variant)
    const room = kit.variants[variant]
    placements.push({
      chunk: row.chunk,
      side: row.side,
      sideName: row.sideName,
      blockId: row.blockId,
      blockAsset: row.blockAsset,
      district: row.district,
      v009Variant: row.variant,
      variant,
      kind: row.kind,
      bayPattern: row.bayPattern,
      bayIndex: row.bayIndex,
      width: row.width,
      bayCentreX: row.bayCentreX,
      x0: row.x0,
      x1: row.x1,
      u0: row.u0,
      u1: row.u1,
      widthInterior: room.width_interior,
      depth: room.depth,
      floorY: 0.1,
      ceilingY: 2.6,
      frontY: -0.1,
      backY: room.back_y,
      trisLod0: room.lods['0'].triangles,
      trisLod1: room.lods['1'].triangles,
      litPanels: room.lods['0'].families.glow.meshes.length,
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
      cull: {...INTERIOR_CULL, restoreV009GlowBeyondCull: true},
    })
  }
  const unplaced = []
  for (const row of v9.unplaced) {
    if (v9kit.variants[row.suggestedVariant]?.kind !== 'shop') continue
    const variant = byShop.get(row.suggestedVariant)
    const room = kit.variants[variant]
    unplaced.push({
      chunk: row.chunk,
      side: row.side,
      sideName: row.sideName,
      blockId: row.blockId,
      blockAsset: row.blockAsset,
      district: row.district,
      bayPattern: row.bayPattern,
      bayIndex: row.bayIndex,
      kind: row.kind,
      width: row.width,
      bayCentreX: row.bayCentreX,
      x0: row.x0,
      x1: row.x1,
      u0: row.u0,
      u1: row.u1,
      suggestedV009Variant: row.suggestedVariant,
      suggestedRoomVariant: variant,
      trisLod0: room.lods['0'].triangles,
      trisLod1: room.lods['1'].triangles,
      reason: 'no v009 shopfront placed at this bay (see v009 placements.unplaced); the room sits behind the front',
    })
  }
  const chunks = {}
  for (const r of placements) {
    const key = String(r.chunk)
    if (!chunks[key]) chunks[key] = {rooms: 0, placedLod0: 0, placedLod1: 0}
    chunks[key].rooms++
    chunks[key].placedLod0 += r.trisLod0
    chunks[key].placedLod1 += r.trisLod1
  }
  const byVariant = {}, shopCounts = {}
  for (const r of placements) {
    byVariant[r.variant] = (byVariant[r.variant] ?? 0) + 1
    shopCounts[r.v009Variant] = (shopCounts[r.v009Variant] ?? 0) + 1
  }
  const summary = {
    chunks: Object.keys(chunks).length,
    rooms: placements.length,
    unplaced: unplaced.length,
    byVariant,
    byShop: shopCounts,
    placedLod0: placements.reduce((a, r) => a + r.trisLod0, 0),
    placedLod1: placements.reduce((a, r) => a + r.trisLod1, 0),
    maxRoomLod0: Math.max(...placements.map(r => r.trisLod0)),
    cull: {...INTERIOR_CULL},
  }
  return {placements, unplaced, chunks, summary}
}

const fract = x => x - Math.floor(x)
function h21(px, py) {
  let qx = fract(px * 0.1031), qy = fract(py * 0.1031), qz = fract(px * 0.1031)
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33)
  qx += d; qy += d; qz += d
  return fract((qx + qy) * qz)
}
function litPass(u, v, tone) {
  const bay = u / BAY, storey = (v + 0.05) / 3.0
  const h = h21(Math.floor(bay + tone * 0.37) + tone * 7.3, Math.floor(storey) + tone * 7.3)
  return h < (Math.floor(storey) < 1 ? 0.58 : 0.37)
}
function readGLB(file) {
  const buf = fs.readFileSync(file)
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', file)
  assert.equal(buf.readUInt32LE(4), 2)
  assert.equal(buf.readUInt32LE(8), buf.length)
  const n = buf.readUInt32LE(12)
  return JSON.parse(buf.subarray(20, 20 + n).toString('utf8').replace(/\0+$/, ''))
}

test('v009b rooms: 7 variants, 14 GLBs, tri budgets (room < 4,000, set < 28,000), LOD1 shell only', () => {
  const names = Object.keys(kit.variants)
  assert.equal(names.length, 7)
  const shops = Object.keys(v9kit.variants).filter(n => v9kit.variants[n].kind === 'shop')
  assert.equal(shops.length, 7)
  for (const shop of shops) assert.ok(names.some(n => kit.variants[n].forShop === shop), 'room for ' + shop)
  let t0 = 0, t1 = 0, glbs = 0, glowMeshes = 0
  for (const [name, v] of Object.entries(kit.variants)) {
    assert.equal(v.kind, 'room')
    assert.deepEqual(Object.keys(v.lods), ['0', '1'])
    const l0 = v.lods['0'], l1 = v.lods['1']
    assert.equal(l0.lod, 0); assert.equal(l1.lod, 1)
    assert.ok(l0.triangles < 4000, `${name} under 4,000 LOD0 tris (${l0.triangles})`)
    assert.equal(l1.triangles, 10, name + ' LOD1 is the open-box shell only')
    assert.ok(l1.triangles / l0.triangles < 0.20, name + ' LOD1 ratio')
    assert.deepEqual(Object.keys(l1.families), ['masonry'], name + ' LOD1 walls use v008 masonry only')
    for (const [key, L] of [['0', l0], ['1', l1]]) {
      let tris = 0
      for (const [fam, g] of Object.entries(L.families)) {
        assert.ok(['masonry', 'trim', 'glass', 'glow'].includes(fam), 'family ' + fam)
        let ft = 0
        for (const m of g.meshes) {
          assert.equal(m.idx.length, m.tris * 3)
          assert.equal(m.pos.length / 3, m.nrm.length / 3)
          assert.equal(m.uv.length, m.pos.length / 3 * 2, name + ' explicit uv on every mesh')
          assert.ok(m.pos.every(Number.isFinite) && m.nrm.every(Number.isFinite) && m.uv.every(Number.isFinite))
          assert.ok(m.idx.every(x => x >= 0 && x < m.pos.length / 3))
          assert.equal(m.col.length, 3); assert.equal(m.col255.length, 3)
          if (fam === 'masonry' || fam === 'glass') assert.ok(m.tileCell >= 0 && m.tileCell <= 5, 'v008 tileCell')
          else assert.equal(m.tileCell, -1, 'trim/glow tileCell -1')
          if (fam === 'glow') {
            glowMeshes++
            assert.equal(m.mat, 'M_GlassLit'); assert.equal(m.cell, 8); assert.equal(m.dataCell, 3)
            assert.equal(m.baySlot, 0); assert.equal(m.storey, 0); assert.equal(m.lit, true)
          }
          ft += m.tris
        }
        assert.equal(ft, g.tris)
        tris += ft
      }
      assert.equal(tris, L.triangles)
      if (key === '0') t0 += tris; else t1 += tris
    }
    assert.ok((l0.families.glow ? l0.families.glow.meshes.length : 0) > 0, name + ' has a glowing lamp')
    assert.equal(l1.families.glow, undefined, 'LOD1 lamp is omitted')
    for (const suffix of ['', '_lod1']) {
      const f = path.join(PUB, 'v009b_interiors/exports', name + suffix + '.glb')
      assert.ok(fs.existsSync(f), 'runtime GLB ' + name + suffix)
      glbs++
    }
  }
  assert.equal(glbs, 14)
  assert.equal(t0, 1456)
  assert.equal(t1, 70)
  assert.ok(t0 < 28000, 'LOD0 set under 28,000 triangles')
  assert.equal(kit.totals.triangles_lod0, t0)
  assert.equal(kit.totals.triangles_lod1, t1)
  assert.equal(kit.totals.lit_panels_lod0, glowMeshes)
  assert.equal(kit.totals.lit_panels_lod1, 0)
  assert.deepEqual(kit.cull, {lod0MaxMetres: 18, lod1MaxMetres: 45, cullMetres: 45})
  // GLB geometry-only: no images, textures, samplers, texture refs or emissive
  for (const name of names) for (const suffix of ['', '_lod1']) {
    const doc = readGLB(path.join(PUB, 'v009b_interiors/exports', name + suffix + '.glb'))
    assert.equal((doc.images || []).length, 0, name + suffix + ' images')
    assert.equal((doc.textures || []).length, 0, name + suffix + ' textures')
    assert.equal((doc.samplers || []).length, 0, name + suffix + ' samplers')
    for (const md of doc.materials) {
      assert.ok(kit.materials[md.name], 'GLB material in kit map ' + md.name)
      assert.ok(v1.materials[md.name] || v8.materials[md.name], 'material exists in v001/v008: ' + md.name)
      const pbr = md.pbrMetallicRoughness || {}
      assert.ok(Array.isArray(pbr.baseColorFactor) && pbr.baseColorFactor.length === 4, 'baseColorFactor ' + md.name)
      assert.ok(typeof pbr.roughnessFactor === 'number', 'roughnessFactor ' + md.name)
      for (const k of ['baseColorTexture', 'metallicRoughnessTexture']) assert.equal(pbr[k], undefined, md.name + ' ' + k)
      for (const k of ['normalTexture', 'occlusionTexture', 'emissiveTexture']) assert.equal(md[k], undefined, md.name + ' ' + k)
      assert.equal(md.emissiveFactor, undefined, 'no emissiveFactor ' + md.name)
    }
  }
})

test('v009b room frame: 0.1 m grid, floor 0.1, ceiling 2.6, side walls W/2-0.1, back depth, lamp hash', () => {
  const onGrid = v => Math.abs(v * 10 - Math.round(v * 10)) < 1e-4
  let glowMeshes = 0
  for (const [name, v] of Object.entries(kit.variants)) {
    const D = v.depth
    assert.ok(D >= 3 && D <= 4, name + ' depth 3-4 m')
    assert.ok(Math.abs(v.width_interior - (v.width - 0.2)) < 1e-9, name + ' interior width = bay - 0.2')
    assert.equal(v.floor_y, 0.1); assert.equal(v.ceiling_y, 2.6); assert.equal(v.front_y, -0.1)
    assert.ok(Math.abs(v.back_y - (-0.1 + D)) < 1e-9)
    for (const L of Object.values(v.lods)) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity
      for (const [fam, g] of Object.entries(L.families)) for (const m of g.meshes) {
        for (let i = 0; i < m.pos.length; i += 3) {
          const x = m.pos[i], y = m.pos[i + 1], z = m.pos[i + 2]
          assert.ok(onGrid(x) && onGrid(y) && onGrid(z), `${name} off 0.1 grid ${x},${y},${z}`)
          minX = Math.min(minX, x); maxX = Math.max(maxX, x)
          minY = Math.min(minY, y); maxY = Math.max(maxY, y)
          minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z)
        }
        if (fam === 'glow') {
          glowMeshes++
          assert.equal(m.mat, 'M_GlassLit'); assert.equal(m.cell, 8)
          assert.ok(Number.isInteger(m.dataCell) && m.dataCell >= 0 && m.dataCell < 8)
          for (let i = 0; i < m.uv.length; i += 2) {
            const u = m.uv[i], vv = m.uv[i + 1]
            assert.ok(litPass(u, vv, m.dataCell), `${name} lamp hash fails u=${u} v=${vv} tone=${m.dataCell}`)
            assert.equal(Math.floor(u / BAY), m.baySlot, name + ' lamp u outside bay slot')
            assert.ok(vv >= 0 && vv <= 2.9, name + ' lamp v inside storey 0')
          }
        }
      }
      // glTF frame: X across, Y up, Z out toward road (room behind wall -> negative Z)
      assert.ok(Math.abs(minX + (v.width / 2 - 0.1)) < 1e-6 && Math.abs(maxX - (v.width / 2 - 0.1)) < 1e-6, name + ' x bounds')
      assert.ok(Math.abs(minY - 0.1) < 1e-6 && Math.abs(maxY - 2.6) < 1e-6, name + ' y bounds floor/ceiling')
      assert.ok(Math.abs(maxZ - 0.1) < 1e-6, name + ' front rim at z=+0.1')
      assert.ok(Math.abs(minZ - (-D + 0.1)) < 1e-6, name + ' back wall at z=-depth+0.1')
    }
    // LOD0 and LOD1 have identical bounds (LOD1 is the same open box)
    const b = L => {
      let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
      for (const g of Object.values(L.families)) for (const m of g.meshes) for (let i = 0; i < m.pos.length; i += 3) {
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.pos[i + k]); hi[k] = Math.max(hi[k], m.pos[i + k]) }
      }
      return [lo, hi]
    }
    assert.deepEqual(b(v.lods['0']), b(v.lods['1']), name + ' LOD bounds match')
  }
  assert.equal(glowMeshes, 35)
})

test('v009b materials reuse v008 page cells and v001 trim cells; no new material or atlas page', () => {
  for (const [name, m] of Object.entries(kit.materials)) {
    assert.ok(m.runtimeMat, name + ' runtimeMat')
    assert.ok(['masonry', 'trim', 'glass', 'glow'].includes(m.family))
    assert.equal(m.col.length, 3); assert.equal(m.col255.length, 3)
    if (name.startsWith('M_V008_')) {
      assert.equal(m.v008, true)
      assert.ok(v8.materials[name], 'v008 manifest material ' + name)
      assert.equal(m.tileCell, v8.materials[name].cell, 'tile cell ' + name)
      assert.equal(m.cell, v8.materials[name].cell)
      assert.ok(m.family === 'masonry' || m.family === 'glass')
    } else if (name === 'M_GlassLit') {
      assert.equal(m.family, 'glow'); assert.equal(m.cell, 8); assert.equal(m.spec, 0); assert.equal(m.tileCell, -1)
      assert.deepEqual(m.col255, [255, 214, 170])
    } else {
      assert.equal(m.family, 'trim')
      const rt = v1.materials[m.runtimeMat]
      assert.ok(rt && Number.isFinite(rt.trimCell), 'trim target ' + name)
      assert.equal(m.cell, rt.trimCell, 'trim cell from v001 manifest')
      assert.equal(m.tileCell, -1)
    }
    assert.equal(m.newV009, undefined, 'no new v009 material names')
  }
  assert.deepEqual(Object.keys(kit.materials).filter(n => n.startsWith('M_V009_')), [])
  for (const [vname, v] of Object.entries(kit.variants)) for (const L of Object.values(v.lods))
    for (const g of Object.values(L.families)) for (const m of g.meshes) {
      const mm = kit.materials[m.mat]
      assert.ok(mm, 'mesh material ' + m.mat)
      assert.equal(m.cell, mm.cell); assert.equal(m.runtimeMat, mm.runtimeMat); assert.equal(m.family, mm.family)
      assert.equal(m.tileCell, mm.tileCell)
    }
  assert.deepEqual(man.materials && Object.keys(man.materials).sort(), Object.keys(kit.materials).sort())
})

test('v009b pure logic: cull LOD thresholds, wall opening test, room lookup', () => {
  assert.deepEqual(INTERIOR_CULL, {lod0MaxMetres: 18, lod1MaxMetres: 45, cullMetres: 45})
  assert.equal(chooseInteriorLod(0), 0)
  assert.equal(chooseInteriorLod(4.6), 0)
  assert.equal(chooseInteriorLod(18), 0)
  assert.equal(chooseInteriorLod(18.01), 1)
  assert.equal(chooseInteriorLod(45), 1)
  assert.equal(chooseInteriorLod(45.01), null)
  assert.equal(chooseInteriorLod(200), null)
  assert.equal(chooseInteriorLod(-1), null)
  assert.equal(chooseInteriorLod(NaN), null)
  const op = {x0: -1.7, x1: 1.7, z0: 0.1, z1: 2.6, outMin: -0.05, outMax: 0.35}
  assert.equal(inWallOpening(0, 1.6, 0, op), true)
  assert.equal(inWallOpening(-1.7, 0.1, -0.05, op), true)
  assert.equal(inWallOpening(1.71, 1.6, 0, op), false)
  assert.equal(inWallOpening(0, 2.61, 0, op), false)
  assert.equal(inWallOpening(0, 1.6, 0.36, op), false)
  assert.equal(inWallOpening(0, 1.6, -0.06, op), false)
  const map = roomsByShop(man)
  assert.equal(map.size, 7)
  for (const [shop, room] of map) {
    assert.ok(shop.endsWith('_v009') && shop.startsWith('shop_'))
    assert.ok(room.endsWith('_v009b') && room.startsWith('room_'))
    assert.equal(kit.variants[room].forShop, shop)
  }
  assert.equal(map.get('shop_wide_awning_shelf_v009'), 'room_shop_wide_awning_shelf_v009b')
  assert.equal(map.get('entrance_porch_stone_v009'), undefined)
  assert.equal(map.get('warehouse_roller_shutter_v009'), undefined)
  // v009 silhouette boxes: one list per shop variant; shelf counter in, frame out
  for (const shop of Object.keys(v9kit.variants).filter(n => v9kit.variants[n].kind === 'shop')) {
    const boxes = silhouetteBoxesForShop(shop)
    assert.ok(boxes.length >= 15, shop + ' silhouette boxes ' + boxes.length)
    for (const b of boxes) {
      assert.ok(b.x1 > b.x0 && b.y1 > b.y0 && b.o1 > b.o0, shop + ' box volume')
      assert.ok(b.o0 >= 0.1 - 1e-9 && b.o1 <= 0.4 + 1e-9, shop + ' box out 0.1..0.4')
      assert.ok(b.y0 >= 0.6 - 1e-9 && b.y1 <= 2.5 + 1e-9, shop + ' box height 0.6..2.5')
      assert.ok(b.x0 >= -1.8 && b.x1 <= 1.8, shop + ' box inside bay')
    }
  }
  assert.equal(silhouetteBoxesForShop('entrance_porch_stone_v009').length, 0)
  const shelfBoxes = silhouetteBoxesForShop('shop_wide_awning_shelf_v009')
  // counter box triangle (bay-local x, y height, z out) is a silhouette
  assert.equal(triangleInSilhouetteBoxes([[0, 0.6, 0.2], [0.6, 0.6, 0.2], [0.6, 0.9, 0.2]], shelfBoxes), true)
  // frame upright / sill / wall-plane points are not silhouettes
  assert.equal(triangleInSilhouetteBoxes([[-1.55, 1.0, 0.4], [-1.55, 1.0, 0.0], [-1.55, 2.0, 0.4]], shelfBoxes), false)
  assert.equal(triangleInSilhouetteBoxes([[0, 0.55, 0.4], [0.6, 0.55, 0.4], [0.6, 0.55, 0.4]], shelfBoxes), false)
  assert.equal(triangleInSilhouetteBoxes([[0, 1.6, 0.0], [0.6, 1.6, 0.0], [0.6, 2.0, 0.0]], shelfBoxes), false)
})

test('v009b placement plan: deterministic 152 rooms on v009 shop bays, 175 unplaced, openings and cull valid', () => {
  assert.equal(plan.version, 'v009b')
  assert.equal(plan.grid, 0.1)
  const v9ByKey = new Map(v9plan.placements.map(r => [r.blockId + ':' + r.bayIndex, r]))
  const blocks = new Map(v7plan.blocks.map(b => [b.id, b]))
  const shopRows = v9plan.placements.filter(r => ['W', 'N'].includes(r.kind) && v9kit.variants[r.variant].kind === 'shop')
  assert.equal(shopRows.length, 152)
  assert.equal(plan.placements.length, 152)
  const byShop = roomsByShop(man)
  const seen = new Set()
  let t0 = 0, t1 = 0
  for (const r of plan.placements) {
    const key = r.blockId + ':' + r.bayIndex
    assert.ok(!seen.has(key), 'unique bay ' + key); seen.add(key)
    const v9 = v9ByKey.get(key)
    assert.ok(v9, 'room bay has a v009 row ' + key)
    assert.equal(r.v009Variant, v9.variant)
    assert.equal(r.variant, byShop.get(v9.variant))
    assert.equal(r.chunk, v9.chunk); assert.equal(r.side, v9.side)
    assert.equal(r.blockId, v9.blockId); assert.equal(r.blockAsset, v9.blockAsset)
    assert.equal(r.width, v9.width); assert.equal(r.bayCentreX, v9.bayCentreX)
    assert.equal(r.x0, v9.x0); assert.equal(r.x1, v9.x1); assert.equal(r.u0, v9.u0); assert.equal(r.u1, v9.u1)
    const b = blocks.get(r.blockId); assert.ok(b, 'block exists ' + r.blockId)
    const bw = v7kit.assets[b.asset].w
    assert.ok(r.x0 >= -bw / 2 - 1e-6 && r.x1 <= bw / 2 + 1e-6, r.blockId + ' bay inside block')
    const room = kit.variants[r.variant]
    assert.equal(r.widthInterior, room.width_interior)
    assert.equal(r.depth, room.depth)
    assert.ok(r.depth >= 3 && r.depth <= 4)
    assert.equal(r.floorY, 0.1); assert.equal(r.ceilingY, 2.6); assert.equal(r.frontY, -0.1)
    assert.equal(r.backY, room.back_y)
    assert.equal(r.trisLod0, room.lods['0'].triangles)
    assert.equal(r.trisLod1, room.lods['1'].triangles)
    assert.ok(r.trisLod0 < 4000)
    assert.equal(r.litPanels, room.lods['0'].families.glow.meshes.length)
    assert.deepEqual(r.lamp, room.lamp)
    // front cut data: v009 glow panes dropped, v007 wall opening matches the room interior
    assert.equal(r.frontCut.suppressV009Glow, true)
    const sil = r.frontCut.v009Silhouettes
    assert.ok(sil && Array.isArray(sil.boxes) && sil.boxes.length > 0, 'silhouette boxes ' + r.v009Variant)
    assert.deepEqual(sil.boxes, silhouetteBoxesForShop(r.v009Variant))
    assert.equal(sil.dropFamily, 'trim')
    assert.equal(sil.restoreWithGlowBeyondCull, true)
    const op = r.frontCut.v007WallOpening
    assert.deepEqual(op, wallOpeningFor(room))
    const hw = r.widthInterior / 2
    assert.ok(Math.abs(op.x0 + hw) < 1e-9 && Math.abs(op.x1 - hw) < 1e-9)
    assert.ok(r.bayCentreX + op.x0 >= r.x0 + 0.09 && r.bayCentreX + op.x1 <= r.x1 - 0.09, 'opening inside bay')
    assert.equal(op.z0, 0.1); assert.equal(op.z1, 2.6)
    assert.equal(op.outMin, -0.05); assert.equal(op.outMax, 0.35)
    assert.equal(r.cull.lod0MaxMetres, 18); assert.equal(r.cull.lod1MaxMetres, 45); assert.equal(r.cull.cullMetres, 45)
    assert.equal(r.cull.restoreV009GlowBeyondCull, true)
    t0 += r.trisLod0; t1 += r.trisLod1
  }
  // every v009 shop row got a room; no entrance or warehouse row got one
  for (const r of v9plan.placements) {
    const isShop = v9kit.variants[r.variant].kind === 'shop'
    assert.equal(seen.has(r.blockId + ':' + r.bayIndex), isShop, 'room only on shop bays: ' + r.blockId + ':' + r.bayIndex)
  }
  // summary, per-chunk and unplaced rows
  assert.equal(plan.summary.rooms, 152)
  assert.equal(plan.summary.placedLod0, t0)
  assert.equal(plan.summary.placedLod1, t1)
  assert.equal(plan.summary.maxRoomLod0, 228)
  assert.equal(plan.summary.chunks, Object.keys(plan.chunks).length)
  assert.ok(plan.summary.chunks >= 3)
  for (const [c, ch] of Object.entries(plan.chunks)) {
    const rows = plan.placements.filter(r => String(r.chunk) === c)
    assert.equal(ch.rooms, rows.length, 'chunk rooms ' + c)
    assert.equal(ch.placedLod0, rows.reduce((a, r) => a + r.trisLod0, 0), 'chunk tris ' + c)
    assert.equal(ch.placedLod1, rows.reduce((a, r) => a + r.trisLod1, 0), 'chunk lod1 ' + c)
  }
  assert.equal(plan.unplaced.length, 175)
  for (const u of plan.unplaced) {
    assert.ok(u.suggestedRoomVariant && kit.variants[u.suggestedRoomVariant], 'unplaced suggested room')
    assert.equal(kit.variants[u.suggestedRoomVariant].forShop, u.suggestedV009Variant)
    assert.ok(u.reason.includes('no v009 shopfront'))
    assert.ok(!seen.has(u.blockId + ':' + u.bayIndex), 'unplaced disjoint from rooms')
  }
  // deterministic: regenerating from the v009 plan + manifest gives the same data
  const again = planInteriorRows(v9plan, man)
  assert.deepEqual(again.placements, plan.placements)
  assert.deepEqual(again.unplaced, plan.unplaced)
  assert.deepEqual(again.chunks, plan.chunks)
  assert.deepEqual(again.summary, plan.summary)
  assert.deepEqual(plan.rooms.room_shop_wide_awning_shelf_v009b.opening, wallOpeningFor(kit.variants.room_shop_wide_awning_shelf_v009b))
})
