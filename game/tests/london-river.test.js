// London river patches and the v015 Tower Bridge fit: map-driven gap clearing
// in the v007 placement plan, the water/quay builder from map data, the road
// ground cut and the dial/night-lift/atlas-tone metadata. Node-only.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'

globalThis.__stradaMap='london'
const map=await import('../src/maps/london.js')
const route=await import('../src/route.js')
const {fillPlanGap,clearPlanGaps,setActiveBuildings,activeBuildings}=await import('../src/london-buildings.js')
const {districtFixtures}=await import('../src/london-districts.js')
const {roadData}=await import('../src/road.js')
const river=await import('../src/london-river.js')

const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'))
const kit=read('../public/london/v007/building-kit.json')
const rawPlan=read('../public/london/v007/placements.json')
const GAP_IDS=['c19L2','c19L3','c19R2','c19R3','c20L0','c20L1','c20R0','c20R1']
const near=(a,b,eps,msg)=>assert.ok(Math.abs(a-b)<=eps,`${msg||''} ${a} vs ${b} (eps ${eps})`)

function stubCity(){
  const root=new T.Group()
  const groundMat={name:'London surface'},masonry={name:'London masonry'}
  return {root,groundMat,mats:{masonry,trim:{},glass:{},glow:{}},triangles:0,drawables:0,chunks:[]}
}

test('river patch map data: gap 1552-1635, water below the deck, quay ring values',()=>{
  assert.equal(map.riverPatches.length,1)
  const p=map.riverPatches[0]
  assert.equal(p.id,'tower-bridge')
  assert.deepEqual(p.gap,{d0:1552,d1:1635})
  assert.deepEqual(p.water,{d0:1558,d1:1636,level:18.8,bed:16.4,lateral:60})
  assert.deepEqual(p.quay,{edge:9.0,width:0.5,parapet:0.35,bank:0.3})
  // water sits 2-4 m under the road at mid-span and above the wall footing
  const road=route.altitude(1594)
  assert.ok(p.water.level<road-2&&p.water.level>road-4,'water 2-4 m below road')
  assert.ok(p.water.bed<p.water.level,'bed below water')
  assert.ok(p.quay.bank<p.water.level-10,'low bank wall, not a cliff')
  // the two gap blocks at the edges keep the gap aligned with the water span
  assert.ok(p.water.d0>p.gap.d0&&p.water.d0-p.gap.d0<10)
  assert.ok(p.water.d1>=p.gap.d1&&p.water.d1-p.gap.d1<10)
})

test('clearPlanGaps drops the 8 v007 gap blocks on both sides and leaves placements.json untouched',()=>{
  assert.equal(rawPlan.blocks.length,159)
  assert.ok(GAP_IDS.every(id=>rawPlan.blocks.some(b=>b.id===id)),'raw plan keeps gap ids for v009')
  const clone=structuredClone(rawPlan)
  fillPlanGap(kit,clone)
  assert.equal(clone.blocks.length,163)
  clearPlanGaps(clone)
  assert.equal(clone.blocks.length,155)
  const ids=new Set(clone.blocks.map(b=>b.id))
  for(const id of GAP_IDS)assert.equal(ids.has(id),false,'dropped '+id)
  assert.equal(new Set(clone.blocks.map(b=>b.id)).size,clone.blocks.length)
  // rows on both sides stop 1556.652 and resume 1636.902
  for(const side of [-1,1]){
    const row=clone.blocks.filter(b=>b.side===side).sort((a,b)=>a.d0-b.d0)
    const lastBefore=row.filter(b=>b.d0<1552).at(-1)
    const firstAfter=row.find(b=>b.d0>1635)
    near(lastBefore.d1,1556.652,1e-6,'left-side row end '+side)
    near(firstAfter.d0,1636.902,1e-6,'left-side row resume '+side)
    for(let i=1;i<row.length;i++)assert.ok(row[i].d0>=row[i-1].d1,'no overlap '+row[i].id)
    for(const b of row)assert.equal((b.d0+b.d1)/2>=1552&&(b.d0+b.d1)/2<=1635,false,'centre outside gap '+b.id)
  }
  assert.deepEqual(['c19L1','c19R1','c20L2','c20R2'].map(id=>({id,keep:ids.has(id)})),
    [{id:'c19L1',keep:true},{id:'c19R1',keep:true},{id:'c20L2',keep:true},{id:'c20R2',keep:true}])
  // idempotent, and non-building records are never dropped
  clearPlanGaps(clone)
  assert.equal(clone.blocks.length,155)
  const prop={id:'test-prop',kind:'prop',d0:1590,d1:1592,side:1}
  clone.blocks.push(prop)
  clearPlanGaps(clone)
  assert.ok(clone.blocks.includes(prop))
  // data-driven: a custom patch gap drops the blocks centred in it
  const other=structuredClone(rawPlan)
  clearPlanGaps(other,[{gap:{d0:1440,d1:1450}}])
  assert.equal(other.blocks.some(b=>b.id==='c18R0'),false)
  assert.equal(other.blocks.length,158)
  // the file on disk still has its 159 blocks
  assert.equal(read('../public/london/v007/placements.json').blocks.length,159)
})

