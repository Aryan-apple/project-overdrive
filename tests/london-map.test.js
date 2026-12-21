// London grey-box map pack, city profile, placeholder blocks and building
// draw path. Forces the London pack for this test process only; the Passo
// Sera default is covered by tests/london-default.test.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

globalThis.__stradaMap='london'
const L=await import('../src/maps/london.js')
const maps=await import('../src/maps/index.js')
const route=await import('../src/route.js')
const verge=await import('../src/verge-ground.js')
const {roadData}=await import('../src/road.js')
const city=await import('../src/city.js')

const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,`${a} vs ${b} (eps ${eps})`)

test('London pack is the active map and Passo Sera is not',()=>{
  assert.equal(maps.CITY,true)
  assert.equal(maps.MAP_ID,'london')
  assert.equal(L.city,true)
})

test('loop survey closes, wraps at 3,300 m and respects the design limits',()=>{
  assert.equal(L.LENGTH,3300)
  assert.equal(L.STAGE,550)
  assert.equal(L.sections.length,6)
  assert.equal(L.chunks,42)
  assert.equal(L.chunkLength(0),80)
  assert.equal(L.chunkLength(41),20)
  for(let i=0;i<6;i++){
    assert.equal(L.sections[i].start,i*550)
  }
  const s=L.survey()
  near(s.length,3300)
  assert.ok(s.closureMeters<1e-9,'closed loop position')
  assert.ok(s.closureHeading<1e-9,'closed loop heading')
  assert.ok(s.minRadius>=25,`minimum curve radius ${s.minRadius}`)
  assert.ok(s.maxGrade<=.03,`max grade ${s.maxGrade}`)
  // Wrap: exact same pose at 0 and 3,300, and one lap ahead.
  for(const d of [0,40,640,1100,1750,2400,3299]){
    const a=L.roadPoint(d),b=L.roadPoint(d+3300),c=L.roadPoint(d-3300)
    near(a.x,b.x,1e-9);near(a.z,b.z,1e-9);near(a.x,c.x,1e-9)
    near(L.heading(d+3300),L.heading(d),1e-9)
    near(L.altitude(d+3300),L.altitude(d),1e-9)
    near(L.bank(d+3300),L.bank(d),1e-9)
  }
  near(L.wrap(-10),3290);near(L.wrap(3310),10);near(L.wrap(3300),0)
  // Chunk signed distance wraps across the seam.
  near(L.chunkDelta(3290,0),10,1e-9)
  near(L.chunkDelta(10,3280),-30,1e-9)
})

test('city ground profile: camber, 0.2 m kerb, 4.2 m pavement, flat yard',()=>{
  const d=120
  assert.deepEqual(L.cuts,[4.585,4.605,4.785,6.0,7.5,9.0,12,20,40,60])
  const alt=L.altitude(d),bk=L.bank(d)
  // Road camber.
  near(L.terrainHeight(d,0),alt,1e-9)
  near(L.terrainHeight(d,2.36),alt+bk*2.36-.00117*2.36*2.36,1e-9)
  const edge=L.terrainHeight(d,4.585)
  assert.ok(edge<alt+4*bk)
  // Kerb face rises 0.12 m over the 0.2 m stone; top is flat to 4.785.
  const before=L.terrainHeight(d,4.585),after=L.terrainHeight(d,4.605)
  near(after-before,.12,1e-6)
  near(L.terrainHeight(d,4.785),after,1e-9)
  // Pavement (4.2 m) and yard are flat at the raised level on each side
  // (the raised level carries the road bank at the kerb line).
  for(const l of [6.0,7.5,9.0,12,20,40,60,120]){
    near(L.terrainHeight(d,l),after,1e-9)
    const left=L.terrainHeight(d,-4.585)+.12
    near(L.terrainHeight(d,-l),left,1e-9)
  }
  // Dropped kerbs: garage mews (left), side-street mouth and impound gate (right).
  near(L.terrainHeight(250,-4.785)-L.terrainHeight(250,-4.585),.12-L.KERB_DROP,1e-6)
  near(L.terrainHeight(410,4.785)-L.terrainHeight(410,4.585),.12-L.KERB_DROP,1e-6)
  near(L.terrainHeight(478,4.785)-L.terrainHeight(478,4.585),.12-L.KERB_DROP,1e-6)
  near(L.terrainHeight(478,-4.785)-L.terrainHeight(478,-4.585),.12,1e-6)
})

