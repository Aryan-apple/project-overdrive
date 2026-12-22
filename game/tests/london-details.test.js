// London street-level detail kit v009 runtime data: detail-kit manifest, GLB
// geometry-only check, lit-pane shader hash check and placement plan checks.
// Data only; no src/ change, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE=path.dirname(fileURLToPath(import.meta.url))
const PUB=path.resolve(HERE,'../public/london')
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const kit=read(path.join(PUB,'v009/detail-kit.json'))
const man=read(path.join(PUB,'v009/manifest.json'))
const plan=read(path.join(PUB,'v009/placements.json'))
const v7kit=read(path.join(PUB,'v007/building-kit.json'))
const v7plan=read(path.join(PUB,'v007/placements.json'))
const v8=read(path.join(PUB,'v008/manifest.json'))
const v1=read(path.join(PUB,'v001/manifest.json'))
const BAY=1.45

const fract=x=>x-Math.floor(x)
function h21(px,py){
  let qx=fract(px*0.1031),qy=fract(py*0.1031),qz=fract(px*0.1031)
  const d=qx*(qy+33.33)+qy*(qz+33.33)+qz*(qx+33.33)
  qx+=d;qy+=d;qz+=d
  return fract((qx+qy)*qz)
}
function litPass(u,v,tone){
  const bay=u/BAY,storey=(v+0.05)/3.0
  const h=h21(Math.floor(bay+tone*0.37)+tone*7.3,Math.floor(storey)+tone*7.3)
  return h<(Math.floor(storey)<1?0.58:0.37)
}
function readGLB(file){
  const buf=fs.readFileSync(file)
  assert.equal(buf.toString('ascii',0,4),'glTF',file)
  assert.equal(buf.readUInt32LE(4),2)
  assert.equal(buf.readUInt32LE(8),buf.length)
  const n=buf.readUInt32LE(12)
  return JSON.parse(buf.subarray(20,20+n).toString('utf8').replace(/\0+$/,''))
}

test('v009 detail kit: 14 variants, 28 GLBs, tri budgets and LOD1 < 20 %',()=>{
  const names=Object.keys(kit.variants)
  assert.equal(names.length,14)
  assert.equal(names.filter(n=>kit.variants[n].kind==='shop').length,7)
  assert.equal(names.filter(n=>kit.variants[n].kind==='entrance').length,3)
  assert.equal(names.filter(n=>kit.variants[n].kind==='warehouse').length,4)
  assert.ok(names.filter(n=>/^shop_wide/.test(n)).length===4)
  assert.ok(names.filter(n=>/^shop_narrow/.test(n)).length===3)
  let t0=0,t1=0,glbs=0,litPanels=0
  for(const [name,v] of Object.entries(kit.variants)){
    assert.equal(v.lods.length,2,name)
    const [l0,l1]=v.lods
    assert.equal(l0.lod,0);assert.equal(l1.lod,1)
    assert.ok(l1.triangles/l0.triangles<0.20,`${name} LOD1 ratio ${l1.triangles/l0.triangles}`)
    for(const [i,L] of [l0,l1].entries()){
      let tris=0
      for(const [fam,g] of Object.entries(L.families)){
        assert.ok(['masonry','trim','glass','glow'].includes(fam),'family '+fam)
        assert.equal(g.family,fam)
        let ft=0
        for(const m of g.meshes){
          assert.ok(Number.isInteger(m.cell)&&m.cell>=0&&m.cell<64,name+' cell')
          assert.equal(m.idx.length,m.tris*3)
          assert.equal(m.pos.length/3,m.nrm.length/3)
          assert.ok(m.pos.every(Number.isFinite)&&m.nrm.every(Number.isFinite))
          assert.ok(m.idx.every(x=>x>=0&&x<m.pos.length/3))
          if(m.col.length!==3||m.col255.length!==3)assert.fail('colour '+m.mat)
          ft+=m.tris
        }
        assert.equal(ft,g.tris)
        tris+=ft
      }
      assert.equal(tris,L.triangles)
      if(i===0){t0+=tris;litPanels+=L.families.glow?L.families.glow.meshes.length:0}else t1+=tris
    }
    for(const suffix of ['','_lod1']){
      const f=path.join(PUB,'v009/exports',name+suffix+'.glb')
      assert.ok(fs.existsSync(f),'runtime GLB '+name+suffix)
      glbs++
    }
  }
  assert.equal(glbs,28)
  assert.equal(t0,9395)
  assert.equal(t1,1206)
  assert.ok(t0<60000,'LOD0 set under 60,000 triangles')
  assert.equal(kit.totals.triangles_lod0,t0)
  assert.equal(kit.totals.triangles_lod1,t1)
  assert.equal(kit.totals.lit_panels_lod0,litPanels)
  assert.equal(litPanels,48)
  // GLB geometry-only: no images, textures, samplers, texture refs or emissive
  for(const name of names){
    for(const suffix of ['','_lod1']){
      const doc=readGLB(path.join(PUB,'v009/exports',name+suffix+'.glb'))
      assert.equal((doc.images||[]).length,0,name+suffix+' images')
      assert.equal((doc.textures||[]).length,0,name+suffix+' textures')
      assert.equal((doc.samplers||[]).length,0,name+suffix+' samplers')
      for(const md of doc.materials){
        assert.ok(kit.materials[md.name],'GLB material in kit map '+md.name)
        const pbr=md.pbrMetallicRoughness||{}
        assert.ok(Array.isArray(pbr.baseColorFactor)&&pbr.baseColorFactor.length===4,'baseColorFactor '+md.name)
        assert.ok(typeof pbr.roughnessFactor==='number','roughnessFactor '+md.name)
        for(const k of ['baseColorTexture','metallicRoughnessTexture'])assert.equal(pbr[k],undefined,md.name+' '+k)
        for(const k of ['normalTexture','occlusionTexture','emissiveTexture'])assert.equal(md[k],undefined,md.name+' '+k)
        assert.equal(md.emissiveFactor,undefined,'no emissiveFactor '+md.name)
      }
    }
  }
})

