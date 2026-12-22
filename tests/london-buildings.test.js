// London building kit v007 runtime data: kit manifest, placement plan and the
// chunk geometry builder used by src/london-buildings.js. Data and pure
// geometry only; no city.js edit and no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {gaps, CHUNK, LENGTH, chunkIndex} from '../src/maps/london.js'
import {setActiveBuildings,activeBuildings,buildKitChunk,applyKitCity,fillPlanGap} from '../src/london-buildings.js'

const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'))
const kit=read('../public/london/v007/building-kit.json')
const plan=read('../public/london/v007/placements.json')

test('v007 kit manifest: 11 pieces, 22 LODs, tris match the verified build',()=>{
  const stems=Object.keys(kit.assets)
  assert.equal(stems.length,11)
  let t0=0,t1=0,glbs=0
  for(const [stem,p] of Object.entries(kit.assets)){
    assert.ok(p.lods[0]&&p.lods[1],stem+' has LOD0 and LOD1')
    for(const lod of [0,1]){
      const L=p.lods[lod]
      let tris=0
      for(const [fam,g] of Object.entries(L.families)){
        assert.ok(['masonry','trim','glass','glow'].includes(fam),'known family '+fam)
        for(const m of g.meshes){
          assert.ok(Number.isInteger(m.cell)&&m.cell>=0&&m.cell<64,stem+' '+m.mat+' cell')
          assert.equal(m.pos.length/3,m.nrm.length/3)
          assert.equal(m.idx.length,m.tris*3)
          tris+=m.tris
          assert.ok(m.pos.every(Number.isFinite),'finite positions')
        }
      }
      assert.equal(tris,L.triangles)
      if(lod===0)t0+=tris;else t1+=tris
    }
    for(const suffix of ['','_lod1']){
      const f=new URL('../public/london/v007/exports/'+stem+suffix+'.glb',import.meta.url)
      assert.ok(fs.existsSync(f),'runtime GLB '+stem+suffix)
      glbs++
    }
  }
  assert.equal(glbs,22)
  assert.equal(t0,37218)
  assert.equal(t1,4382)
  assert.equal(kit.materials.M_GlassLit.cell,8)
  assert.equal(kit.materials.M_GlassLit.family,'glow')
  // unlit glass now uses the v008 glass curtain wall page (cell 7 alias)
  assert.equal(kit.materials.M_V008_Tone_GlassGrid.cell,7)
  assert.equal(kit.materials.M_V008_Tone_GlassGrid.family,'glass')
  assert.equal(kit.materials.M_V008_Tone_GlassGrid.page.set,'v008')
  assert.equal(kit.materials.M_GlassUnlit,undefined)
})

test('v007 placement: chunks 15-41 only, widths fit, gaps and chunk bounds respected',()=>{
  assert.equal(plan.range.firstChunk,15)
  assert.equal(plan.range.lastChunk,41)
  const ids=new Set()
  for(const b of plan.blocks){
    assert.ok(!ids.has(b.id),'unique id '+b.id)
    ids.add(b.id)
    assert.ok(b.chunk>=15&&b.chunk<=41)
    assert.equal(b.chunk,chunkIndex(b.d0+0.01),'block '+b.id+' starts in its chunk')
    const c0=b.chunk*CHUNK,c1=Math.min(c0+CHUNK,LENGTH)
    assert.ok(b.d0>=c0-1e-6&&b.d1<=c1+1e-6,'block '+b.id+' inside chunk bounds')
    assert.ok(Math.abs(b.d1-(b.d0+b.w))<1e-6,'d1 = d0 + w')
    assert.ok(kit.assets[b.asset],'asset exists '+b.asset)
    assert.ok(Math.abs(kit.assets[b.asset].w-b.w)<1e-6,'width matches kit')
    assert.ok(b.d1-b.d0>0)
    assert.ok(b.front>=9&&b.front<=10.5,'front line on the pavement line')
    for(const [a,bb,s] of gaps){
      if(s===0||s===b.side)assert.ok(b.d1<=a+1e-6||b.d0>=bb-1e-6,`block ${b.id} hits gap ${a}-${bb}`)
    }
  }
  // every district family appears in its range
  const inD=(id)=>plan.blocks.filter(b=>b.district===id)
  assert.ok(inD('south-bank').length>0&&inD('city').length>0&&inD('docklands-film').length>0&&inD('docklands-yard').length>0&&inD('canary').length>0&&inD('camden-return').length>0)
  assert.ok(plan.blocks.some(b=>b.asset.startsWith('mansion_block')))
  assert.ok(plan.blocks.some(b=>b.asset.startsWith('stucco_bay')))
  assert.ok(plan.blocks.some(b=>b.asset.startsWith('city_office')))
  assert.ok(plan.blocks.some(b=>b.asset.startsWith('canary_wharf')))
  assert.ok(plan.blocks.some(b=>b.asset.startsWith('docklands_')))
  // art doc: no shop / glass tower blocks in the City tunnel or the loop seam
  assert.equal(plan.blocks.filter(b=>b.d0<2150&&b.d1>2040).length,0)
  assert.equal(plan.blocks.filter(b=>b.chunk===41).length,0)
  // chunks 15-41 blocks stay inside the 80k LOD0 per-chunk cap on paper
  for(const b of plan.blocks)assert.ok(b.tone>=0&&b.tone<=7)
  assert.ok(plan.summary.totals.maxChunkLod0<80000)
})

