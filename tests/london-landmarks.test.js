// London landmark v2 runtime: import data (public/london/v006), placement,
// placeholder swap, single-material LOD chain, day/night emissive rule and
// per-pass visibility. Node-only; no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'

globalThis.__stradaMap='london'
const L=await import('../src/maps/london.js')
const route=await import('../src/route.js')
const {LightRig}=await import('../src/light.js')
const {setActivePack}=await import('../src/london-pack.js')
const lm=await import('../src/london-landmarks.js')

const BASE=new URL('../public/london/v006/',import.meta.url)
const manifest=JSON.parse(fs.readFileSync(new URL('landmarks.json',BASE),'utf8'))

function loadBuffers(){
  const buffers={}
  for(const [id,rec] of Object.entries(manifest.landmarks)){
    buffers[id]=rec.lods.map(L=>{
      const b=fs.readFileSync(new URL(L.file,BASE))
      return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
    })
  }
  return buffers
}
const textures={
  elizabeth_tower:{albedo:{n:'et-albedo'},normal:{n:'et-normal'},orm:{n:'et-orm'},emissive:{n:'et-emissive'}},
  tower_bridge:{albedo:{n:'tb-albedo'},normal:{n:'tb-normal'},orm:{n:'tb-orm'}},
}
const pack={manifest,buffers:loadBuffers(),textures}
const near=(a,b,eps,msg)=>assert.ok(Math.abs(a-b)<=eps,`${msg||''} ${a} vs ${b} (eps ${eps})`)

function stubCity(){
  const root=new T.Group()
  const chunks=[]
  for(let i=0;i<42;i++)chunks.push({i,groups:[[],[],[]],extras:[[],[]],props:[[],[]],night:[[],[]],box:new T.Box3(),band:2})
  // v001 chunk 14: six placeholder-tower meshes (3 LOD0, 2 LOD1, 1 LOD2).
  const make=(k,fam,tris,idx)=>{
    const g=new T.BufferGeometry().setIndex(new Array(tris*3).fill(0))
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,0],3))
    const m=new T.Mesh(g,{})
    m.name=`London 14 LOD${k} ${fam}`
    m.userData={family:fam}
    return m
  }
  const c14=chunks[14]
  for(const [k,fam,tris] of [[0,'masonry',400],[0,'trim',300],[0,'glass',70],[1,'masonry',120],[1,'trim',38],[2,'masonry',84]]){
    const m=make(k,fam,tris)
    root.add(m);c14.groups[k].push(m)
  }
  const city={root,chunks,triangles:1012,drawables:6}
  return city
}