test('v009 geometry: 0.1 m grid, base y=0, wall plane, centred, lit panes pass the glow hash',()=>{
  const onGrid=v=>Math.abs(v*10-Math.round(v*10))<1e-4
  let glowMeshes=0
  for(const [name,v] of Object.entries(kit.variants)){
    for(const L of v.lods){
      let minY=Infinity,maxY=-Infinity,minZ=Infinity,maxX=-Infinity,minX=Infinity
      for(const [fam,g] of Object.entries(L.families)){
        for(const m of g.meshes){
          for(let i=0;i<m.pos.length;i+=3){
            const x=m.pos[i],y=m.pos[i+1],z=m.pos[i+2]
            assert.ok(onGrid(x)&&onGrid(y)&&onGrid(z),`${name} off 0.1 grid ${x},${y},${z}`)
            minY=Math.min(minY,y);maxY=Math.max(maxY,y)
            minZ=Math.min(minZ,z)
            minX=Math.min(minX,x);maxX=Math.max(maxX,x)
          }
          if(fam==='glow'){
            glowMeshes++
            assert.equal(m.mat,'M_GlassLit')
            assert.equal(m.cell,8)
            assert.ok(m.uv&&m.uv.length===m.pos.length/3*2,'glow uv '+name)
            assert.ok(Number.isInteger(m.dataCell)&&m.dataCell>=0&&m.dataCell<8)
            assert.ok(Number.isInteger(m.baySlot)&&m.baySlot>=0)
            let umin=Infinity,umax=-Infinity,vmin=Infinity,vmax=-Infinity
            for(let i=0;i<m.uv.length;i+=2){
              const u=m.uv[i],vv=m.uv[i+1]
              umin=Math.min(umin,u);umax=Math.max(umax,u);vmin=Math.min(vmin,vv);vmax=Math.max(vmax,vv)
              assert.ok(litPass(u,vv,m.dataCell),`${name} glow hash fails u=${u} v=${vv} tone=${m.dataCell}`)
              assert.equal(Math.floor(u/BAY),m.baySlot,`${name} u outside bay slot`)
            }
            assert.ok(umax-umin<=1.3+1e-6,'lit pane <= 1.3 m wide '+name)
            assert.ok(vmax-vmin<=2.9,'lit pane <= 2.9 m tall '+name)
            const storey=((vmin+vmax)/2>=2.9)?1:0
            assert.equal(storey,m.storey,'storey '+name)
            assert.equal(Math.floor((vmin+0.05)/3),Math.floor((vmax+0.05)/3),'lit pane inside one storey')
          }else{
            assert.equal(m.uv,undefined,'uv only on glow meshes')
          }
        }
      }
      assert.ok(Math.abs(minY)<1e-6,`${name} base y=0`)
      assert.ok(Math.abs(minZ)<1e-6,`${name} wall plane z=0`)
      assert.ok(Math.abs(minX+v.width/2)<1e-6&&Math.abs(maxX-v.width/2)<1e-6,`${name} centred width`)
      assert.ok(maxY>2.5,`${name} height`)
    }
    // LOD0 and LOD1 bounds match (same width, base, wall plane, similar height)
    const b=L=>{
      let h=-Infinity,lo=Infinity,d=0
      for(const g of Object.values(L.families))for(const m of g.meshes)for(let i=0;i<m.pos.length;i+=3){
        h=Math.max(h,m.pos[i+1]);lo=Math.min(lo,m.pos[i+1]);d=Math.max(d,m.pos[i+2])
      }
      return [h,lo,d]
    }
    const a=b(v.lods[0]),c=b(v.lods[1])
    assert.ok(Math.abs(a[0]-c[0])<=0.2,`${name} LOD height diff`)
    assert.ok(Math.abs(a[2]-c[2])<=0.2,`${name} LOD depth diff`)
  }
  assert.equal(glowMeshes,75)
})

