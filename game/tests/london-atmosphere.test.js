// London atmosphere kit v012: sky atlas, facade pages, loaders, light modes,
// wet-road rings and road spray. Data, shader source and runtime state; no
// browser and no WebGL context.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import crypto from 'node:crypto'
import * as T from 'three'
import {LightRig, skyFunctions, makeSky} from '../src/light.js'
import {surfaceMaterials} from '../src/surface.js'
import {londonMaterial, setLondonV008} from '../src/london-surface.js'
import {LondonSpray} from '../src/london-spray.js'

const readJson = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'))
const fileUrl = p => new URL(p, import.meta.url)
const sha256 = p => crypto.createHash('sha256').update(fs.readFileSync(fileUrl(p))).digest('hex')
const near = (x, y, tol = 1e-6) => assert.ok(Math.abs(x - y) < tol, `Expected ${y}, got ${x}`)

const sky = readJson('../public/london/v012_sky/manifest.json')
const fac = readJson('../public/london/v012_facades/manifest.json')
const v8 = readJson('../public/london/v008/manifest.json')

const pngSize = p => {
  const b = fs.readFileSync(fileUrl(p))
  assert.equal(b.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', p + ' is a PNG')
  return [b.readUInt32BE(16), b.readUInt32BE(20)]
}

test('v012 sky atlas: 2048x1024 PNG, hash and byte size match the manifest, 3 CC0 cells', () => {
  assert.equal(sky.schema, 'overdrive.london.sky_manifest.v1')
  assert.equal(sky.version, 'v012')
  assert.equal(sky.licence.id, 'CC0-1.0')
  assert.equal(sky.licence.commercialUse, true)
  const p = '../public/london/v012_sky/' + sky.image.file
  assert.deepEqual(pngSize(p), sky.image.px)
  assert.deepEqual(sky.image.px, [2048, 1024])
  assert.equal(fs.statSync(fileUrl(p)).size, sky.image.bytes)
  assert.equal(sha256(p), sky.image.sha256)
  assert.equal(sky.image.flipY, true)
  assert.equal(sky.image.wrapT, 'ClampToEdgeWrapping')
  assert.deepEqual(sky.layout.grid, [2, 2])
  assert.deepEqual(sky.layout.cellPx, [1024, 512])
  assert.equal(sky.layout.rowOrigin, 'top')
  assert.equal(sky.layout.uvOrigin, 'bottom-left')
  const modes = Object.keys(sky.cells).sort()
  assert.deepEqual(modes, ['day', 'dusk', 'night'])
  const seen = new Set()
  for (const mode of modes) {
    const c = sky.cells[mode]
    assert.equal(c.rectUV.length, 4)
    assert.ok(c.rectUV[0] >= 0 && c.rectUV[2] <= 1 && c.rectUV[1] >= 0 && c.rectUV[3] <= 1)
    assert.ok(c.rectUV[2] > c.rectUV[0] && c.rectUV[3] > c.rectUV[1])
    const key = c.rectUV.join(',')
    assert.ok(!seen.has(key), 'distinct cell ' + mode)
    seen.add(key)
    assert.ok(c.meanSRGB.every(v => v > 40 && v < 220), mode + ' mean stays in display range')
  }
  // Shader cell lookup: night top-left, dusk top-right, overcast day bottom-left.
  assert.deepEqual(sky.cells.night.rectUV, [0, 0.5, 0.5, 1])
  assert.deepEqual(sky.cells.dusk.rectUV, [0.5, 0.5, 1, 1])
  assert.deepEqual(sky.cells.day.rectUV, [0, 0, 0.5, 0.5])
  assert.equal(sky.cells.night.source, 'kloppenheim_07_puresky')
  assert.equal(sky.cells.dusk.source, 'kloppenheim_01_puresky')
  assert.equal(sky.cells.day.source, 'kloofendal_overcast_puresky')
  assert.equal(sky.sources.length, 3)
  for (const s of sky.sources) {
    assert.equal(s.licence, 'CC0 1.0')
    assert.match(s.url, /^https:\/\/dl\.polyhaven\.org\//)
    assert.match(s.page, /^https:\/\/polyhaven\.com\/a\//)
    assert.equal(s.sha256.length, 64)
  }
})

test('v012 facade kit: 3 pages match manifest, 6 tiles keep v008 cell ids, names and tile sizes', () => {
  assert.equal(fac.version, 'v012')
  assert.equal(fac.hasAO, true)
  assert.match(fac.channels.roughness, /R roughness, G AO/)
  assert.equal(fac.licence.commercialUse, true)
  assert.deepEqual(fac.layout.grid, [4, 2])
  assert.equal(fac.layout.contentPx, 496)
  assert.equal(fac.layout.gutterPx, 8)
  const mapTypes = fac.pages.map(p => p.mapType).sort()
  assert.deepEqual(mapTypes, ['albedo', 'normal', 'roughness'])
  let bytes = 0
  for (const page of fac.pages) {
    const p = '../public/london/v012_facades/' + page.file
    assert.deepEqual(pngSize(p), [2048, 1024], page.mapType + ' 2048x1024')
    assert.equal(fs.statSync(fileUrl(p)).size, page.bytes)
    assert.equal(sha256(p), page.sha256)
    bytes += page.bytes
  }
  assert.ok(bytes < 8 * 1024 * 1024, 'pages stay under 8 MB on disk: ' + bytes)
  const tiles = fac.tiles.slice().sort((a, b) => a.cell - b.cell)
  assert.equal(tiles.length, 6)
  const v8ByMat = Object.fromEntries(v8.tiles.map(t => [t.material, t]))
  for (let cell = 0; cell < 6; cell++) {
    const t = tiles[cell]
    const old = v8ByMat[t.material]
    assert.equal(t.cell, cell)
    assert.equal(t.index, cell)
    assert.ok(old, 'same material name as v008: ' + t.material)
    assert.equal(old.cell, cell)
    assert.equal(old.tile, t.tile)
    assert.equal(old.tileMetres, t.tileMetres)
    assert.deepEqual(old.contentRectUV, t.contentRectUV, t.tile + ' content rect')
    assert.equal(fac.materials[t.material].cell, cell)
    assert.ok(t.roughnessMean > 0 && t.roughnessMean <= 1)
    assert.ok(t.aoMean > 0 && t.aoMean <= 1)
    assert.ok(t.meanColour.every(v => v >= 0 && v <= 255))
  }
  const glass = tiles.find(t => t.tile === 'glass_grid')
  assert.equal(glass.family, 'glass')
  assert.equal(glass.sourceKind, 'v008')
  assert.equal(glass.tileMetres, 2.9)
  const cc0 = tiles.filter(t => t.sourceKind === 'cc0')
  assert.equal(cc0.length, 5)
  assert.deepEqual(cc0.map(t => t.source).sort(), ['brick_wall_10', 'painted_plaster_wall', 'painted_worn_brick', 'seaworn_sandstone_brick', 'yellow_bricks'])
  for (const t of cc0) {
    for (const map of ['Diffuse', 'nor_gl', 'Rough', 'AO']) {
      const rec = fac.sources.find(s => s.tile === t.tile && s.map === map)
      assert.ok(rec, `${t.tile} source ${map}`)
      assert.equal(rec.licence, 'CC0 1.0')
      assert.match(rec.url, /^https:\/\/dl\.polyhaven\.org\//)
      assert.match(rec.page, /^https:\/\/polyhaven\.com\/a\//)
    }
  }
})

test('London light styles keep the day/dusk/night selector values; night is light rain with haze', () => {
  const rig = new LightRig({})
  const check = (style, weather, expected) => {
    rig.style = style
    rig.weather = weather
    rig.update(40, 0)
    const u = rig.u
    assert.equal(u.londonMode.value, expected.mode)
    near(u.dusk.value, expected.dusk, 1e-6)
    near(u.damp.value, expected.damp, 1e-6)
    near(u.rain.value, expected.rain, 1e-6)
    near(u.londonHaze.value, expected.haze, 1e-6)
    near(u.rainCloud.value, expected.cover, 1e-6)
    const vec = (v, want) => v.toArray().forEach((x, i) => near(x, want[i], 1e-5))
    vec(u.keyLight.value, expected.key)
    vec(u.bounce.value, expected.bounce)
    vec(u.mist.value, expected.mist)
  }
  check('londonDay', 1, {
    mode: 2, dusk: 0.04, damp: 1, rain: 0, haze: 0.8, cover: 0.06,
    key: [0.52, 0.55, 0.60], bounce: [1.00, 1.05, 1.13], mist: [0.58, 0.61, 0.66],
  })
  check('londonDusk', 1, {
    mode: 1, dusk: 0.58, damp: 1, rain: 0, haze: 1.25, cover: 0.28,
    key: [0.58, 0.57, 0.62], bounce: [0.42, 0.45, 0.54], mist: [0.17, 0.18, 0.22],
  })
  check('london', 2, {
    mode: 0, dusk: 0.96, damp: 1, rain: 0.36, haze: 1.0, cover: 0.42,
    key: [0.26, 0.30, 0.40], bounce: [0.31, 0.35, 0.46], mist: [0.062, 0.078, 0.115],
  })
  // STRADA valley styles are untouched: afternoon, dry weather, no London haze.
  rig.style = 'afternoon'
  rig.weather = 3
  rig.update(100, 0)
  const u = rig.u
  assert.equal(u.londonMode.value, 0)
  assert.equal(u.londonHaze.value, 0)
  near(u.damp.value, 0)
  near(u.rain.value, 0)
  near(u.rainCloud.value, 0)
  u.keyLight.value.toArray().forEach((x, i) => near(x, [1.09, 0.94, 0.71][i], 1e-5))
  u.bounce.value.toArray().forEach((x, i) => near(x, [0.465, 0.495, 0.547][i], 1e-5))
  u.mist.value.toArray().forEach((x, i) => near(x, [0.728, 0.805, 0.871][i], 1e-5))
  assert.equal(makeSky(rig.u, true).material.defines.LONDON_NIGHT, 1)
  assert.equal(makeSky(rig.u, false).material.defines.LONDON_NIGHT, undefined)
})

test('London sky shader uses the atlas for all three times and drops the alpine ridge; valley path intact', () => {
  assert.match(skyFunctions, /#ifdef LONDON_NIGHT\s+return londonSky\(d,u\);\s+#else\s+return valleyAir\(d,u\);/)
  assert.match(skyFunctions, /if\(angle<\.423\)c=mountain\(d,u,angle\+eyePos\.y\*\.000065,c\);\s+return c;\s+#endif\s+}/)
  assert.doesNotMatch(skyFunctions, /londonMode<=\.5&&angle<\.423/)
  assert.match(skyFunctions, /base=londonMode<\.5\?vec2\(0\.,\.5\):londonMode<1\.5\?vec2\(\.5,\.5\):vec2\(0\.,0\.\)/)
  assert.match(skyFunctions, /sky=texture2D\(londonSkyMap,uv\)\.rgb/)
  // The old night-only valley override is gone, so valleyAir differs only by fog.
  assert.doesNotMatch(skyFunctions, /color=mix\(vec3\(\.006,\.011,\.027\)/)
  // Valley sky still calls mountain and lake.
  assert.match(skyFunctions, /vec3 lake\(vec3 d,vec3 camera\)/)
})

test('London road rings replace the popping ring cell only under LONDON_ROAD', () => {
  const rig = new LightRig({})
  const london = surfaceMaterials(rig.u, true)
  const valley = surfaceMaterials(rig.u, false)
  assert.equal(london.road.defines.LONDON_ROAD, 1)
  assert.equal(valley.road.defines.LONDON_ROAD, undefined)
  assert.match(london.road.fragmentShader, /vec2 londonRings\(vec2 p,float t\)/)
  assert.match(london.road.fragmentShader, /vec2 pulses=londonRings\(uv\*1\.911,clock\*2\.37\)\+londonRings\(uv\*2\.746-\.318,clock\*3\.13\)\*\.6;/)
  assert.match(london.road.fragmentShader, /float fade=\(1\.-smoothstep\(\.45,\.98,life\)\)\*smoothstep\(\.0,\.085,life\)/)
  assert.match(valley.road.fragmentShader, /vec2 pulses=rings\(uv\*1\.911,clock\*2\.37\)\+rings\(uv\*2\.746-\.318,clock\*3\.13\)\*\.759;/)
})

test('London facade material samples the v012 roughness+AO page and keeps the v008 fallback', () => {
  const rig = new LightRig({})
  const m = londonMaterial(rig.u, 0, {masonry: null, data: null, trim: null})
  const frag = m.fragmentShader
  assert.match(frag, /uniform float londonV008HasAO;/)
  assert.match(frag, /if\(londonV008HasAO>\.5\)\{/)
  assert.match(frag, /vec3 rho=textureGrad\(londonV008Rough,auv,gx\*suv,gy\*suv\)\.rgb;/)
  assert.match(frag, /rough=clamp\(rho\.r,\.04,1\.\);/)
  assert.match(frag, /ao=clamp\(rho\.g,0\.,1\.\);/)
  assert.match(frag, /float luma=dot\(albedo,vec3\(\.299,\.587,\.114\)\);\s+rough=clamp\(\.80-\.34\*luma\+\.10\*nTS\.z,\.32,1\.\);/)
  assert.match(frag, /uniform float londonMode,londonHaze;/)
  assert.equal(m.uniforms.londonMode.value, 0)
})

test('London road spray scales with speed and wetness, light in day after rain, hidden when parked', () => {
  const u = {
    damp: {value: 1}, rain: {value: 0.36}, londonMode: {value: 0}, lampsOn: {value: 0.6}, dusk: {value: 0.96},
    mist: {value: new T.Vector3(0.06, 0.08, 0.11)}, bounce: {value: new T.Vector3(0.31, 0.35, 0.46)},
    clock: {value: 12}, playerPos: {value: new T.Vector3()}, playerDir: {value: new T.Vector3(0, 0, -1)},
  }
  const added = []
  const spray = new LondonSpray({add(o) { added.push(o) }}, u)
  assert.equal(added.length, 1)
  assert.equal(spray.mesh.name, 'London road spray')
  assert.equal(spray.mesh.layers.mask, 1 << 2)
  assert.equal(spray.mesh.renderOrder, 150)
  assert.equal(spray.mesh.visible, false)
  assert.equal(spray.mesh.material.transparent, true)
  assert.equal(spray.mesh.material.depthWrite, false)
  assert.equal(spray.uniforms.damp, u.damp)
  spray.update({vel: 0}, null, null, u)
  assert.equal(spray.mesh.visible, false)
  spray.update({vel: 20}, null, null, u)
  assert.equal(spray.mesh.visible, true)
  const night = spray.speed
  assert.ok(night > 0.5 && night <= 1)
  assert.ok(spray.mesh.geometry.instanceCount >= 8 && spray.mesh.geometry.instanceCount <= 96)
  u.londonMode.value = 2
  u.rain.value = 0
  spray.update({vel: 20}, null, null, u)
  assert.equal(spray.mesh.visible, true)
  assert.ok(spray.speed < night * 0.3, 'day after rain keeps a light mist only')
  spray.update({vel: 0}, null, null, u)
  assert.equal(spray.mesh.visible, false)
})

test('v012 loaders set the sky uniform and swap the facade pages with safe fallback state', async () => {
  const {loadLondonAtmosphere, activeAtmosphere} = await import('../src/london-atmosphere.js')
  const {loadLondonFacades, activeFacades} = await import('../src/london-facades.js')
  const realFetch = globalThis.fetch
  const realLoad = T.TextureLoader.prototype.loadAsync
  const fakeTex = name => ({name, image: {width: 2048, height: 1024}, flipY: true, dispose() {}})
  try {
    globalThis.fetch = async url => ({ok: true, json: async () => (String(url).endsWith('sky/manifest.json') ? sky : fac)})
    T.TextureLoader.prototype.loadAsync = async url => fakeTex(String(url))
    const rig = new LightRig({})
    const a = await loadLondonAtmosphere('http://test/london/v012_sky/', rig.u)
    assert.equal(rig.u.londonSkyOn.value, 1)
    assert.equal(rig.u.londonSkyMap.value, a.texture)
    assert.equal(rig.u.londonSkyMap.value.colorSpace, T.NoColorSpace)
    assert.deepEqual(Object.keys(activeAtmosphere().cells).sort(), ['day', 'dusk', 'night'])
    const f = await loadLondonFacades('http://test/london/v012_facades/')
    assert.equal(f.tileIndex.M_V008_Tone_Portland, 2)
    assert.equal(Object.keys(f.tileIndex).length, 6)
    assert.deepEqual(f.manifest.pages.map(p => p.mapType).sort(), ['albedo', 'normal', 'roughness'])
    assert.equal(activeFacades().tileIndex.M_V008_Tone_GlassGrid, 4)
  } finally {
    globalThis.fetch = realFetch
    T.TextureLoader.prototype.loadAsync = realLoad
    setLondonV008(null)
  }
})