test('route and verge queries delegate to the London pack without changing the shader contract',()=>{
  assert.equal(route.LENGTH,3300)
  assert.equal(route.STAGE,550)
  assert.equal(route.finishName,'The Half Light')
  assert.equal(route.sections.length,6)
  for(const list of [route.tunnels,route.bridges,route.towns,route.creeks,route.forests]){
    assert.equal(list.length,0)
  }
  assert.equal(verge.cuts.length,10)
  assert.deepEqual(verge.cuts,L.cuts)
  for(const d of [0,300,1000,1700,2500,3290]){
    near(route.terrainHeight(d,20),L.terrainHeight(d,20),1e-9)
    near(route.roadPoint(d,1).x,L.roadPoint(d,1).x,1e-9)
    near(route.heading(d),L.heading(d),1e-9)
  }
  near(route.blend(1000,route.forests,76),0)
  near(route.tunnelShade(2070),0)
  near(route.creekExtent(4000),0)
  near(route.drift(17000,6),0)
  assert.equal(route.stageAt(1100),2)
})

test('placeholder block generator covers 42 chunks with district height rules',()=>{
  assert.equal(L.TONES.length,7)
  let blocks=0
  const counts=[]
  for(let i=0;i<42;i++){
    const c0=i*80,c1=Math.min(c0+80,3300)
    const a=city.chunkBlocks(i),b=city.chunkBlocks(i)
    assert.deepEqual(a,b,'deterministic blocks')
    assert.ok(a.length>0,`chunk ${i} has blocks`)
    counts.push(a.length)
    for(const x of a){
      blocks++
      assert.ok(x.d0>=c0-1e-9&&x.d1<=c1+1e-9,`chunk ${i} block inside chunk`)
      assert.ok(x.d1-x.d0>=4.5)
      assert.ok([-1,1].includes(x.side))
      assert.ok(x.tone>=0&&x.tone<7)
      assert.ok(x.storeys>=2&&x.storeys<=6)
      assert.ok(x.front>=9.0)
      assert.ok(x.depth>=6&&x.depth<=14)
      // No block inside a generating gap on its side.
      for(const [g0,g1,side] of L.gaps){
        if(side!==0&&side!==x.side)continue
        assert.ok(x.d1<=g0+1e-9||x.d0>=g1-1e-9,`chunk ${i} d ${x.d0.toFixed(1)}-${x.d1.toFixed(1)} overlaps gap ${g0}-${g1}`)
      }
    }
  }
  assert.ok(blocks>400,`total blocks ${blocks}`)
  // District character: City taller than Half Light, Docklands has tall blocks.
  const avg=i=>{const b=city.chunkBlocks(i);return b.reduce((s,x)=>s+x.H,0)/b.length}
  assert.ok(avg(22)>avg(1)+3,'City taller than Half Light')
  assert.ok(city.chunkBlocks(31).some(x=>x.H>=24)||city.chunkBlocks(32).some(x=>x.H>=24),'Docklands tall block')
})

test('LOD bands swap at 120/350 m with hysteresis',()=>{
  assert.equal(city.nextBand(0,119),0)
  assert.equal(city.nextBand(0,120),0)
  assert.equal(city.nextBand(0,121),1)
  assert.equal(city.nextBand(1,120),1)
  assert.equal(city.nextBand(1,114),1)
  assert.equal(city.nextBand(1,113),0)
  assert.equal(city.nextBand(1,349),1)
  assert.equal(city.nextBand(1,351),2)
  assert.equal(city.nextBand(2,349),2)
  assert.equal(city.nextBand(2,341),2)
  assert.equal(city.nextBand(2,339),1)
  assert.equal(city.nextBand(2,100),0)
})