test('v009 materials map to v008 page tiles, v001 trim cells and M_GlassLit glow',()=>{
  for(const [name,m] of Object.entries(kit.materials)){
    assert.ok(m.runtimeMat,name+' runtimeMat')
    assert.ok(['masonry','trim','glass','glow'].includes(m.family))
    assert.equal(m.col.length,3);assert.equal(m.col255.length,3)
    if(name.startsWith('M_V008_')){
      assert.equal(m.v008,true)
      assert.ok(v8.materials[name],'v008 manifest material '+name)
      assert.equal(m.tileCell,v8.materials[name].cell,'tile cell '+name)
      assert.equal(m.cell,v8.materials[name].cell)
      assert.ok(m.family==='masonry'||m.family==='glass')
    }else if(name==='M_GlassLit'){
      assert.equal(m.family,'glow');assert.equal(m.cell,8);assert.equal(m.spec,0)
      assert.equal(m.tileCell,-1)
      assert.deepEqual(m.col255,[255,214,170])
    }else{
      assert.equal(m.family,'trim')
      const rt=v1.materials[m.runtimeMat]
      assert.ok(rt&&Number.isFinite(rt.trimCell),'trim target '+m.runtimeMat)
      assert.equal(m.cell,rt.trimCell,'trim cell from v001 manifest')
      assert.equal(m.spec,rt.spec)
      if(m.newV009){
        assert.ok(name.startsWith('M_V009_'))
        assert.equal(m.tileCell,-1)
        assert.ok(kit.materials[name+':nope']===undefined)
      }
    }
  }
  assert.deepEqual(Object.keys(kit.materials).filter(n=>n.startsWith('M_V009_')).sort(),
    ['M_V009_AwningBurgundy','M_V009_AwningGreen','M_V009_AwningOchre','M_V009_FasciaGreen','M_V009_FasciaNavy','M_V009_FasciaOxblood','M_V009_ShutterSteel'])
  // every material used by a mesh exists in the map with the same cell
  for(const v of Object.values(kit.variants))for(const L of v.lods)
    for(const g of Object.values(L.families))for(const m of g.meshes){
      const mm=kit.materials[m.mat]
      assert.ok(mm,'mesh material '+m.mat)
      assert.equal(m.cell,mm.cell);assert.equal(m.runtimeMat,mm.runtimeMat);assert.equal(m.family,mm.family)
    }
})