test('v2 runtime import: 2 landmarks, 3 LODs each, tris, binary layout, atlases, bridge compression',()=>{
  assert.equal(manifest.schema,'overdrive.london.landmarks_runtime.v1')
  assert.deepEqual(Object.keys(manifest.landmarks).sort(),['elizabeth_tower','tower_bridge'])
  const expectTris={elizabeth_tower:[6194,1452,598],tower_bridge:[9184,1492,567]}
  const expectVerts={elizabeth_tower:[8857,4146,1709],tower_bridge:[16154,4213,1621]}
  for(const [id,rec] of Object.entries(manifest.landmarks)){
    assert.equal(rec.lods.length,3)
    assert.equal(rec.material,id==='elizabeth_tower'?'landmark_elizabeth_tower_v2':'landmark_tower_bridge_v2')
    for(const atlas of Object.values(rec.atlas)){
      const f=new URL(atlas.file,BASE)
      assert.ok(fs.existsSync(f),'atlas exists '+atlas.file)
      const png=fs.readFileSync(f)
      assert.equal(png.toString('ascii',1,4),'PNG')
      assert.equal(png.readUInt32BE(16),1024)
      assert.equal(png.readUInt32BE(20),1024)
      assert.deepEqual(atlas.px,[1024,1024])
    }
    for(let k=0;k<3;k++){
      const Lrec=rec.lods[k]
      assert.equal(Lrec.lod,k)
      assert.equal(Lrec.tris,expectTris[id][k])
      assert.equal(Lrec.verts,expectVerts[id][k])
      const buf=pack.buffers[id][k]
      assert.equal(Lrec.layout.bytes,buf.byteLength)
      assert.ok(Lrec.layout.pos%4===0&&Lrec.layout.nrm%4===0&&Lrec.layout.uv%4===0&&Lrec.layout.tan%4===0&&Lrec.layout.idx%2===0)
      const pos=new Float32Array(buf,Lrec.layout.pos,Lrec.verts*3)
      const nrm=new Float32Array(buf,Lrec.layout.nrm,Lrec.verts*3)
      const uv=new Float32Array(buf,Lrec.layout.uv,Lrec.verts*2)
      const tan=new Float32Array(buf,Lrec.layout.tan,Lrec.verts*4)
      const idx=new Uint16Array(buf,Lrec.layout.idx,Lrec.tris*3)
      assert.equal(pos.length,Lrec.verts*3)
      const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
      for(let i=0;i<pos.length;i+=3){
        assert.ok(Number.isFinite(pos[i])&&Number.isFinite(pos[i+1])&&Number.isFinite(pos[i+2]))
        for(let c=0;c<3;c++){min[c]=Math.min(min[c],pos[i+c]);max[c]=Math.max(max[c],pos[i+c])}
      }
      for(let c=0;c<3;c++){near(min[c],Lrec.bounds.min[c],2e-3,id+' LOD'+k+' min');near(max[c],Lrec.bounds.max[c],2e-3,id+' LOD'+k+' max')}
      for(let i=0;i<nrm.length;i+=3){const l=Math.hypot(nrm[i],nrm[i+1],nrm[i+2]);near(l,1,.005,'normal unit')}
      let zeroTan=0
      for(let i=0;i<tan.length;i+=4){
        const l=Math.hypot(tan[i],tan[i+1],tan[i+2])
        if(l<1e-6){zeroTan++;continue}
        near(l,1,.005,'tangent unit')
        assert.ok(Math.abs(Math.abs(tan[i+3])-1)<1e-6,'tangent handedness')
      }
      if(id==='tower_bridge'&&k===0)assert.equal(zeroTan,10,'source zero tangents kept')
      for(let i=0;i<uv.length;i+=2)assert.ok(uv[i]>=0&&uv[i]<=1&&uv[i+1]>=0&&uv[i+1]<=1,'atlas uv in 0..1')
      for(let i=0;i<idx.length;i++)assert.ok(idx[i]<Lrec.verts,'index range')
      // pivot: footprint centre x/z, min y = 0
      near(Lrec.bounds.min[1],0,1e-6,id+' LOD'+k+' min y')
    }
  }
  const et=manifest.landmarks.elizabeth_tower,b=et.lods[0].bounds
  near(b.max[0]-b.min[0],16.578,.002,'ET width');near(b.max[2]-b.min[2],16.578,.002,'ET depth');near(b.max[1],96.5,.002,'ET height')
  assert.ok(et.atlas.emissive,'Elizabeth Tower emissive map present')
  assert.equal(et.emissive.strength,1.8)
  assert.equal(manifest.landmarks.tower_bridge.atlas.emissive,undefined)
  assert.equal(manifest.landmarks.tower_bridge.emissive,null)
  const tb=manifest.landmarks.tower_bridge,b0=tb.lods[0].bounds
  near(b0.max[2]-b0.min[2],244,.01,'bridge compressed length')
  near(b0.max[1],69,.01,'bridge height unchanged')
  near(b0.max[0]-b0.min[0],57.72,.05,'bridge width unchanged')
  near(manifest.import.tower_bridge.scaleZ,244/320.7382,1e-6,'bridge Z scale')
  assert.equal(manifest.import.tower_bridge.rotateYDeg,22.52)
  // LOD2 bridge length also 244 (shared compression)
  near(tb.lods[2].bounds.max[2]-tb.lods[2].bounds.min[2],244,.02,'bridge LOD2 length')
})

