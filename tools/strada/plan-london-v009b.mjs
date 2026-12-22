// Deterministic placement planner for the v009b shop interior rooms.
// Reads the approved v009 placements (read-only) and the v009b manifest, and
// attaches one room to every placed v009 shopfront row by variant.
// Writes:
//   game/public/london/v009b_interiors/placements.json
//   assets/london/v009b_interiors/placements.json (copy for the asset record)
// Same placements.json style as v009: chunk, side, block, bay, variant, frame,
// opening and cull data, plus unplaced shop bays and a summary.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {planInteriorRows, INTERIOR_CULL, roomsByShop, wallOpeningFor} from './london-interiors-model.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GAME = path.resolve(HERE, '../..')
const WEB = path.resolve(GAME, '..')
const ASSETS = path.join(WEB, 'assets/london/v009b_interiors')
const PUB = path.join(GAME, 'public/london/v009b_interiors')

const v009 = JSON.parse(fs.readFileSync(path.join(GAME, 'public/london/v009/placements.json'), 'utf8'))
const man = JSON.parse(fs.readFileSync(path.join(ASSETS, 'manifest.json'), 'utf8'))
const kit = JSON.parse(fs.readFileSync(path.join(PUB, 'manifest.json'), 'utf8'))
const plan = planInteriorRows(v009, kit)

// sanity: every room placed must exist in the GLB manifest
for (const p of plan.placements) if (!man.variants.some(v => v.name === p.variant)) throw new Error('unknown room ' + p.variant)
const byShop = roomsByShop(kit)
const roomForShop = Object.fromEntries([...byShop.entries()])
const out = {
  version: 'v009b',
  source: 'assets/london/v009b_interiors (original work, Blender 5.3.1)',
  licence: 'Original PROJECT OVERDRIVE asset',
  grid: 0.1,
  frame: {
    x: 'local X across bay, centred on 0; bayCentreX is the offset from the block front-wall centre along blockFrame X',
    y: 'kit base at 0 (blockFrame T[1]); room floor at +0.1, ceiling at +2.6',
    z: 'asset +Z out from wall toward road; wall plane at block front (blockFrame T, Z 0); room sits behind the wall at Z -0.1 .. -depth',
    u: 'u0/u1 = metres along the block front wall from its left end (copied from the v009 row)',
  },
  conventions: {
    attach: 'For each row use the v009 row transform: world = blockFrame(block).T + blockFrame.X*(bayCentreX + x) + blockFrame.Z*z, y = F.T[1] + y. Same bay as the v009 shop row named by v009Variant.',
    roomForShop,
    frontCut: 'A room replaces the flat v009 lit cards behind the existing front: drop the v009 glow-family panes of this bay (meshes whose UV/position belong to the bay; the whole row variant in detail-kit) and keep v009 masonry, trim and glass. Drop v007 front-wall triangles in frontCut.v007WallOpening (bay-local rect, ray out of wall <= 0.35 m) so the room back wall shows through the opening.',
    lod: 'cull.lod0MaxMetres 18: room LOD0 (box + counter + shelving + pendant). 18 < d <= 45: room LOD1 (box shell only, 10 tris). d > 45: drop the room and restore the v009 glow panes (flat card) for that bay.',
    draws: 'Rooms merge into the same four LDN1 families per chunk/LOD: masonry (v008 pages), trim (v001 trim atlas), glow (M_GlassLit lamp bulb). No glass family, no new material, no new texture.',
  },
  cull: INTERIOR_CULL,
  rooms: Object.fromEntries(Object.entries(kit.variants).map(([name, v]) => [name, {
    forShop: v.forShop, width: v.width, widthInterior: v.widthInterior, depth: v.depth,
    floorY: v.floorY, ceilingY: v.ceilingY, frontY: v.frontY, backY: v.backY,
    opening: wallOpeningFor(v), cull: v.cull, lamp: v.lamp,
    trisLod0: v.triangles.lod0, trisLod1: v.triangles.lod1, litPanels: v.litPanels,
  }])),
  summary: plan.summary,
  chunks: plan.chunks,
  placements: plan.placements,
  unplaced: plan.unplaced,
}
fs.writeFileSync(path.join(PUB, 'placements.json'), JSON.stringify(out, null, 1))
fs.writeFileSync(path.join(ASSETS, 'placements.json'), JSON.stringify(out, null, 1))
console.log('PLAN v009b', JSON.stringify(out.summary))