test('v007 chunk builder: attributes, triangle counts and LOD2 silhouette',()=>{
  setActiveBuildings(kit,plan)
  assert.equal(activeBuildings().kit,kit)
  const row=plan.summary.perChunk[20]
  const built=buildKitChunk(20)
  assert.ok(built)
  assert.equal(built.blocks,row.blocks)
  assert.equal(built.tris.lod0,row.lod0)
  assert.equal(built.tris.lod1,row.lod1)
  assert.equal(built.tris.lod2,row.lod2)
  const l0=built.lods[0]
  assert.deepEqual(Object.keys(l0).sort(),['glass','glow','masonry','trim'])
  for(const [fam,g] of Object.entries(l0)){
    for(const name of ['position','normal','uv','tone','atlasCell','dataCell','facadeUV','tileCell'])assert.ok(g.getAttribute(name),fam+' has '+name)
    assert.equal(g.index.count/3>0,true)
    const tc=g.getAttribute('tileCell')
    for(let i=0;i<tc.count;i++)assert.equal(tc.getX(i),-1,'legacy tileCell without v008')
  }
  const l2=built.lods[2]
  assert.deepEqual(Object.keys(l2),['masonry'])
  assert.equal(l2.masonry.index.count/3,row.lod2)
  // facadeUV height starts at the kit base height (metres), bay rhythm 1.45 m
  const fuv=l0.masonry.getAttribute('facadeUV')
  let minV=Infinity,maxV=-Infinity
  for(let i=0;i<fuv.count;i++){minV=Math.min(minV,fuv.getY(i));maxV=Math.max(maxV,fuv.getY(i))}
  assert.ok(minV<0.5&&maxV>10,'facade height in metres')
  const pos=l0.masonry.getAttribute('position')
  assert.ok(pos.count>10)
})

test('v007 runtime gap fill closes the left front between d 2741 and 2820 with the kit',()=>{
  const clone=structuredClone(plan),before=clone.blocks.length
  fillPlanGap(kit,clone)
  const added=clone.blocks.slice(before)
  assert.equal(added.length,4)
  assert.deepEqual(added.map(b=>b.id),['c34L1','c34L2','c34L3','c35Lf0'])
  assert.equal(new Set(clone.blocks.map(b=>b.id)).size,clone.blocks.length)
  const left=clone.blocks.filter(b=>b.side===-1&&b.chunk>=33&&b.chunk<=35).sort((a,b)=>a.d0-b.d0)
  for(let i=1;i<left.length;i++)assert.ok(left[i].d0>=left[i-1].d1,'no overlap '+left[i].id)
  for(const b of added){
    assert.equal(b.side,-1);assert.equal(b.kind,'building');assert.ok(kit.assets[b.asset])
    assert.equal(b.chunk,chunkIndex(b.d0+0.01))
    const c0=b.chunk*CHUNK,c1=Math.min(c0+CHUNK,LENGTH)
    assert.ok(b.d0>=c0-1e-6&&b.d1<=c1+1e-6)
    assert.ok(Math.abs(b.d1-(b.d0+b.w))<1e-6)
    assert.ok(b.tone>=0&&b.tone<=7)
  }
  const filled=added.filter(b=>b.d1>=2741&&b.d0<=2820).reduce((a,b)=>a+b.w,0)
  assert.ok(filled>69,'fills most of the 79 m gap')
  // calling it again must not duplicate blocks
  fillPlanGap(kit,clone)
  assert.equal(clone.blocks.length,before+4)
})

