// Runtime copy and kit manifest for the London building kit v007 (original
// PROJECT OVERDRIVE work, assets/london/v007). Reads the 22 v007 GLBs, writes
// one compact public/london/v007/building-kit.json (flat geometry grouped per
// piece / LOD / family, material cell ids resolved against the v001 manifest
// material table plus the v008 facade texture set material table) and copies
// the GLBs and README beside it. No new art.
// Usage: node tools/strada/import-london-v007.mjs
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GAME = path.resolve(HERE, '../..')
const WEB = path.resolve(GAME, '..')
const SRC = path.join(WEB, 'assets/london/v007')
const OUT = path.join(GAME, 'public/london/v007')
const MANIFEST = path.join(GAME, 'public/london/v001/manifest.json')
const FACADE_MANIFEST = path.join(WEB, 'assets/london/v008/manifest.json')
const FACADE = JSON.parse(fs.readFileSync(FACADE_MANIFEST, 'utf8'))

const CT = {5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array}
const NC = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4}
const lin2srgb = v => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
const round = (v, n) => Number(v.toFixed(n))

function readGLB(file) {
  const b = fs.readFileSync(file)
  if (b.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a GLB: ' + file)
  let p = 12, json = null, bin = null
  while (p < b.length) {
    const len = b.readUInt32LE(p), type = b.readUInt32LE(p + 4), d = b.subarray(p + 8, p + 8 + len)
    if (type === 0x4e4f534a) json = JSON.parse(d.toString('utf8'))
    else if (type === 0x004e4942) bin = d
    p += 8 + len
  }
  const j = json, dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength)
  const accessor = i => {
    const a = j.accessors[i], bv = j.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type]
    const cnt = a.count * n, out = new Float64Array(cnt)
    const stride = bv.byteStride || n * T.BYTES_PER_ELEMENT, off = (bv.byteOffset || 0) + (a.byteOffset || 0)
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
      const o = off + k * stride + c * T.BYTES_PER_ELEMENT
      out[k * n + c] = T === Float32Array ? dv.getFloat32(o, true) : T === Uint16Array ? dv.getUint16(o, true) :
        T === Uint32Array ? dv.getUint32(o, true) : T === Uint8Array ? dv.getUint8(o) :
        T === Int8Array ? dv.getInt8(o) : T === Int16Array ? dv.getInt16(o, true) : dv.getUint8(o)
    }
    return {data: out, count: a.count, n}
  }
  const materials = (j.materials || []).map(m => {
    const pbr = m.pbrMetallicRoughness || {}
    return {name: m.name, base: (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 3).map(v => round(lin2srgb(v), 4))}
  })
  return {json: j, accessor, materials, nodes: j.nodes || [], meshes: j.meshes || []}
}
function nodeMatrix(n) {
  const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1]
  const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2
  const wx = w * x2, wy = w * y2, wz = w * z2
  return [(1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0, t[0], t[1], t[2], 1]
}
const mul = (a, b) => {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

// Piece metadata: same numbers as assets/london/v007/src/build_v007.py KIT.
const BAY = 3.486
const KIT = {
  stucco_bay_cream_v007: {family: 'stucco', name: 'Stucco bay, cream render', w: 12.0, depth: 7.0, H: 13.08},
  stucco_bay_stone_v007: {family: 'stucco', name: 'Stucco bay, Portland stone', w: 12.0, depth: 7.0, H: 13.08},
  mansion_block_brick_5s_v007: {family: 'mansion', name: 'Mansion block, brick 5 storeys', w: BAY * 7, depth: 12.0, H: 17.12},
  mansion_block_stone_6s_v007: {family: 'mansion', name: 'Mansion block, stone 6 storeys', w: BAY * 7, depth: 12.0, H: 20.12},
  city_office_stone_6s_v007: {family: 'office', name: 'City office, stone grid', w: BAY * 5, depth: 12.0, H: 23.0},
  city_office_glass_8s_v007: {family: 'office', name: 'City office, dark glass', w: BAY * 6, depth: 14.0, H: 29.4},
  canary_wharf_base_glass_v007: {family: 'canary', name: 'Canary Wharf base, glass', w: BAY * 6, depth: 14.0, H: 13.8},
  canary_wharf_base_lobby_v007: {family: 'canary', name: 'Canary Wharf base, stone lobby', w: BAY * 6, depth: 14.0, H: 13.8},
  docklands_warehouse_brick_v007: {family: 'docklands', name: 'Docklands brick warehouse', w: BAY * 7, depth: 10.0, H: 12.1},
  docklands_rail_shed_v007: {family: 'docklands', name: 'Docklands rail shed', w: BAY * 7, depth: 8.0, H: 8.35},
  docklands_yard_shed_v007: {family: 'docklands', name: 'Docklands yard shed', w: BAY * 4, depth: 7.0, H: 6.8},
}
// Hard-shader gloss weight per material (same values as import-london-kit.mjs).
const SPEC = {
  M_Tone_DarkBrick: 0.07, M_Tone_StockBrick: 0.07, M_Tone_Render: 0.07, M_Tone_Stone: 0.07, M_Tone_Portland: 0.07, M_Tone_Concrete: 0.07, M_Tone_Slate: 0.07,
  M_TrimPortland: 0.09, M_TrimCream: 0.09, M_WoodCharcoal: 0.07, M_RoofSlate: 0.09, M_DoorOxblood: 0.16, M_Terracotta: 0.07, M_Iron: 0.35,
  M_Kit_Iron: 0.35, M_Kit_Ironblk: 0.3, M_Kit_Steel: 0.5, M_Kit_Cream: 0.12, M_Kit_Dark: 0.1, M_Kit_WhiteBoard: 0.2,
  M_GlassUnlit: 0.9, M_V3_Glass: 0.9, M_Kit_Glass: 0.9, M_GlassLit: 0.0,
  M_V008_Tone_BrickDark: 0.07, M_V008_Tone_BrickStock: 0.07, M_V008_Tone_Portland: 0.07, M_V008_Tone_Stucco: 0.07,
  M_V008_Tone_WarehousePainted: 0.07, M_V008_Tone_GlassGrid: 0.9,
}
// The v001 manifest material table is the atlas cell authority (trimCell for
// trim / glass / glow, cell for masonry) exactly as city.js atlasCell(). The
// v008 facade material table is layered on top for the textured v007 faces;
// its cells alias the existing families until the pages are packed.
const packMats = {...JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).materials, ...FACADE.materials}
function atlasCell(r, g, b, family) {
  const mats = Object.values(packMats).filter(m => m.family === family && m.colour &&
    (family === 'masonry' ? Number.isFinite(m.cell) : Number.isFinite(m.trimCell)))
  let best = family === 'masonry' ? 0 : family === 'trim' ? 3 : family === 'glass' ? 7 : 8, score = Infinity
  for (const m of mats) {
    const c = m.colour, d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2
    if (d < score) { score = d; best = family === 'masonry' ? m.cell : m.trimCell }
  }
  return best
}

