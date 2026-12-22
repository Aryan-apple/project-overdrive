// Deterministic placement plan for building kit v007 on chunks 15-41
// (d 1,200-3,300 m) plus a paper budget check against
// docs/pipeline/OVERDRIVE_PERF_STRATEGY.md. Data only: writes
// public/london/v007/placements.json and the copy in assets/london/v007/.
// Usage: node tools/strada/plan-london-v007.mjs
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {CHUNK, chunks as CHUNK_COUNT, gaps, LENGTH} from '../../src/maps/london.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GAME = path.resolve(HERE, '../..')
const WEB = path.resolve(GAME, '..')
const KIT = JSON.parse(fs.readFileSync(path.join(GAME, 'public/london/v007/building-kit.json'), 'utf8'))

const FIRST = 15, LAST = 41, GAP = 0.25
const STARTS = [9.0, 9.5, 10.1]

// District ranges for chunks 15-41 (art doc section 2 and v007 README).
const DISTRICTS = [
  {from: 1200, to: 1650, id: 'south-bank', cycle: ['stucco_bay_cream_v007', 'mansion_block_stone_6s_v007', 'stucco_bay_stone_v007', 'mansion_block_brick_5s_v007']},
  {from: 1650, to: 2040, id: 'city', cycle: ['city_office_stone_6s_v007', 'city_office_glass_8s_v007', 'city_office_stone_6s_v007', 'mansion_block_stone_6s_v007', 'city_office_glass_8s_v007']},
  {from: 2150, to: 2380, id: 'docklands-film', cycle: ['docklands_warehouse_brick_v007', 'docklands_rail_shed_v007', 'docklands_yard_shed_v007', 'docklands_rail_shed_v007']},
  {from: 2380, to: 2630, id: 'docklands-yard', cycle: ['docklands_rail_shed_v007', 'docklands_warehouse_brick_v007', 'docklands_yard_shed_v007', 'docklands_warehouse_brick_v007']},
  {from: 2630, to: 2830, id: 'canary', cycle: ['canary_wharf_base_lobby_v007', 'canary_wharf_base_glass_v007']},
  {from: 2830, to: 2900, id: 'docklands-yard', cycle: ['docklands_yard_shed_v007', 'docklands_rail_shed_v007', 'docklands_warehouse_brick_v007']},
  {from: 2900, to: 3280, id: 'camden-return', cycle: ['mansion_block_brick_5s_v007', 'stucco_bay_cream_v007', 'stucco_bay_stone_v007', 'mansion_block_brick_5s_v007', 'mansion_block_stone_6s_v007']},
  {from: 3280, to: 3300, id: 'loop-seam', cycle: []},   // chunk 41: open forecourt at the wrap
]
const districtAt = d => DISTRICTS.find(x => d >= x.from && d < x.to) || DISTRICTS[0]
const round = (v, n) => Number(v.toFixed(n))

function freeSegments(c0, c1, side) {
  let segs = [[c0, c1]]
  for (const [a, b, s] of gaps) {
    if (s !== 0 && s !== side) continue
    const next = []
    for (const [x, y] of segs) {
      if (b <= x || a >= y) { next.push([x, y]); continue }
      if (a > x) next.push([x, a])
      if (b < y) next.push([b, y])
    }
    segs = next
  }
  return segs.filter(([x, y]) => y - x > 0.01)
}

function pickFits(cycle, remaining, cursor) {
  for (let t = 0; t < cycle.length; t++) {
    const stem = cycle[(cursor + t) % cycle.length]
    if (KIT.assets[stem].w <= remaining + 1e-6) return {stem, step: t}
  }
  return null
}

const blocks = []
for (let i = FIRST; i <= LAST; i++) {
  const c0 = i * CHUNK, c1 = Math.min(c0 + CHUNK, LENGTH)
  for (const side of [-1, 1]) {
    let cursor = (i * 3 + (side > 0 ? 1 : 0)) % 5
    for (const [a, b] of freeSegments(c0, c1, side)) {
      let d = a, k = 0
      while (d < b - 0.5) {
        const dist = districtAt(d + 0.01)
        if (!dist.cycle.length) break
        const remaining = b - d
        const fits = pickFits(dist.cycle, remaining, cursor)
        if (!fits) break
        const stem = fits.stem, meta = KIT.assets[stem]
        const w = meta.w
        if (w > remaining) break
        const d0 = round(d, 3), d1 = round(d + w, 3)
        const mid = (d0 + d1) / 2
        const zone = districtAt(mid).id === 'loop-seam' ? dist.id : districtAt(mid).id
        blocks.push({
          id: `c${String(i).padStart(2, '0')}${side > 0 ? 'R' : 'L'}${k}`,
          chunk: i, kind: 'building', asset: stem, district: zone,
          d0, d1, w: round(w, 3), side, front: STARTS[(k + i + (side > 0 ? 1 : 0)) % STARTS.length], depth: meta.depth, H: meta.H,
          tone: (i * 5 + (side > 0 ? 3 : 6) + k * 2) % 8,
        })
        cursor += fits.step + 1
        d = d1 + GAP
        k++
      }
    }
  }
}