test('v007 chunk builder uses the v008 tile cells only for LOD0/LOD1 kit materials',()=>{
  const p2=structuredClone(plan)
  fillPlanGap(kit,p2)
  setActiveBuildings(kit,p2)
  const v8=read('../public/london/v008/manifest.json')
  const tileIndex={}
  for(const [mat,rec] of Object.entries(v8.materials))tileIndex[mat]=rec.cell
  activeBuildings().v008={tileIndex}
  const built=buildKitChunk(34)
  let mapped=0
  for(const lod of [0,1])for(const [fam,g] of Object.entries(built.lods[lod])){
    const tc=g.getAttribute('tileCell'),idx=g.getIndex()
    for(let t=0;t<idx.count;t+=3){
      const x=tc.getX(idx.getX(t))
      if(fam==='glass'){assert.ok(x>=0&&x<=5,'glass tile cell '+x);mapped++}
      else if(fam==='masonry'){assert.ok(x===-1||(x>=0&&x<=5),'masonry tile cell '+x);if(x>=0)mapped++}
      else assert.equal(x,-1,fam+' stays legacy')
    }
  }
  assert.ok(mapped>0,'v008 cells present on the kit')
  const l2=built.lods[2].masonry.getAttribute('tileCell')
  for(let i=0;i<l2.count;i++)assert.equal(l2.getX(i),-1,'LOD2 stays legacy')
})

test('v007 applyKitCity replaces grey meshes on chunks 15-41 and keeps other chunks',()=>{
  setActiveBuildings(kit,plan)
  const root=new T.Group()
  const mats={masonry:{},trim:{},glass:{},glow:{}}
  const chunks=[]
  for(let i=0;i<42;i++){
    const groups=[[],[] ,[]]
    const greyGeom=new T.BufferGeometry().setIndex([0,1,2]).setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3))
    for(let k=0;k<3;k++){
      const g=(k===2||i<15)?new T.Mesh(greyGeom,mats.masonry):null
      if(!g)continue
      g.name=`City ${i} LOD${k} ${k===2?'masonry':'trim'}`
      g.userData={family:k===2?'masonry':'trim'}
      g.visible=false
      root.add(g);groups[k].push(g)
    }
    chunks.push({i,groups,extras:[[],[]],props:[[],[]],box:new T.Box3(new T.Vector3(-5,0,-5),new T.Vector3(5,20,5))})
  }
  // chunk 16 gets a 4-family grey set so the swap removes all of it
  for(let k=0;k<2;k++)for(const fam of ['masonry','trim','glass','glow']){
    const g=new T.Mesh(new T.BufferGeometry().setIndex([0,1,2]).setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3)),mats[fam])
    g.name=`City 16 LOD${k} ${fam}`;g.userData={family:fam};root.add(g);chunks[16].groups[k].push(g)
  }
  const city={root,mats,chunks,triangles:0,drawables:0}
  for(const c of chunks)for(let k=0;k<3;k++)for(const m of c.groups[k]){city.triangles+=m.geometry.index.count/3;city.drawables++}
  const beforeTri=city.triangles
  const s=applyKitCity(city)
  assert.ok(s)
  assert.equal(s.chunks,plan.summary.totals.chunksWithBlocks)
  assert.equal(s.blocks,plan.summary.totals.blocks)
  assert.equal(s.skipped.length,0)
  assert.ok(s.replacedGrey>0)
  // grey meshes of 15..41 are gone (including the open chunks 26 and 41);
  // chunk 14 and below untouched
  for(let i=15;i<=41;i++){
    assert.equal(chunks[i].groups.flat().some(m=>m.name.startsWith('City ')),false,'no grey left in chunk '+i)
    const hasKit=chunks[i].groups.flat().some(m=>m.name.startsWith('London v007 '))
    assert.equal(hasKit,!!plan.summary.perChunk[i]?.blocks,'kit only where blocks exist, chunk '+i)
  }
  assert.deepEqual(s.openChunks,[26,41])
  assert.ok(chunks[0].groups[0].every(m=>m.name.startsWith('City 0 ')))
  // kit meshes carry the family and stay in the groups[] arrays visible() reads
  const c20=chunks[20].groups.flat()
  assert.ok(c20.some(m=>m.userData.family==='masonry'))
  assert.ok(c20.some(m=>m.userData.family==='glow'))
  // bounding box updated to kit bounds, not the old grey box
  assert.ok(chunks[20].box.max.y>15,'box raised to kit height')
  // second call must not duplicate the kit
  assert.equal(applyKitCity(city),null)
  assert.equal(chunks[20].groups.flat().filter(m=>m.name.startsWith('London v007 ')).length,c20.length,'no duplicate kit meshes')
  assert.ok(city.triangles>beforeTri)
  assert.ok(city.drawables>0)
})