test('placement, placeholder swap, single material and draw/tri counts',()=>{
  const city=stubCity()
  const u=new LightRig({}).u
  setActivePack({manifest:{chunkTable:{14:{blocks:[{kind:'tower',asset:'elizabeth_tower'}]}}}})
  lm.setActiveLandmarks(pack)
  assert.equal(lm.activeLandmarks(),pack)
  const ctrl=lm.applyLandmarkCity(city,u,pack)
  try{
    assert.ok(ctrl)
    assert.equal(city.landmarks,ctrl)
    assert.equal(lm.applyLandmarkCity(city,u,pack),null,'no duplicate build')
    // placeholder removed from chunk 14
    assert.equal(ctrl.summary.placeholders.replaced,true)
    assert.equal(ctrl.summary.placeholders.removedDraws,6)
    assert.equal(ctrl.summary.placeholders.removedTris,1012)
    for(let k=0;k<3;k++)assert.equal(city.chunks[14].groups[k].length,0)
    // LODs in memory: 3 per landmark, 6 draws, 19,487 tris
    assert.equal(ctrl.summary.landmarks,2)
    assert.equal(ctrl.summary.draws,6)
    assert.deepEqual(ctrl.summary.tris,{lod0:15378,lod1:2944,lod2:1165})
    assert.equal(city.drawables,6,'6 placeholder draws removed, 6 landmark draws added')
    assert.equal(city.triangles,1012-1012+19487)
    // one material per landmark shared across its three LODs
    assert.equal(Object.keys(ctrl.materials).length,2)
    for(const [id,rec] of Object.entries(manifest.landmarks)){
      const mat=ctrl.materials[id]
      const group=ctrl.entries.find(e=>e.id===id).meshes
      assert.equal(group.length,3)
      for(let k=0;k<3;k++){
        const mesh=group[k]
        assert.equal(mesh.material,mat,'shared single material '+id)
        assert.equal(mesh.name,`London landmark ${id} LOD${k}`)
        assert.equal(mesh.userData.family,'landmark')
        assert.equal(mesh.visible,false)
        const g=mesh.geometry
        assert.ok(g.getAttribute('position')&&g.getAttribute('normal')&&g.getAttribute('uv')&&g.getAttribute('tangent'))
        assert.equal(g.getAttribute('position').array instanceof Float32Array,true)
        assert.equal(g.index.array instanceof Uint16Array,true)
        assert.equal(g.index.count/3,rec.lods[k].tris)
        near(g.getAttribute('position').count,rec.lods[k].verts,0)
      }
      assert.equal(mat.isShaderMaterial,true)
      assert.equal(mat.uniforms.landmarkAlbedo.value,textures[id].albedo)
      assert.equal(mat.uniforms.landmarkNormal.value,textures[id].normal)
      assert.equal(mat.uniforms.landmarkORM.value,textures[id].orm)
      assert.equal(mat.uniforms.landmarkHasEmissive.value,id==='elizabeth_tower'?1:0)
      assert.equal(mat.uniforms.landmarkEmissiveStrength.value,1.8)
      if(id==='elizabeth_tower')assert.equal(mat.uniforms.landmarkEmissive.value,textures[id].emissive)
      assert.match(mat.fragmentShader,/smoothstep\(\.5,\.9,dusk\)/)
      assert.equal(mat.uniforms.dusk,u.dusk)
    }
    // placement: Elizabeth Tower at d 1140, l +19.8, base = road altitude, yaw -heading
    city.root.updateMatrixWorld(true)
    const et=ctrl.entries.find(e=>e.id==='elizabeth_tower')
    const rpEt=L.roadPoint(1140,19.8,0)
    assert.equal(et.anchorChunk,14)
    near(L.altitude(1140),22.59,.01,'ET road altitude')
    for(const m of et.meshes){
      near(m.position.x,rpEt.x,1e-3,'ET x');near(m.position.z,rpEt.z,1e-3,'ET z')
      near(m.position.y,L.altitude(1140),1e-4,'ET base y')
      near(m.rotation.y,-L.heading(1140),1e-6,'ET yaw')
      assert.ok(m.matrixWorld.elements.every(Number.isFinite))
    }
    const etBox=new T.Box3().setFromObject(et.meshes[0])
    near(etBox.min.y,L.altitude(1140),.01,'ET world base')
    near(etBox.max.y-L.altitude(1140),96.5,.02,'ET world height')
    near(city.chunks[14].box.min.y,etBox.min.y,.01,'chunk 14 box replaced')
    near(city.chunks[14].box.max.y,etBox.max.y,.01,'chunk 14 box raised to tower')
    // Tower Bridge at d 1594, l 0; pivot lowered to road altitude - 14.25 so
    // the 13.6 m deck top clears the fixed road (below it) across the span
    const tb=ctrl.entries.find(e=>e.id==='tower_bridge')
    const rpTb=L.roadPoint(1594,0,0)
    assert.equal(tb.anchorChunk,19)
    assert.equal(manifest.landmarks.tower_bridge.placement.baseYOffset,-14.25)
    assert.match(manifest.landmarks.tower_bridge.placement.baseYNote,/-14\.25/)
    assert.match(manifest.landmarks.tower_bridge.placement.note,/1,594|1594/)
    const tbBase=L.altitude(1594)-14.25
    near(tbBase,7.56,.01,'bridge base')
    for(const m of tb.meshes){
      near(m.position.x,rpTb.x,1e-3,'TB x');near(m.position.z,rpTb.z,1e-3,'TB z')
      near(m.position.y,tbBase,1e-4,'TB base y')
      near(m.rotation.y,-L.heading(1594),1e-6,'TB yaw')
    }
    const tbBox=new T.Box3().setFromObject(tb.meshes[0])
    near(tbBox.min.y,tbBase,.01,'TB world base')
    near(tbBox.max.y-tbBase,69,.02,'TB world height')
    // deck top (13.6 m above the pivot) stays below the road at both ends and
    // the centre: road altitudes 22.05 / 21.81 / 21.28 m
    const deckTop=tbBase+13.6
    for(const d of [1472,1594,1716])assert.ok(deckTop<L.altitude(d),'deck top below road at d '+d)
    assert.ok(L.altitude(1594)-deckTop>.6,'deck top clears the centre road')
    const h=L.heading(1594),dir=new T.Vector3(Math.sin(h),0,-Math.cos(h))
    const endA=tb.meshes[0].localToWorld(new T.Vector3(0,0,-122))
    const endB=tb.meshes[0].localToWorld(new T.Vector3(0,0,122))
    near(Math.abs(endB.clone().sub(endA).dot(dir)),244,.05,'TB world along-road span')
    const rp1472=L.roadPoint(1472,0,0),rp1716=L.roadPoint(1716,0,0)
    // straight deck on the d 1594 tangent: start 1.9 m, end 5.4 m off the
    // curved road centreline (inside the 9.63 m deck half-width)
    near(Math.hypot(endB.x-rp1472.x,endB.z-rp1472.z),0,6.0,'TB start near d 1472')
    near(Math.hypot(endA.x-rp1716.x,endA.z-rp1716.z),0,6.0,'TB end near d 1716')
  }finally{
    lm.setActiveLandmarks(null)
    setActivePack(null)
  }
})