fs.mkdirSync(path.join(OUT, 'exports'), {recursive: true})
const kit = {version: 1, source: 'assets/london/v007/exports', licence: 'Original PROJECT OVERDRIVE work', bay: BAY, units: 'metres, glTF +Y up, front wall local z=0, ornament +Z, body -Z',
  facadeSet: {set: 'v008', pack: FACADE.pack, manifest: 'assets/london/v008/manifest.json',
    tiles: FACADE.tiles.map(t => ({tile: t.tile, material: t.material, family: t.family, cell: t.cell, tileMetres: t.tileMetres, bytes: t.totalBytes}))},
  materials: {}, assets: {}}
const files = fs.readdirSync(path.join(SRC, 'exports')).filter(f => f.endsWith('.glb')).sort()
const stems = [...new Set(files.map(f => f.replace(/_lod\d+\.glb$/, '.glb').replace(/\.glb$/, '')))]
if (stems.length !== 11) throw new Error('expected 11 v007 stems, got ' + stems.length)
let total0 = 0, total1 = 0, bytes = 0

for (const stem of stems) {
  if (!KIT[stem]) throw new Error('unknown v007 stem: ' + stem)
  const meta = KIT[stem]
  const piece = {family: meta.family, name: meta.name, w: meta.w, depth: meta.depth, H: meta.H, lods: {}}
  for (const [lod, suffix] of [[0, ''], [1, '_lod1']]) {
    const file = stem + suffix + '.glb'
    if (!files.includes(file)) throw new Error('missing GLB: ' + file)
    const glb = readGLB(path.join(SRC, 'exports', file))
    const fams = {}
    let tris = 0
    const walk = (ni, parent) => {
      const n = glb.nodes[ni], m = mul(parent, nodeMatrix(n))
      if (n.mesh !== undefined) {
        for (const prim of glb.meshes[n.mesh].primitives) {
          const mat = glb.materials[prim.material ?? 0]
          const row = packMats[mat.name]
          if (!row) throw new Error(file + ': material not in pack table: ' + mat.name)
          const fam = row.family
          const col255 = row.colour || mat.base.map(v => Math.round(v * 255))
          const cell = row.cell !== undefined && row.cell !== null && fam === 'masonry' ? row.cell : row.trimCell !== undefined && row.trimCell !== null ? row.trimCell : atlasCell(col255[0], col255[1], col255[2], fam)
          const col = col255.map(v => round(v / 255, 4))
          kit.materials[mat.name] = {family: fam, cell, spec: SPEC[mat.name] ?? row.spec ?? 0.09, col, col255}
          const fm = FACADE.materials[mat.name]
          if (fm) kit.materials[mat.name].page = {set: 'v008', tile: fm.tile, tileMetres: fm.tileMetres, maps: fm.pages}
          const pos = glb.accessor(prim.attributes.POSITION)
          const nor = prim.attributes.NORMAL !== undefined ? glb.accessor(prim.attributes.NORMAL) : null
          const idx = prim.indices !== undefined ? glb.accessor(prim.indices) : null
          const f = fams[fam] ??= {family: fam, tris: 0, meshes: []}
          const outPos = [], outNor = [], outIdx = []
          for (let k = 0; k < pos.count; k++) {
            const x = pos.data[k * 3], y = pos.data[k * 3 + 1], z = pos.data[k * 3 + 2]
            outPos.push(round(m[0] * x + m[4] * y + m[8] * z + m[12], 3), round(m[1] * x + m[5] * y + m[9] * z + m[13], 3), round(m[2] * x + m[6] * y + m[10] * z + m[14], 3))
            if (nor) {
              const nx = nor.data[k * 3], ny = nor.data[k * 3 + 1], nz = nor.data[k * 3 + 2]
              let ax = m[0] * nx + m[4] * ny + m[8] * nz, ay = m[1] * nx + m[5] * ny + m[9] * nz, az = m[2] * nx + m[6] * ny + m[10] * nz
              const l = Math.hypot(ax, ay, az) || 1
              outNor.push(round(ax / l, 3), round(ay / l, 3), round(az / l, 3))
            } else outNor.push(0, 1, 0)
          }
          const count = idx ? idx.count : pos.count
          for (let k = 0; k < count; k++) outIdx.push(idx ? idx.data[k] : k)
          f.meshes.push({mat: mat.name, cell, spec: SPEC[mat.name] ?? row.spec ?? 0.09, col, tris: outIdx.length / 3, pos: outPos, nrm: outNor, idx: outIdx})
          f.tris += outIdx.length / 3
          tris += outIdx.length / 3
        }
      }
      for (const c of n.children || []) walk(c, m)
    }
    for (const ni of glb.json.scenes?.[glb.json.scene ?? 0]?.nodes ?? glb.nodes.map((_, i) => i)) walk(ni, IDENT)
    piece.lods[lod] = {triangles: tris, families: fams}
    if (lod === 0) total0 += tris; else total1 += tris
    // GLB runtime copy (same bytes as the verified export).
    fs.copyFileSync(path.join(SRC, 'exports', file), path.join(OUT, 'exports', file))
    bytes += fs.statSync(path.join(SRC, 'exports', file)).size
  }
  kit.assets[stem] = piece
}
kit.totals = {lod0: total0, lod1: total1, pieces: stems.length, glbBytes: bytes, facadeTiles: FACADE.tiles.length, facadeTextureBytes: FACADE.totals.bytes}
fs.writeFileSync(path.join(OUT, 'building-kit.json'), JSON.stringify(kit))
fs.copyFileSync(path.join(SRC, 'README.md'), path.join(OUT, 'README.md'))
const size = fs.statSync(path.join(OUT, 'building-kit.json')).size
console.log('V007_RUNTIME', JSON.stringify({pieces: stems.length, glbs: files.length, lod0: total0, lod1: total1, jsonBytes: size, glbBytes: bytes, materials: Object.keys(kit.materials).length, facadeTiles: FACADE.tiles.length, facadeTextureBytes: FACADE.totals.bytes}))