test('v009 placement plan: 15-41 chunks, bays fit blocks, no overlaps or kept-clear zones, budget safe',()=>{
  const blocks=new Map(v7plan.blocks.map(b=>[b.id,b]))
  const width=n=>kit.variants[n].width
  assert.equal(plan.version,'v009')
  assert.equal(plan.grid,0.1)
  const byBlock=new Map(),byChunk={},byVariant={}
  for(const r of plan.placements){
    assert.ok(r.chunk>=15&&r.chunk<=41,'chunk '+r.chunk)
    const b=blocks.get(r.blockId)
    assert.ok(b,'block exists '+r.blockId)
    assert.equal(r.side,b.side,'side '+r.blockId)
    assert.equal(r.blockAsset,b.asset)
    assert.equal(r.sideName,b.side<0?'left':'right')
    assert.ok(kit.variants[r.variant],'variant exists '+r.variant)
    assert.equal(r.width,width(r.variant),'width matches variant '+r.variant)
    assert.ok(Math.abs(r.width-2.4)<1e-9||Math.abs(r.width-3.6)<1e-9)
    assert.ok(Math.abs(r.bayCentreX*10-Math.round(r.bayCentreX*10))<1e-6,'bayCentreX 0.1 grid')
    assert.ok(Math.abs(r.x0-(r.bayCentreX-r.width/2))<1e-9&&Math.abs(r.x1-(r.bayCentreX+r.width/2))<1e-9)
    assert.ok(Math.abs(r.x0*10-Math.round(r.x0*10))<1e-6&&Math.abs(r.x1*10-Math.round(r.x1*10))<1e-6)
    const bw=v7kit.assets[b.asset].w
    assert.ok(r.x0>=-bw/2-1e-6&&r.x1<=bw/2+1e-6,`${r.blockId} bay ${r.bayIndex} inside block`)
    assert.ok(Math.abs(r.u0-(r.x0+bw/2))<1e-6&&Math.abs(r.u1-(r.x1+bw/2))<1e-6,'u0/u1 along wall')
    assert.equal(r.y0,0)
    // kept-clear old entrances / canopies
    if(b.asset==='city_office_stone_6s_v007'){
      assert.ok(r.x1<=-2.4+1e-9||r.x0>=2.4-1e-9,`${r.blockId} keeps old central entrance clear`)
    }
    if(b.asset==='city_office_glass_8s_v007'){
      assert.ok(r.x1<=-4.0+1e-9||r.x0>=4.4-1e-9,`${r.blockId} keeps old canopy clear`)
    }
    if(/canary_wharf_base/.test(b.asset)){
      const a=Math.min(Math.abs(r.x0),Math.abs(r.x1)),z=Math.max(Math.abs(r.x0),Math.abs(r.x1))
      assert.ok(a>=4.4-1e-9&&z<=9.4+1e-9,`${r.blockId} inside usable side wall (keeps entrance and corner pylons clear)`)
    }
    if(b.asset==='docklands_yard_shed_v007')assert.equal(r.width,3.6,'wide warehouse bay on yard shed')
    if(b.asset==='docklands_rail_shed_v007'||b.asset==='docklands_warehouse_brick_v007'){
      if(r.kind==='P'){
        assert.equal(r.variant,'warehouse_pier_band_v009')
        assert.equal(r.width,2.4)
      }else assert.ok(r.width===3.6&&r.variant!=='warehouse_pier_band_v009','wide bay on '+b.asset)
    }
    if(/docklands_wh|docklands_rail/.test(b.asset))assert.ok(r.height<=4.9,'warehouse front under old canopy at 5.0')
    if(b.asset==='docklands_rail_shed_v007'||b.asset==='docklands_warehouse_brick_v007')assert.ok(r.height<=4.9)
    // variant kind fits the block family
    if(/mansion_block/.test(b.asset)||/stucco_bay/.test(b.asset)){
      assert.ok(r.variant.startsWith('shop_')||r.variant.startsWith('entrance_'),r.variant+' on house block')
    }
    if(/city_office/.test(b.asset))assert.ok(r.variant.startsWith('shop_'),'shop on city office')
    if(/canary_wharf|docklands_/.test(b.asset))assert.ok(r.variant.startsWith('warehouse_'),'warehouse on dark block')
    if(r.kind==='E'){
      assert.ok(r.variant.startsWith('entrance_'))
      if(/stucco_bay/.test(b.asset))assert.ok(r.variant==='entrance_terrace_camden_v009'||r.variant==='entrance_plain_backstreet_v009')
      else assert.equal(r.variant,'entrance_porch_stone_v009')
    }
    if(r.kind==='W')assert.equal(r.width,3.6)
    if(r.kind==='N'||r.kind==='P')assert.equal(r.width,2.4)
    // tri fields
    const l0=kit.variants[r.variant].lods[0],l1=kit.variants[r.variant].lods[1]
    assert.equal(r.trisLod0,l0.triangles)
    assert.equal(r.trisLod1,l1.triangles)
    assert.equal(r.litPanels,l0.families.glow?l0.families.glow.meshes.length:0)
    assert.equal(r.awning,/awning/.test(r.variant))
    ;(byBlock.get(r.blockId)??byBlock.set(r.blockId,[]).get(r.blockId)).push(r)
    ;(byChunk[r.chunk]??=[]).push(r)
    byVariant[r.variant]=(byVariant[r.variant]||0)+1
  }
  // no overlapping bays inside a block, unique bay index, no adjacent same variant
  for(const [id,rows] of byBlock){
    const sorted=[...rows].sort((a,b)=>a.x0-b.x0)
    for(let i=1;i<sorted.length;i++){
      assert.ok(sorted[i].x0>=sorted[i-1].x1-1e-9,`overlap in ${id}: ${sorted[i-1].x1} > ${sorted[i].x0}`)
      if(Math.abs(sorted[i].x0-sorted[i-1].x1)<1e-9){
        assert.notEqual(sorted[i].variant,sorted[i-1].variant,`adjacent repeat in ${id}`)
      }
    }
    assert.equal(new Set(rows.map(r=>r.bayIndex)).size,rows.length,'unique bayIndex in '+id)
  }
  // chunk budgets and summaries
  const keys=Object.keys(plan.chunks).map(Number).sort((a,b)=>a-b)
  assert.equal(keys.length,25)
  let total0=0,total1=0,maxAfter=0,maxAdded=0
  for(const c of keys){
    const ch=plan.chunks[c],rows=byChunk[c]||[]
    const add0=rows.reduce((a,r)=>a+r.trisLod0,0),add1=rows.reduce((a,r)=>a+r.trisLod1,0)
    assert.equal(ch.placed,rows.length)
    assert.equal(ch.addedLod0,add0);assert.equal(ch.addedLod1,add1)
    assert.ok(ch.addedLod0<=10000,'added cap chunk '+c)
    assert.equal(ch.afterLod0,ch.existingLod0+ch.addedLod0)
    assert.ok(ch.afterLod0<=50000,'chunk soft cap '+c)
    assert.ok(ch.afterLod0<=80000,'chunk cap '+c)
    assert.equal(ch.existingLod0,v7plan.summary.perChunk[c].lod0,'existing v007 tris chunk '+c)
    assert.ok(ch.unplaced===plan.unplaced.filter(u=>u.chunk===c).length)
    assert.ok(ch.headroomToCap>=30000,'headroom chunk '+c)
    total0+=add0;total1+=add1;maxAfter=Math.max(maxAfter,ch.afterLod0);maxAdded=Math.max(maxAdded,add0)
  }
  assert.equal(plan.summary.addedLod0,total0)
  assert.equal(plan.summary.addedLod1,total1)
  assert.equal(plan.summary.placements,plan.placements.length)
  assert.equal(plan.summary.maxChunkAfterLod0,maxAfter)
  assert.equal(plan.summary.maxChunkAddedLod0,maxAdded)
  assert.equal(plan.summary.unplaced,plan.unplaced.length)
  assert.ok(plan.summary.placements>=300)
  assert.ok(plan.unplaced.length>0,'remaining bays listed for later placement')
  // all 14 variants are placed at least once; counts match summary
  for(const name of Object.keys(kit.variants)){
    assert.ok((byVariant[name]||0)>0,'variant placed: '+name)
    assert.equal(plan.summary.placedByVariant[name],byVariant[name]||0)
  }
  // unplaced rows: valid, do not overlap placed bays, budget reason
  const seenUn=new Set()
  for(const u of plan.unplaced){
    const b=blocks.get(u.blockId);assert.ok(b)
    assert.equal(u.side,b.side)
    const key=u.blockId+':'+u.bayIndex
    assert.ok(!seenUn.has(key),'unique unplaced '+key);seenUn.add(key)
    const keyset=new Set((byBlock.get(u.blockId)||[]).map(r=>r.bayIndex))
    assert.ok(!keyset.has(u.bayIndex),'placed and unplaced disjoint '+key)
    assert.ok(kit.variants[u.suggestedVariant])
    assert.ok(u.reason.includes('budget'))
  }
  // entire pattern covers: placed + unplaced = pattern bays, no double counting
  const allBays=plan.placements.length+plan.unplaced.length
  assert.equal(allBays,367+240)
})