test('non-placeholder pack chunks are not removed',()=>{
  const city=stubCity()
  const u=new LightRig({}).u
  setActivePack({manifest:{chunkTable:{14:{blocks:[{kind:'terrace',asset:'terrace_block'}]}}}})
  const ctrl=lm.applyLandmarkCity(city,u,pack)
  assert.equal(ctrl.summary.placeholders.replaced,false)
  assert.equal(ctrl.summary.placeholders.removedDraws,0)
  assert.equal(city.chunks[14].groups[0].length,3)
  setActivePack(null)
})

test('LOD band matches the city rule and visibility follows the four passes',()=>{
  assert.equal(lm.landmarkBand(0,119),0)
  assert.equal(lm.landmarkBand(0,121),1)
  assert.equal(lm.landmarkBand(1,114),1)
  assert.equal(lm.landmarkBand(1,113),0)
  assert.equal(lm.landmarkBand(1,349),1)
  assert.equal(lm.landmarkBand(1,351),2)
  assert.equal(lm.landmarkBand(2,341),2)
  assert.equal(lm.landmarkBand(2,339),1)
  assert.equal(lm.landmarkBand(2,100),0)
  const city=stubCity()
  const u=new LightRig({}).u
  setActivePack({manifest:{chunkTable:{14:{blocks:[{kind:'tower',asset:'elizabeth_tower'}]}}}})
  const ctrl=lm.applyLandmarkCity(city,u,pack)
  city.root.updateMatrixWorld(true)
  const cam=d=>({position:route.roadPoint(d,0,1.5)})
  const vis=id=>ctrl.entries.find(e=>e.id===id).meshes.map(m=>m.visible)
  // main pass: Tower Bridge LOD2 far, LOD1 at 172 m, LOD0 inside 113 m
  ctrl.visible(0,cam(1000),1000,30,900)
  assert.deepEqual(vis('tower_bridge'),[false,false,true])
  ctrl.visible(0,cam(1300),1300,30,900)
  assert.deepEqual(vis('tower_bridge'),[false,true,false])
  ctrl.visible(0,cam(1360),1360,30,900)
  assert.deepEqual(vis('tower_bridge'),[true,false,false])
  // Elizabeth Tower: near LOD0, 140 m ahead LOD1, 430 m ahead LOD2
  ctrl.visible(0,cam(1140),1140,30,900)
  assert.deepEqual(vis('elizabeth_tower'),[true,false,false])
  ctrl.visible(0,cam(1000),1000,30,900)
  assert.deepEqual(vis('elizabeth_tower'),[false,true,false])
  ctrl.visible(0,cam(700),700,30,900)
  assert.deepEqual(vis('elizabeth_tower'),[false,false,true])
  // ahead window culls a landmark behind the active range
  ctrl.visible(0,cam(300),300,5,300)
  assert.deepEqual(vis('elizabeth_tower'),[false,false,false])
  assert.deepEqual(vis('tower_bridge'),[false,false,false])
  // mirror pass = LOD1 only inside 267 m
  ctrl.visible(1,cam(1400),1400,267,267)
  assert.deepEqual(vis('tower_bridge'),[false,true,false])
  // probe pass = LOD2 only inside the probe window
  ctrl.visible(2,cam(1400),1400,280,640)
  assert.deepEqual(vis('tower_bridge'),[false,false,true])
  // shadow pass = LOD0 near the anchor
  ctrl.visible(3,cam(1500),1500,77,162)
  assert.deepEqual(vis('tower_bridge'),[true,false,false])
  ctrl.visible(3,cam(1250),1250,77,162)
  assert.deepEqual(vis('elizabeth_tower'),[false,false,false])
  ctrl.visible(3,cam(1140),1140,77,162)
  assert.deepEqual(vis('elizabeth_tower'),[true,false,false])
  setActivePack(null)
})