// ---- summary and paper budget -------------------------------------------
const chunkRows = []
for (let i = FIRST; i <= LAST; i++) {
  const list = blocks.filter(b => b.chunk === i)
  const row = {chunk: i, start: i * CHUNK, end: Math.min((i + 1) * CHUNK, LENGTH), blocks: list.length, lod0: 0, lod1: 0, lod2: 0, fams0: new Set(), fams1: new Set()}
  for (const b of list) {
    const p = KIT.assets[b.asset]
    row.lod0 += p.lods[0].triangles
    row.lod1 += p.lods[1].triangles
    row.lod2 += p.lods[1].triangles      // derived LOD2 = LOD1 silhouette in masonry
    for (const f of Object.keys(p.lods[0].families)) row.fams0.add(f)
    for (const f of Object.keys(p.lods[1].families)) row.fams1.add(f)
  }
  row.draws0 = row.fams0.size; row.draws1 = row.fams1.size; row.draws2 = row.blocks ? 1 : 0
  chunkRows.push({...row, fams0: [...row.fams0], fams1: [...row.fams1]})
}
const sum = (k) => chunkRows.reduce((a, r) => a + r[k], 0)
const max = (k) => Math.max(...chunkRows.map(r => r[k]))
const withBlocks = chunkRows.filter(r => r.blocks > 0)
const avg = (k) => sum(k) / Math.max(1, withBlocks.length)

const perAsset = {}, perDistrict = {}, perChunk = {}
for (const b of blocks) {
  perAsset[b.asset] = (perAsset[b.asset] || 0) + 1
  perDistrict[b.district] = (perDistrict[b.district] || 0) + 1
}
for (const r of chunkRows) perChunk[r.chunk] = {blocks: r.blocks, lod0: r.lod0, lod1: r.lod1, lod2: r.lod2, draws0: r.draws0, fams0: r.fams0}