function makeWorld(){
  const uniforms={time:{value:0}}
  const base=new T.ShaderMaterial({uniforms,defines:{RAIL:1},vertexShader:'void main(){}',fragmentShader:'void main(){}'})
  const materials={hard:base}
  const scene=new T.Scene()
  const world=new city.CityWorld(uniforms,materials,scene)
  return {world,base,scene}
}
const fakeCam=p=>({position:new T.Vector3().copy(p)})

test('building draw path: four families per chunk, merged meshes, skyline layer',()=>{
  const {world,base,scene}=makeWorld()
  assert.equal(world.chunks.length,42)
  assert.equal(world.root.parent,scene)
  const names=Object.keys(world.mats)
  assert.deepEqual(names.sort(),['glass','glow','masonry','trim'])
  for(const n of names){
    const m=world.mats[n]
    assert.notEqual(m,base)
    for(const key of Object.keys(base.uniforms))assert.equal(m.uniforms[key],base.uniforms[key],`shared live uniform ${key}`)
    assert.match(m.vertexShader,/atlasCell/)
    assert.match(m.fragmentShader,/londonMasonry/)
    assert.equal(m.uniforms.londonFamily.value,['masonry','trim','glass','glow'].indexOf(n))
    assert.equal(m.side,T.DoubleSide)
  }
  // Skyline: one merged mesh, layer 1 (main camera + probe camera only).
  assert.equal(world.sky.layers.mask,1<<1)
  assert.equal(world.sky.material,world.mats.masonry)
  assert.equal(world.sky.material.uniforms.time,base.uniforms.time)
  assert.ok(world.skylineTriangles>100&&world.skylineTriangles<5000)
  let meshes=0,lod0=0,lod1=0,lod2=0
  for(const rec of world.chunks){
    assert.equal(rec.groups.length,3)
    assert.ok(rec.groups[0].length>=4,`chunk ${rec.i} LOD0 has 4 families`)
    assert.deepEqual(rec.groups[0].map(m=>m.userData.family).sort(),['glass','glow','masonry','trim'])
    assert.ok(rec.groups[1].length>=3)
    assert.ok(rec.groups[2].length===1&&rec.groups[2][0].userData.family==='masonry','LOD2 single family')
    for(const m of rec.groups.flat()){
      assert.ok(m.material.uniforms.londonMasonry.value)
      assert.ok(m.geometry.getAttribute('atlasCell'))
      assert.equal(m.matrixAutoUpdate,false)
      assert.ok(m.geometry.index.count>0)
      meshes++
    }
    lod0+=rec.groups[0].length;lod1+=rec.groups[1].length;lod2+=rec.groups[2].length
  }
  assert.equal(meshes,lod0+lod1+lod2)
  assert.ok(meshes<=42*9,'merged chunks keep mesh count low: '+meshes)
  // Placeholder Elizabeth Tower is in chunk 14 (d 1140 m).
  const tower=world.chunks[14]
  assert.ok(tower.box.max.y>55,'clock tower height')
})

