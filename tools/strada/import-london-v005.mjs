// Import the existing London shop glow kit v005 (original project work) into
// the web game runtime. Reads the v005 GLBs and atlas PNGs, writes one compact
// shop-kit.json under public/london/v005 and copies the three atlas pages.
// No new art is made here. Usage:
//   node tools/strada/import-london-v005.mjs
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const GAME = path.resolve(HERE, '../..')
const WEB = path.resolve(GAME, '..')
const SRC = path.join(WEB, 'assets/london/v005')
const OUT = path.join(GAME, 'public/london/v005')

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
    return {
      name: m.name,
      base: (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 3).map(v => round(lin2srgb(v), 4)),
      emit: (m.emissiveFactor || [0, 0, 0]).map(v => round(lin2srgb(v), 4)),
      strength: m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
      emissive: !!m.emissiveFactor && m.emissiveFactor.some(v => v > 0),
    }
  })
  return {json: j, accessor, materials, nodes: j.nodes || [], meshes: j.meshes || []}
}

// Node TRS -> 4x4 (column-major) matrix helpers (only translation/rotation/scale used).
function nodeMatrix(n) {
  const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1]
  const [x, y, z, w] = q
  const x2 = x + x, y2 = y + y, z2 = z + z
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2
  const wx = w * x2, wy = w * y2, wz = w * z2
  return [
    (1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1,
  ]
}
const mul = (a, b) => {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

const files = fs.readdirSync(path.join(SRC, 'exports')).filter(f => f.endsWith('.glb'))
const kit = {version: 1, source: 'assets/london/v005/exports', licence: 'Original PROJECT OVERDRIVE work', materials: {}, pieces: {}}
const matByChannel = {}

for (const file of files) {
  const lodMatch = file.match(/_lod(\d+)\.glb$/)
  const lod = lodMatch ? Number(lodMatch[1]) : 0
  const stem = file.replace(/_lod\d+\.glb$/, '').replace(/_v005(\.glb)?$/, '').replace(/^shop_/, '')
  const key = stem === 'lit_shop_interior_bar' ? 'interior_bar' : stem.startsWith('lit_shop_interior_') ? 'interior_' + stem.slice('lit_shop_interior_'.length) :
    stem === 'sign_the_copper_mug' ? 'sign_copper' : stem === 'sign_red_kite_cafe' ? 'sign_red' : stem === 'sign_north_star_news' ? 'sign_cyan' :
    stem === 'awning_oxblood_cream' ? 'awning_oxblood' : stem === 'awning_green_cream' ? 'awning_green' : stem === 'awning_slate_cyan' ? 'awning_slate' :
    stem === 'door_single_lantern' ? 'door_single' : stem === 'door_double_glazed' ? 'door_double' :
    stem === 'warm_shop_pavement_spill' ? 'spill' : stem
  const glb = readGLB(path.join(SRC, 'exports', file))
  const j = glb.json
  const piece = kit.pieces[key] ??= {kind: key.split('_')[0], lods: {}}
  const meshes = []
  const walk = (ni, parent) => {
    const n = glb.nodes[ni]
    const m = mul(parent, nodeMatrix(n))
    if (n.mesh !== undefined) {
      for (const prim of glb.meshes[n.mesh].primitives) {
        const mat = glb.materials[prim.material ?? 0]
        const pos = glb.accessor(prim.attributes.POSITION), nor = prim.attributes.NORMAL !== undefined ? glb.accessor(prim.attributes.NORMAL) : null
        const uv = prim.attributes.TEXCOORD_0 !== undefined ? glb.accessor(prim.attributes.TEXCOORD_0) : null
        const idx = prim.indices !== undefined ? glb.accessor(prim.indices) : null
        const outPos = [], outNor = [], outUv = [], outIdx = []
        for (let k = 0; k < pos.count; k++) {
          const x = pos.data[k * 3], y = pos.data[k * 3 + 1], z = pos.data[k * 3 + 2]
          outPos.push(round(m[0] * x + m[4] * y + m[8] * z + m[12], 4), round(m[1] * x + m[5] * y + m[9] * z + m[13], 4), round(m[2] * x + m[6] * y + m[10] * z + m[14], 4))
          if (nor) {
            const nx = nor.data[k * 3], ny = nor.data[k * 3 + 1], nz = nor.data[k * 3 + 2]
            let ax = m[0] * nx + m[4] * ny + m[8] * nz, ay = m[1] * nx + m[5] * ny + m[9] * nz, az = m[2] * nx + m[6] * ny + m[10] * nz
            const l = Math.hypot(ax, ay, az) || 1
            outNor.push(round(ax / l, 4), round(ay / l, 4), round(az / l, 4))
          } else outNor.push(0, 1, 0)
          if (uv) outUv.push(round(uv.data[k * 2], 5), round(uv.data[k * 2 + 1], 5))
          else outUv.push(0, 0)
        }
        const count = idx ? idx.count : pos.count
        for (let k = 0; k < count; k++) outIdx.push(idx ? idx.data[k] : k)
        const page = /InteriorAtlas/.test(mat.name) ? 'interiors' : /^M_V005_Sign/.test(mat.name) ? 'signs' : /PavementSpill/.test(mat.name) ? 'spill' : null
        const name = mat.name.replace(/^M_V005_/, '')
        matByChannel[name] = {page, base: mat.base, emit: mat.emit, strength: round(mat.strength, 3), emissive: mat.emissive}
        meshes.push({mat: name, tris: outIdx.length / 3, pos: outPos, nrm: outNor, uv: outUv, idx: outIdx})
      }
    }
    for (const c of n.children || []) walk(c, m)
  }
  for (const root of j.scenes?.[j.scene ?? 0]?.nodes || []) walk(root, IDENT)
  piece.lods[lod] = {meshes}
}

kit.materials = matByChannel
kit.textures = {
  interiors: 'textures/shop_interiors_atlas_1024.png',
  signs: 'textures/shop_signs_atlas_2048x256.png',
  spill: 'textures/shop_pavement_spill_512x256.png',
}
fs.mkdirSync(path.join(OUT, 'textures'), {recursive: true})
for (const f of ['shop_interiors_atlas_1024.png', 'shop_signs_atlas_2048x256.png', 'shop_pavement_spill_512x256.png']) {
  fs.copyFileSync(path.join(SRC, 'textures', f), path.join(OUT, 'textures', f))
}
fs.writeFileSync(path.join(OUT, 'shop-kit.json'), JSON.stringify(kit))
let tris = 0
for (const p of Object.values(kit.pieces)) for (const lod of Object.values(p.lods)) for (const m of lod.meshes) tris += m.tris
console.log('pieces', Object.keys(kit.pieces).length, 'materials', Object.keys(kit.materials).length, 'tris', tris)
console.log('wrote', path.join(OUT, 'shop-kit.json'), fs.statSync(path.join(OUT, 'shop-kit.json')).size, 'bytes')