test('emissive dial: 0 in daylight and 1.8 at the previewed night value',()=>{
  assert.equal(lm.landmarkEmissiveIntensity(0),0)
  assert.equal(lm.landmarkEmissiveIntensity(.25),0)
  assert.equal(lm.landmarkEmissiveIntensity(.5),0)
  near(lm.landmarkEmissiveIntensity(.7),0.9,1e-9,'half night')
  assert.equal(lm.landmarkEmissiveIntensity(.9),1.8)
  assert.equal(lm.landmarkEmissiveIntensity(.96),1.8,'London dusk')
  assert.equal(lm.landmarkEmissiveIntensity(1),1.8)
  const u=new LightRig({}).u
  const mat=lm.landmarkMaterial(u,textures.elizabeth_tower,{emissive:true,strength:1.8})
  assert.equal(mat.uniforms.dusk,u.dusk,'shares the live dusk uniform')
  assert.equal(mat.uniforms.landmarkHasEmissive.value,1)
  assert.equal(mat.uniforms.landmarkEmissiveStrength.value,1.8)
  const bridge=lm.landmarkMaterial(u,textures.tower_bridge,{emissive:false})
  assert.equal(bridge.uniforms.landmarkHasEmissive.value,0)
  // Changing the live uniform to daylight produces zero intensity by the same
  // smoothstep rule; the shader reads dusk every frame, no cached value.
  u.dusk.value=0
  assert.equal(lm.landmarkEmissiveIntensity(u.dusk.value),0)
  u.dusk.value=.96
  assert.equal(lm.landmarkEmissiveIntensity(u.dusk.value),1.8)
})

test('v015 dial soft clamp, night shaft lift and bridge atlas tone metadata',()=>{
  const u=new LightRig({}).u
  const et=lm.landmarkMaterial(u,textures.elizabeth_tower,{emissive:true,strength:1.8})
  const br=lm.landmarkMaterial(u,textures.tower_bridge,{emissive:false})
  // strength stays 1.8; lift defaults on for the emissive landmark, off for bridge
  assert.equal(et.uniforms.landmarkEmissiveStrength.value,1.8)
  assert.equal(et.uniforms.landmarkNightLift.value,1)
  assert.equal(br.uniforms.landmarkNightLift.value,0)
  assert.equal(lm.landmarkMaterial(u,textures.tower_bridge,{emissive:false,nightLift:.5}).uniforms.landmarkNightLift.value,.5)
  // soft shoulder: em 1 at strength 1.8 and full night maps to 0.71, not 1.8
  assert.ok(et.fragmentShader.includes('c+=glow/(1.+.85*glow);'))
  assert.ok(et.fragmentShader.includes('landmarkNightLift*smoothstep(.5,.9,dusk)'))
  const raw=1.8, cl=raw/(1+.85*raw)
  near(cl,0.7115,1e-3,'soft-clamped glow')
  assert.ok(cl<0.75&&cl>0.65)
  // bridge atlas tone record: blue-dominant pixels desaturated one step in the copy
  const tone=manifest.import.tower_bridge.atlasTone
  assert.equal(tone.file,'atlas/tower_bridge_albedo_1024_v2.png')
  assert.equal(tone.bluePixels,190632)
  assert.equal(tone.saturationScale,0.72)
  assert.equal(tone.valueScale,1)
  assert.equal(manifest.import.tower_bridge.targetLengthM,244)
  near(manifest.import.tower_bridge.scaleZ,0.7607451,1e-7)
  assert.equal(manifest.landmarks.tower_bridge.atlas.albedo.file,tone.file)
  const png=fs.readFileSync(new URL(tone.file,BASE))
  assert.equal(png.readUInt32BE(16),1024)
  assert.equal(png.readUInt32BE(20),1024)
  assert.ok(png.length>200000,'atlas copy is a full PNG')
})