test('pass rules: main LOD bands, mirror LOD1 only, probe LOD2+skyline, shadow LOD0 masonry/trim',()=>{
  const {world}=makeWorld()
  const d=500
  const cam=fakeCam(route.roadPoint(d,0,2))
  // Main pass: near chunk 6 (480-560) is LOD0, far chunk (offset > 350) is LOD2, beyond 900 hidden.
  world.visible(0,cam,d,74,1088)
  const at=i=>world.chunks.find(r=>r.i===i)
  const vis=rec=>rec.groups.map(g=>g.filter(m=>m.visible).map(m=>m.userData.family))
  const near=vis(at(6))
  assert.equal(near[0].length,4,'LOD0 near: 4 families')
  assert.equal(near[1].length+near[2].length,0)
  const mid=vis(at(8)) // 640-720 m: 140-220 m ahead -> LOD1
  const far=vis(at(15)) // 1200-1280 m: 700-780 m ahead -> LOD2
  assert.equal(far[2].length,1)
  assert.equal(far[0].length+far[1].length,0)
  assert.equal(mid[1].length,4,'LOD1 mid: 4 families')
  assert.equal(mid[0].length+mid[2].length,0)
  const beyond=world.chunks.filter(r=>L.chunkDelta(d,r.i*80)>900)
  for(const r of beyond)assert.equal(vis(r).flat().length,0,`chunk ${r.i} beyond 900 hidden`)
  assert.equal(world.sky.visible,true)
  // Chunks behind the back window are hidden.
  const behind=at(0) // 0-80: -500..-420 m -> hidden
  assert.equal(vis(behind).flat().length,0)
  // Mirror pass: only LOD1 meshes inside 267 m, no skyline, no LOD0/LOD2.
  world.visible(1,cam,d,79,267)
  for(const rec of world.chunks){
    const off=L.chunkDelta(d,rec.i*80),span=rec.end-rec.start
    const inside=off<267&&off+span>-267
    const v=vis(rec)
    if(inside){
      assert.equal(v[1].length,4,`mirror chunk ${rec.i} LOD1`)
      assert.equal(v[0].length+v[2].length,0)
    }else assert.equal(v.flat().length,0,`mirror chunk ${rec.i} outside 267`)
  }
  assert.equal(world.sky.visible,false)
  // Probe pass: LOD2 only + skyline.
  world.visible(2,cam,d,106,144)
  for(const rec of world.chunks){
    const v=vis(rec)
    assert.equal(v[0].length+v[1].length,0)
    assert.ok(v[2].length<=1)
  }
  assert.ok(vis(at(6))[2].length===1)
  assert.equal(world.sky.visible,true)
  // Shadow pass: LOD0 masonry and trim only.
  world.visible(3,cam,480,77,162)
  const sh=vis(at(6))
  assert.deepEqual(sh[0].sort(),['masonry','trim'])
  assert.equal(sh[1].length+sh[2].length,0)
  assert.equal(world.sky.visible,false)
  // Back to main pass: visibility is restored and near chunk keeps LOD0.
  world.visible(0,cam,d,74,1088)
  assert.equal(vis(at(6))[0].length,4)
})

test('city road and ground packets build with the 10-cut profile and clamp chunk 41',()=>{
  const data=roadData(3280)
  assert.deepEqual(data.map(d=>d.name),['road','hill','apron'])
  const road=data.find(d=>d.name==='road').packet
  const hill=data.find(d=>d.name==='hill').packet
  const apron=data.find(d=>d.name==='apron').packet
  // Chunk 41 spans 3280..3300 (20 m) -> 11 rows at 2 m.
  assert.equal(road.position.length/3,11*7)
  assert.equal(hill.position.length/3,11*10*2)
  assert.equal(apron.position.length/3,11*2*2)
  assert.equal(road.tone.length,11*7*3)
  assert.ok(road.tone[0]>0.2&&road.tone[1]>0,'warm lamp tint on the wet road')
  // Hill spec coordinate is small on every vertex (no mirror-like ground).
  for(let i=0;i<hill.uv.length;i+=2)assert.ok(hill.uv[i]>0&&hill.uv[i]<.25)
  // Normals are finite and face upward on every cut (the kerb face leans
  // sideways, the pavement and yard are almost flat up).
  let flat=0
  for(let i=0;i<hill.normal.length;i+=3){
    const ny=hill.normal[i+1]
    assert.ok(Number.isFinite(hill.normal[i])&&ny>0.5,`normal ${hill.normal[i]} ${ny} ${hill.normal[i+2]}`)
    if(ny>0.95)flat++
  }
  assert.ok(flat>hill.normal.length/3*.75,'most cut rows are flat up')
  const full=roadData(0)
  assert.equal(full.find(d=>d.name==='hill').packet.position.length/3,41*20)
  // No valley rails, signs or streams on the city path.
  assert.equal(data.some(d=>['hard','sign','stream'].includes(d.name)),false)
})