test('filtered plan drives byChunk and district fixtures; no fixture stands in the gap',()=>{
  const plan=structuredClone(rawPlan)
  fillPlanGap(kit,plan)
  clearPlanGaps(plan)
  setActiveBuildings(kit,plan)
  try{
    const ab=activeBuildings()
    assert.equal(Object.keys(ab.byChunk).length,25)
    assert.deepEqual(ab.byChunk[19].map(b=>b.id).sort(),['c19L0','c19L1','c19R0','c19R1'])
    assert.deepEqual(ab.byChunk[20].map(b=>b.id).sort(),['c20L2','c20L3','c20R2','c20R3'])
    for(const id of GAP_IDS){
      for(const list of Object.values(ab.byChunk))assert.equal(list.some(b=>b.id===id),false,'byChunk has '+id)
    }
    const fx=districtFixtures()
    assert.ok(fx.length>0)
    for(const f of fx)assert.ok(f.d<=1557||f.d>=1636.4,'fixture in the bridge gap at d '+f.d)
  }finally{setActiveBuildings(null)}
})

test('road ground cut: yard ground removed for the water rows, road and apron unchanged',()=>{
  const tris=i=>Object.fromEntries(roadData(i*80).map(d=>[d.name,d.packet.index.length/3]))
  assert.deepEqual(tris(18),{road:480,hill:1440,apron:160})
  assert.deepEqual(tris(19),{road:480,hill:1104,apron:160})
  assert.deepEqual(tris(20),{road:480,hill:1152,apron:160})
  assert.deepEqual(tris(21),{road:480,hill:1440,apron:160})
})

