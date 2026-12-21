// London real-asset pack (LDN1): decoder, manifest asserts and the city.js
// swap point. Reads the published pack in public/london/v001 (built by
// tools/strada/import-london-kit.mjs). Falls back to the grey-box when no
// pack is active.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'

const HERE=path.dirname(fileURLToPath(import.meta.url))
const PACK=path.resolve(HERE,'../public/london/v001')
const hasPack=fs.existsSync(path.join(PACK,'manifest.json'))

globalThis.__stradaMap='london'
const L=await import('../src/maps/london.js')
const pack=await import('../src/london-pack.js')
const city=await import('../src/city.js')

const read=(f)=>fs.readFileSync(path.join(PACK,f))
const loadPack=()=>{
  const manifest=JSON.parse(read('manifest.json').toString('utf8'))
  const kit=pack.decodeLDN1(new Uint8Array(read('london-kit.bin')))
  const chunks=pack.decodeLDN1(new Uint8Array(read('london-chunks.bin')))
  const skyline=pack.decodeLDN1(new Uint8Array(read('london-skyline.bin')))
  return {manifest,built:pack.buildPack(manifest,{kit,chunks,skyline})}
}

test('LDN1 packet decodes and matches the manifest asserts',{skip:!hasPack},()=>{
  const {manifest,built}=loadPack()
  assert.equal(manifest.pack,'london-slice-v001')
  assert.equal(manifest.files.chunks,'london-chunks.bin')
  // every build assert passed at import time
  assert.ok(Array.isArray(manifest.asserts)&&manifest.asserts.length>=10)
  for(const a of manifest.asserts)assert.equal(a.ok,true,'assert '+a.name)
  // families, atlas rule and emissive table
  assert.deepEqual(pack.LDN_FAMILIES,['masonry','trim','glass','glow'])
  assert.equal(manifest.atlases.maxRule,2048)
  for(const t of Object.values(manifest.textures))assert.ok(t.width<=2048&&t.height<=2048,t.file)
  assert.ok(manifest.emissive.windowWarm,'window warm emit')
  assert.equal(manifest.emissive.windowWarm.strength,2.2)
  assert.equal(manifest.emissive.windowWarm.noShadow,true)
  // kit packet: 16 assets + bay, all under the group cap
  assert.equal(built.kit.meshes.length>0,true)
  assert.equal(built.kit.chunkCount,0)
  // chunks: 15 real chunks (0-14), LOD0/LOD1/LOD2 present
  assert.equal(built.chunks.length,15)
  for(let i=0;i<15;i++)assert.ok(built.chunks[i],'chunk '+i)
  const tri=i=>{
    let t=[0,0,0]
    for(const lod of built.chunks[i])for(const fam of lod)for(const m of fam.meshes)t[m.lod]+=m.tris
    return t
  }
  const c0=tri(0),c14=tri(14)
  assert.ok(c0[0]>20000&&c0[0]<=80000,'chunk 0 LOD0 tris '+c0[0])
  assert.equal(c14[0],770,'tower LOD0 in chunk 14')
  assert.equal(c14[1],158,'tower LOD1')
  assert.equal(c14[2],84,'tower LOD2')
  // families per chunk: LOD0 max 4, LOD2 one masonry family
  for(let i=0;i<15;i++){
    assert.ok(built.chunks[i][0].length<=4,'chunk '+i+' LOD0 families')
    assert.equal(built.chunks[i][2].length,1)
    assert.equal(built.chunks[i][2][0].family,'masonry')
  }
  // positions decoded (quantised int16) sit inside the stored bounds
  for(const m of built.chunks[0][0][0].meshes.slice(0,2)){
    const eps=m.posScale*2+1e-4 // int16 quantisation step
    for(let k=0;k<m.vertexCount;k++)for(let c=0;c<3;c++){
      const v=m.positions[k*3+c]
      assert.ok(v>=m.min[c]-eps&&v<=m.max[c]+eps,'inside bounds')
    }
  }
  // manifest chunk table: 42 chunks, records under the cap, lamp pools carry LampPoint
  assert.equal(manifest.chunkTable.length,L.chunks)
  for(const c of manifest.chunkTable)assert.ok(c.records<=5000,'chunk '+c.i+' records')
  assert.ok(manifest.lampPools.lamps.length>=40)
  for(const l of manifest.lampPools.lamps)assert.deepEqual(l.lampPoint,[0,4.78,0])
  assert.ok(manifest.fixtures.length>=3,'Half Light fixtures')
  // placement: tower at d 1140 on the right, Half Light at d 0 on the left
  const tower=manifest.placements.find(p=>p.kind==='tower')
  assert.ok(tower&&tower.chunk===14&&tower.side===1&&Math.abs(tower.d0-1132.45)<0.01)
  const bar=manifest.placements.find(p=>p.kind==='half_light')
  assert.ok(bar&&bar.chunk===0&&bar.side===-1&&bar.d0===0)
  // skyline: one merged mesh, 436 tris
  assert.equal(built.skyline.length,1)
  assert.equal(built.skyline[0].tris,436)
  assert.equal(built.skyline[0].family,'masonry')
})

