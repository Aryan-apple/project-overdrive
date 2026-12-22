// London v009 shop fronts and v009b interior rooms runtime wiring:
// every placement resolves to a real GLB, the chunk builder builds the
// expected room count per chunk, and the front-cut rule (v009 glow panes +
// silhouette trim, v007 wall opening) holds.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setActiveBuildings,setActiveDetails,buildKitChunk} from '../src/london-buildings.js'
import {setActiveInteriors,activeInteriors,roomKey,chooseRoomLod,subtractRect,triInBoxes} from '../src/london-interiors.js'

const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'))
const root=new URL('../public/london/',import.meta.url)
const v7kit=read('../public/london/v007/building-kit.json')
const v7plan=read('../public/london/v007/placements.json')
const v9kit=read('../public/london/v009/detail-kit.json')
const v9plan=read('../public/london/v009/placements.json')
const v9bkit=read('../public/london/v009b_interiors/interiors-kit.json')
const v9bplan=read('../public/london/v009b_interiors/placements.json')

function glbFiles(folder,stem){
  for(const suffix of ['','_lod1']){
    const f=new URL(`../public/london/${folder}/exports/${stem}${suffix}.glb`,import.meta.url)
    assert.ok(fs.existsSync(f),stem+suffix+' GLB exists')
    const buf=fs.readFileSync(f)
    assert.equal(buf.toString('ascii',0,4),'glTF')
    assert.ok(buf.length>100,stem+suffix+' GLB not empty')
  }
}

test('v009 and v009b placements: every row resolves to a known variant and a real GLB',()=>{
  const blocks=new Map(v7plan.blocks.map(b=>[b.id,b]))
  assert.equal(v9plan.placements.length,367)
  for(const r of v9plan.placements){
    const v=v9kit.variants[r.variant]
    assert.ok(v,'v009 variant '+r.variant)
    assert.equal(v.width,r.width)
    assert.ok(blocks.has(r.blockId),'v009 block '+r.blockId)
    glbFiles('v009',r.variant)
  }
  assert.equal(v9bplan.placements.length,152)
  const v9ByKey=new Map(v9plan.placements.map(r=>[r.blockId+':'+r.bayIndex,r]))
  let total0=0,total1=0
  for(const r of v9bplan.placements){
    const v=v9bkit.variants[r.variant]
    assert.ok(v,'v009b variant '+r.variant)
    assert.equal(v.forShop,r.v009Variant)
    assert.ok(blocks.has(r.blockId),'v009b block '+r.blockId)
    const shop=v9ByKey.get(r.blockId+':'+r.bayIndex)
    assert.ok(shop,'v009b room has a v009 shop bay '+r.blockId+':'+r.bayIndex)
    assert.equal(shop.variant,r.v009Variant)
    assert.equal(shop.chunk,r.chunk)
    assert.equal(shop.bayCentreX,r.bayCentreX)
    glbFiles('v009b_interiors',r.variant)
    total0+=r.trisLod0;total1+=r.trisLod1
  }
  assert.equal(total0,v9bplan.summary.placedLod0)
  assert.equal(total1,v9bplan.summary.placedLod1)
})

test('v009b loader indexes the canon rows per chunk and bay',()=>{
  const a=setActiveInteriors(v9bkit,v9bplan)
  assert.equal(activeInteriors(),a)
  assert.equal(a.byKey.size,152)
  for(const [c,ch] of Object.entries(v9bplan.chunks)){
    assert.equal(a.byChunk[c].length,ch.rooms,'chunk '+c+' rooms')
  }
  assert.equal(a.byChunk[26],undefined,'no rooms in the tunnel chunk')
  assert.equal(chooseRoomLod(0),0)
  assert.equal(chooseRoomLod(18),0)
  assert.equal(chooseRoomLod(18.01),1)
  assert.equal(chooseRoomLod(45),1)
  assert.equal(chooseRoomLod(45.01),null)
  assert.equal(chooseRoomLod(NaN),null)
})