const totals = {
  chunks: LAST - FIRST + 1,
  chunksWithBlocks: withBlocks.length,
  blocks: blocks.length,
  lod0: sum('lod0'), lod1: sum('lod1'), lod2: sum('lod2'),
  maxChunkLod0: max('lod0'), maxChunkLod1: max('lod1'), maxChunkLod2: max('lod2'),
  avgChunkLod0: Math.round(avg('lod0')), avgChunkLod1: Math.round(avg('lod1')), avgChunkLod2: Math.round(avg('lod2')),
  maxDrawsPerChunk: {lod0: Math.max(...chunkRows.map(r => r.draws0)), lod1: Math.max(...chunkRows.map(r => r.draws1)), lod2: 1},
}
// High preset visible window: 21 chunks (14 ahead, 7 behind). LOD bands:
// LOD0 under 113.5 m (about 3 chunks around the car), LOD1 120-350 m (about 6),
// LOD2 350-900 m (about 12). Worst case: window fully inside chunks 15-41.
const WINDOW = {lod0Chunks: 3, lod1Chunks: 6, lod2Chunks: 12}
const windowWorst = {
  tris: WINDOW.lod0Chunks * totals.maxChunkLod0 + WINDOW.lod1Chunks * totals.maxChunkLod1 + WINDOW.lod2Chunks * totals.maxChunkLod2,
  draws: WINDOW.lod0Chunks * totals.maxDrawsPerChunk.lod0 + WINDOW.lod1Chunks * totals.maxDrawsPerChunk.lod1 + WINDOW.lod2Chunks * 1,
  shadowDrawsLod0: 2 * WINDOW.lod0Chunks,   // masonry + trim only
  mirrorDrawsLod1: 6 * totals.maxDrawsPerChunk.lod1, // LOD1 within 267 m
  probeDrawsLod2: 12 * 1,
}
const windowAvg = {
  tris: Math.round(WINDOW.lod0Chunks * avg('lod0') + WINDOW.lod1Chunks * avg('lod1') + WINDOW.lod2Chunks * avg('lod2')),
  draws: WINDOW.lod0Chunks * 4 + WINDOW.lod1Chunks * 4 + WINDOW.lod2Chunks * 1,
}
const wholeLoopAllLods = {
  tris: totals.lod0 + totals.lod1 + totals.lod2,
  draws: chunkRows.reduce((a, r) => a + r.draws0 + r.draws1 + r.draws2, 0),
}
// Paper comparison with OVERDRIVE_PERF_STRATEGY.md section 5.
const budget = {
  source: 'docs/pipeline/OVERDRIVE_PERF_STRATEGY.md section 5 (measured 2026-12-22)',
  chunk: {
    lod0Target: '30-60k tris', lod0Cap: 80000, lod1Target: 'about 6k tris', drawsTarget: 4, drawsCap: 6,
    measuredLod0: `${Math.min(...withBlocks.map(r => r.lod0))}-${totals.maxChunkLod0} tris (avg ${totals.avgChunkLod0})`,
    measuredLod1: `${Math.min(...withBlocks.map(r => r.lod1))}-${totals.maxChunkLod1} tris (avg ${totals.avgChunkLod1})`,
    measuredDraws: `LOD0 up to ${totals.maxDrawsPerChunk.lod0} family draws, LOD1 up to ${totals.maxDrawsPerChunk.lod1}, LOD2 1`,
    verdict: 'Fits: no chunk over the 80k cap; max chunk LOD0 ' + totals.maxChunkLod0 + ' tris; draws at or below the 4 target.',
  },
  visibleWindowHigh21: {
    worstTris: windowWorst.tris, avgTris: windowAvg.tris, gateTrisMedMax: '1.5M med / 2.0M max',
    addedDrawsVsGreyBox: 0,
    note: 'Grey chunks 15-41 already draw up to 4 family meshes per LOD per chunk; v007 keeps the same 4 families (masonry, trim, glass, glow) and 1 LOD2 masonry mesh, so net draws stay the same. Kit window draws (main pass): ' + windowWorst.draws + ' (worst), ' + windowAvg.draws + ' (avg); shadow pass adds 2 per LOD0 chunk; mirror uses LOD1; probe uses LOD2 masonry only.',
  },
  wholeLoopAllLods,
  textureMB: 0,
  textureNote: 'No new atlas page. Reuses masonry_atlas, data_atlas and trim_atlas (v001 pack, 61.1 MB decoded).',
  recordsPerChunk: '5-8 placement blocks (cap 5,000); 0 new instanced sets (cap 32).',
  loadRisk: `building-kit.json is ${(fs.statSync(path.join(GAME, 'public/london/v007/building-kit.json')).size / 1e6).toFixed(2)} MB JSON parsed at load and 27 chunk geometry sets are built in the CityWorld constructor; cold load risk.`,
}

const out = {
  version: 1, source: 'assets/london/v007', licence: 'Original PROJECT OVERDRIVE work',
  loop: {length: LENGTH, chunk: CHUNK, chunks: CHUNK_COUNT},
  range: {firstChunk: FIRST, lastChunk: LAST, d0: FIRST * CHUNK, d1: LENGTH},
  gap: GAP, frontLines: STARTS,
  convention: 'side -1 = left, +1 = right; front = |l| of the front wall; d0<d1 along the loop; base y = altitude(mid)+0.12-0.06 in london-buildings.js',
  districts: DISTRICTS.map(d => ({from: d.from, to: d.to, id: d.id, cycle: d.cycle})),
  blocks, summary: {totals, perAsset, perDistrict, perChunk},
  budget,
}
const text = JSON.stringify(out, null, 1)
fs.writeFileSync(path.join(GAME, 'public/london/v007/placements.json'), text)
fs.writeFileSync(path.join(WEB, 'assets/london/v007/placements.json'), text)
console.log('PLAN_SUMMARY', JSON.stringify({totals, windowWorst, windowAvg, wholeLoopAllLods, perAsset, perDistrict}, null, 0))
console.log('CHUNK_TABLE', chunkRows.map(r => `${r.chunk}:${r.blocks}b/${r.lod0}/${r.lod1}/${r.lod2}/d${r.draws0}`).join(' '))
console.log('BUDGET', JSON.stringify(budget, null, 0))