function makeWorld(){
  const uniforms={time:{value:0}}
  const base=new T.ShaderMaterial({uniforms,defines:{RAIL:1},vertexShader:'void main(){}',fragmentShader:'void main(){}'})
  const scene=new T.Scene()
  return new city.CityWorld(uniforms,{hard:base},scene)
}

test('city.js swaps placeholder chunks and skyline for the real pack',{skip:!hasPack},()=>{
  try{
    // without the pack: grey-box generator
    pack.setActivePack(null)
    const placeholder=city.chunkBlocks(0)
    assert.ok(placeholder.length>0&&placeholder[0].seed!==undefined,'placeholder blocks')
    const grey=makeWorld()
    assert.equal(grey.sky.name,'City skyline')
    assert.ok(grey.skylineTriangles>100&&grey.skylineTriangles<5000)
    // with the pack: real block records and real chunk meshes
    const {built}=loadPack()
    pack.setActivePack(built)
    const real=city.chunkBlocks(0)
    assert.equal(real[0].kind,'half_light')
    assert.equal(real[0].asset,'half_light_front')
    const world=makeWorld()
    assert.equal(world.sky.name,'London real skyline')
    assert.equal(world.skylineTriangles,436)
    const rec=world.chunks[0]
    assert.deepEqual(rec.groups[0].map(m=>m.userData.family).sort(),['glass','glow','masonry','trim'])
    assert.equal(rec.groups[0].length,4,'LOD0 four families')
    for(const m of rec.groups[0]){
      assert.equal(m.material.uniforms.time,world.sky.material.uniforms.time)
      const g=m.geometry
      assert.ok(g.index.count>0)
      assert.equal(g.getAttribute('position').array instanceof Float32Array,true)
      assert.equal(g.getAttribute('normal').array instanceof Int8Array,true)
      assert.equal(g.getAttribute('tone').array instanceof Uint8Array,true)
      assert.equal(g.getAttribute('uv').itemSize,2)
    }
    // London gets its own atlas shader while the original hard shader stays intact.
    assert.match(world.mats.masonry.fragmentShader,/londonMasonry/)
    assert.notEqual(world.mats.masonry.fragmentShader,'void main(){}')
    // tower chunk 14: real tower height above 90 m
    const t14=world.chunks[14]
    assert.ok(t14.box.max.y-t14.box.min.y>90,'tower bounds '+t14.box.max.y)
    assert.ok(t14.groups[2].length===1&&t14.groups[2][0].userData.family==='masonry')
    // chunk 20 is outside the slice: still grey-box
    const c20=city.chunkBlocks(20)
    assert.ok(c20.length>0&&c20[0].seed!==undefined)
    // pass rules still hold on the real world
    const cam={position:T.roadPoint?new T.Vector3():new T.Vector3()}
    const d=100
    cam.position.copy(L.roadPoint(d,0,2))
    world.visible(0,cam,d,74,1088)
    assert.equal(world.sky.visible,true)
    const near=world.chunks.find(r=>r.i===1) // 80-160 m: 0-60 m ahead -> LOD0
    assert.equal(near.groups[0].length,4)
    world.visible(2,cam,d,106,144)
    assert.equal(near.groups[2].length,1)
    world.visible(3,cam,d,77,162)
    assert.deepEqual(near.groups[0].filter(m=>m.visible).map(m=>m.userData.family).sort(),['masonry','trim'])
  }finally{
    pack.setActivePack(null)
  }
})