test('v009b chunk builder: expected room count and room tris per chunk',()=>{
  setActiveBuildings(structuredClone(v7kit),structuredClone(v7plan))
  setActiveDetails(v9kit,v9plan)
  setActiveInteriors(v9bkit,v9bplan)
  const chunks=Object.keys(v9bplan.chunks).map(Number).sort((x,y)=>x-y)
  assert.equal(chunks.length,16)
  for(const c of chunks){
    const rec=v9bplan.chunks[c]
    const built=buildKitChunk(c)
    assert.ok(built,'chunk '+c+' built')
    assert.equal(built.roomRows,rec.rooms,'chunk '+c+' room count')
    assert.equal(built.interior.points.length,rec.rooms,'chunk '+c+' room points')
    assert.equal(built.cutRows,rec.rooms,'chunk '+c+' cut rows')
    const r0=built.interior.room[0],r1=built.interior.room[1]
    const tris0=Object.values(r0).reduce((a,g)=>a+g.index.count/3,0)
    const tris1=Object.values(r1).reduce((a,g)=>a+g.index.count/3,0)
    assert.equal(tris0,rec.placedLod0,'chunk '+c+' room LOD0 tris')
    assert.equal(tris1,rec.placedLod1,'chunk '+c+' room LOD1 tris')
    assert.deepEqual(Object.keys(r1),['masonry'],'room LOD1 is the masonry shell')
    for(const q of built.interior.points)assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y)&&Number.isFinite(q.z))
    for(const lod of [0,1])for(const [fam,g] of Object.entries(built.interior.room[lod])){
      for(const name of ['position','normal','uv','tone','atlasCell','dataCell','facadeUV','tileCell'])assert.ok(g.getAttribute(name),'room '+fam+' has '+name)
    }
    // every chunk with rooms restores the v009 overlay and the clipped v007 wall
    assert.ok(built.interior.cut[0].glow||built.interior.cut[0].trim,'chunk '+c+' cut overlay')
    assert.ok(built.interior.cut[0].trim.index.count>0,'chunk '+c+' silhouette trim moved out')
    assert.ok(built.interior.wall[0].masonry||built.interior.wall[0].glass,'chunk '+c+' wall cutout')
    assert.ok(built.interior.cutWallTris>0,'chunk '+c+' wall opening cut')
  }
  // without interiors the same chunks keep the full v009 overlay in the main meshes
  setActiveInteriors(null,v9bplan)
  const plain=buildKitChunk(16)
  assert.equal(plain.roomRows,0)
  setActiveInteriors(v9bkit,v9bplan)
  const withRooms=buildKitChunk(16)
  const plainTris=Object.values(plain.lods[0]).reduce((a,g)=>a+g.index.count/3,0)
  const roomTris=Object.values(withRooms.lods[0]).reduce((a,g)=>a+g.index.count/3,0)
  assert.equal(plain.roomRows,0)
  // v009 glow panes left the live front and wait in the restore overlay
  const plainGlow=plain.lods[0].glow.index.count/3
  const liveGlow=withRooms.lods[0].glow.index.count/3
  const cutGlow=withRooms.interior.cut[0].glow.index.count/3
  assert.equal(liveGlow+cutGlow,plainGlow,'glow panes split exactly between front and overlay')
  const plainTrim=plain.lods[0].trim.index.count/3
  const liveTrim=withRooms.lods[0].trim.index.count/3
  const cutTrim=withRooms.interior.cut[0].trim.index.count/3
  assert.ok(cutTrim>0)
  assert.equal(liveTrim+cutTrim,plainTrim,'silhouette trim split exactly between front and overlay')
  // the clipped v007 wall moved tiles into the restore overlay
  const removedWall=(withRooms.interior.wall[0].masonry?.index.count||0)/3+(withRooms.interior.wall[0].glass?.index.count||0)/3
  assert.ok(removedWall>0)
  assert.ok(plainTris!==roomTris||removedWall>0)
})

test('v009b front rule helpers: silhouette boxes and wall polygon subtraction',()=>{
  const row=v9bplan.placements.find(r=>r.blockId==='c16R0'&&r.bayIndex===0)
  const boxes=row.frontCut.v009Silhouettes.boxes
  assert.ok(boxes.length>0)
  const shop=v9kit.variants[row.v009Variant]
  // a counter box in front of the lit card is a silhouette
  const b=boxes[0]
  assert.equal(triInBoxes([b.x0,b.y0,b.o0],[b.x1,b.y0,b.o0],[b.x1,b.y1,b.o0],boxes),true)
  // the shop front uprights at the bay edge are kept
  const w=shop.width
  assert.equal(triInBoxes([-w/2,0.6,0.2],[-w/2+0.1,0.6,0.2],[-w/2+0.1,2.6,0.2],boxes),false)
  // wall opening subtraction: a full-wall quad keeps outside pieces and the opening
  const rect={x0:-1.1,x1:1.1,y0:0.1,y1:2.6}
  const r=subtractRect([[-6,0],[6,0],[6,12],[-6,12]],rect)
  assert.ok(r.inside)
  const area=p=>Math.abs(p.reduce((a,q,i)=>{const n=p[(i+1)%p.length];return a+q[0]*n[1]-n[0]*q[1]},0))/2
  const insideArea=area(r.inside)
  const outArea=r.outside.reduce((a,p)=>a+area(p),0)
  assert.ok(Math.abs(insideArea-2.2*2.5)<1e-6,'opening area 2.2 x 2.5 m')
  assert.ok(Math.abs(insideArea+outArea-144)<0.5,'outside + opening covers the wall quad')
  // a triangle clear of the opening passes through untouched
  const miss=subtractRect([[2,3],[4,3],[4,5]],rect)
  assert.equal(miss.inside,null)
  assert.equal(miss.outside.length,1)
})