test('river builder: one water mesh on city.groundMat, one merged quay mesh, map-driven patch data',()=>{
  assert.deepEqual(river.RIVER_TONE,[0.20,0.29,0.40])
  assert.equal(river.QUAY_CELL,3)
  const c=stubCity()
  const ctrl=river.buildLondonRiver(c)
  assert.equal(c.river,ctrl)
  assert.equal(river.buildLondonRiver(c),ctrl,'second call reuses the controller')
  assert.equal(ctrl.summary.patches,1)
  assert.equal(ctrl.summary.draws,2)
  assert.deepEqual(ctrl.summary.tris,{water:160,stone:576})
  near(ctrl.summary.waterM2,9360,1e-6)
  assert.equal(c.triangles,736)
  assert.equal(c.drawables,2)
  const e=ctrl.entries[0]
  assert.equal(e.id,'tower-bridge')
  assert.equal(e.group.children.length,2)
  assert.equal(e.water.material,c.groundMat,'water uses the existing ground surface material')
  assert.equal(e.quay.material,c.mats.masonry)
  assert.equal(e.water.userData.family,'river_water')
  assert.equal(e.quay.userData.family,'river_quay')
  // water: flat at map level, 5 columns x 21 rows = 105 verts, 160 tris, no joints texture cell
  const wg=e.water.geometry
  assert.equal(wg.attributes.position.count,105)
  assert.equal(wg.index.count/3,160)
  for(let i=0;i<wg.attributes.position.count;i++)near(wg.attributes.position.getY(i),18.8,1e-4,'water level')
  assert.deepEqual([...new Set(Array.from(wg.attributes.tileCell.array))],[-1])
  const corner=route.roadPoint(1558,-60,0),far=route.roadPoint(1636,60,0)
  const bb=wg.boundingBox
  for(const p of [corner,far]){
    assert.ok(p.x>=bb.min.x-0.02&&p.x<=bb.max.x+0.02,'water x span covers corner')
    assert.ok(p.z>=bb.min.z-0.02&&p.z<=bb.max.z+0.02,'water z span covers corner')
  }
  // quay: stone cell 3, metric facade UVs, legacy tile cell off
  const qg=e.quay.geometry
  near(qg.attributes.uv.getX(0),0.16,1e-6,'quay gloss uv')
  assert.deepEqual([...new Set(Array.from(qg.attributes.atlasCell.array))],[3])
  assert.deepEqual([...new Set(Array.from(qg.attributes.tileCell.array))],[-1])
  for(const ch of [0,1,2]){
    const vals=[...new Set(Array.from(qg.attributes.tone.array).filter((_,i)=>i%3===ch))]
    assert.equal(vals.length,1)
    near(vals[0],river.QUAY_TONE[ch],1e-6,'quay tone '+ch)
  }
  let fmax=0
  for(let i=0;i<qg.attributes.facadeUV.count;i++)fmax=Math.max(fmax,Math.abs(qg.attributes.facadeUV.getY(i)))
  assert.ok(fmax>0.5,'quay walls have metre facade UVs')
  // pass windows: main, mirror 267, probe 640/-280, never shadow
  const vis=()=>e.group.visible
  ctrl.visible(0,1550,30,900);assert.equal(vis(),true)
  ctrl.visible(0,1300,30,200);assert.equal(vis(),false)
  ctrl.visible(0,2400,30,900);assert.equal(vis(),false)
  ctrl.visible(1,1500,267,267);assert.equal(vis(),true)
  ctrl.visible(1,1260,267,267);assert.equal(vis(),false)
  ctrl.visible(2,1300,280,640);assert.equal(vis(),true)
  ctrl.visible(2,1900,280,640);assert.equal(vis(),true)
  ctrl.visible(2,1930,280,640);assert.equal(vis(),false)
  ctrl.visible(3,1594,77,162);assert.equal(vis(),false)
})

test('river builder reads custom patch data and skips invalid or missing materials',()=>{
  const c=stubCity()
  const patches=[{id:'test-lake',water:{d0:100,d1:112,level:19,bed:16,lateral:20},quay:{edge:9,width:0.5,parapet:0.35,bank:0.3}}]
  const ctrl=river.buildLondonRiver(c,patches)
  assert.equal(ctrl.summary.patches,1)
  assert.equal(ctrl.entries[0].id,'test-lake')
  assert.equal(ctrl.entries[0].d0,100)
  assert.equal(ctrl.entries[0].d1,112)
  assert.deepEqual(ctrl.summary.tris,{water:24,stone:120})
  near(ctrl.summary.waterM2,480,1e-6)
  assert.equal(c.triangles,144)
  const bad=stubCity()
  assert.equal(river.buildLondonRiver(bad,[{id:'bad',water:{d0:10,d1:5,level:1,bed:0,lateral:10}}]),null)
  assert.equal(bad.river,undefined)
  assert.equal(river.buildLondonRiver({root:new T.Group()}),null)
})
