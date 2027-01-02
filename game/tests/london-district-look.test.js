// 2027-02 district look pass: Mayfair edge, City and Canary Wharf surface
// codes, v008 material overrides, coded kerb/pavement ground, Mayfair kerb
// railings/planters and the office lobby overlay. Forces the London pack for
// this test process only; plain Node, no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

globalThis.__stradaMap='london'
const {setActiveBuildings,setActiveDetails,buildKitChunk,activeBuildings,districtSurfaceCode}=await import('../src/london-buildings.js')
const {surfaceCodeForBlock}=await import('../src/london-architecture.js')
const {groundSurfaceCode}=await import('../src/maps/london.js')
const {roadData}=await import('../src/road.js')
const {setActiveStreetlife,planStreetlifeChunk}=await import('../src/london-streetlife.js')
const {planPropsChunk}=await import('../src/london-props.js')
const {DISTRICT_LAMPS}=await import('../src/london-districts.js')

const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'))
const v7kit=read('../public/london/v007/building-kit.json')
const v7plan=read('../public/london/v007/placements.json')
const v9kit=read('../public/london/v009/detail-kit.json')
const v9plan=read('../public/london/v009/placements.json')
const v8man=read('../public/london/v008/manifest.json')
const v4kit=read('../public/london/v004/props-kit.json')
const slkit=read('../public/london/v011/streetlife-kit.json')
const tileIndex={}
for(const [mat,rec] of Object.entries(v8man.materials))tileIndex[mat]=rec.cell

function activateV7(v8=true){
  setActiveBuildings(v7kit,v7plan)
  if(v8)activeBuildings().v008={tileIndex}
  setActiveDetails(v9kit,v9plan)
}

test('district surface codes agree across buildings and architecture modules',()=>{
  const cases=[
    [{district:'city',asset:'mansion_block_stone_6s_v007'},1],
    [{district:'city',asset:'stucco_bay_4s_v007'},1],
    [{district:'city',asset:'city_office_stone_6s_v007'},2],
    [{district:'city',asset:'city_office_glass_8s_v007'},2],
    [{district:'canary',asset:'canary_wharf_base_lobby_v007'},3],
    [{district:'docklands',asset:'canary_wharf_base_lobby_v007'},3],
    [{district:'south-bank',asset:'mansion_block_brick_5s_v007'},0],
    [{district:'camden-return',asset:'mansion_block_brick_5s_v007'},0],
  ]
  for(const [b,code] of cases){
    assert.equal(districtSurfaceCode(b),code)
    assert.equal(surfaceCodeForBlock(0,b),code)
  }
  for(const b of v7plan.blocks)assert.equal(districtSurfaceCode(b),surfaceCodeForBlock(0,b),b.id+' agrees')
})

test('ground material codes cover Mayfair, City and Canary kerbs and pavements',()=>{
  // Defaults stay 0 (pass-through to the old ground shader path).
  assert.equal(groundSurfaceCode(40,6),0)
  assert.equal(groundSurfaceCode(2300,-6),0)
  // Mayfair edge rows: warm flags 1 (|l|<4.585) / kerb 11 beyond it.
  assert.equal(groundSurfaceCode(1810,-4),1)
  assert.equal(groundSurfaceCode(1810,-6.5),11)
  assert.equal(groundSurfaceCode(1810,6.5),12) // right side at 1810 is City office kerb
  // City: granite 2 / kerb 12; Canary: pale plaza 3 / kerb 13.
  assert.equal(groundSurfaceCode(1850,4),2)
  assert.equal(groundSurfaceCode(1850,6.5),12)
  assert.equal(groundSurfaceCode(2700,-4),3)
  assert.equal(groundSurfaceCode(2700,6.5),13)
  // Yard outside the 9 m corridor keeps the default code.
  assert.equal(groundSurfaceCode(1850,16),0)
  assert.equal(groundSurfaceCode(2700,-16),0)

  // Road packets: coded Mayfair/City and Canary hill rows encode uv=(station, code)
  // where base 11/12/13 is the pavement band and +10 (21/22/23) the kerb band
  // (road.js probes groundSurfaceCode at the kerb lat 6.0). Default chunk 41
  // keeps the original small spec coordinate and code 0.
  const hillFor=start=>roadData(start).find(d=>d.name==='hill').packet
  for(const [start,expect] of [[1760,[11,12,21,22]],[2640,[13,23]]]){
    const p=hillFor(start),seen=new Set()
    for(let i=0;i<p.uv.length;i+=2){
      const code=Math.round(p.uv[i+1])
      seen.add(code)
      if(code>0)assert.ok(p.uv[i]>=start&&p.uv[i]<=start+80,'coded ground u is station '+p.uv[i])
    }
    for(const c of expect)assert.ok(seen.has(c),'chunk '+start+' has code '+c)
  }
  const p41=hillFor(3280)
  for(let i=0;i<p41.uv.length;i+=2){
    assert.equal(Math.round(p41.uv[i+1]),0,'chunk 41 stays default ground')
    assert.ok(p41.uv[i]>0&&p41.uv[i]<.25,'chunk 41 keeps small spec u')
  }
})

test('v007 kit and v009 rows carry district codes and v008 masonry tiles',()=>{
  activateV7(true)
  const built=buildKitChunk(22)
  const lod=built.lods[0]
  // All masonry on chunk 22 is v008 (legacy M_Tone_Stone overridden).
  const mTile=lod.masonry.getAttribute('tileCell'),mUv=lod.masonry.getAttribute('uv')
  const mTiles=new Set(),mCodes=new Set()
  for(let i=0;i<mTile.count;i++){mTiles.add(mTile.getX(i));mCodes.add(Math.round(mUv.getY(i)))}
  for(const t of mTiles)assert.ok(t>=0&&t<=5,'masonry uses v008 tile '+t)
  for(const c of [1,2])assert.ok(mCodes.has(c),'masonry has code '+c)
  // Trim keeps legacy tile cells (-1) and Mayfair remaps reds to dark green 25.
  const tTile=lod.trim.getAttribute('tileCell'),tCell=lod.trim.getAttribute('atlasCell'),tUv=lod.trim.getAttribute('uv')
  const trimCells=new Set(),trimCodes=new Set()
  for(let i=0;i<tTile.count;i++){
    assert.equal(tTile.getX(i),-1,'trim stays legacy')
    trimCells.add(tCell.getX(i));trimCodes.add(Math.round(tUv.getY(i)))
  }
  assert.ok(trimCells.has(25),'Mayfair dark green remap present')
  assert.ok(trimCells.has(15),'Mayfair cream remap present')
  for(const c of [1,2])assert.ok(trimCodes.has(c),'trim has code '+c)
  // Glass and glow carry codes; glow tile stays -1; City stone lobby cool
  // pane exists in the glow family with real facade UVs at ground height.
  for(const fam of ['glass','glow']){
    const uv=lod[fam].getAttribute('uv'),tile=lod[fam].getAttribute('tileCell')
    const codes=new Set()
    for(let i=0;i<uv.count;i++){
      codes.add(Math.round(uv.getY(i)))
      if(fam==='glow')assert.equal(tile.getX(i),-1,'glow tile stays legacy')
      else assert.ok(tile.getX(i)>=0&&tile.getX(i)<=5,'glass uses v008 tile')
    }
    for(const c of [1,2])assert.ok(codes.has(c),fam+' has code '+c)
  }
  const gUv=lod.glow.getAttribute('uv'),gF=lod.glow.getAttribute('facadeUV')
  let lobby=0
  for(let i=0;i<gUv.count;i++)if(Math.round(gUv.getY(i))===2&&gF.getY(i)>.5&&gF.getY(i)<3.1)lobby++
  assert.ok(lobby>0,'City office lobby cool panes in glow family')

  // Canary chunk 34: code 3 masonry and glow, v009 rows skipped from the base.
  const can=buildKitChunk(34)
  const cUv=can.lods[0].masonry.getAttribute('uv'),cTile=can.lods[0].masonry.getAttribute('tileCell')
  const cCodes=new Set()
  for(let i=0;i<cUv.count;i++){
    const code=Math.round(cUv.getY(i));cCodes.add(code)
    assert.equal(code,3,'Canary masonry code')
    assert.ok(cTile.getX(i)>=0&&cTile.getX(i)<=5,'Canary masonry v008 tile')
  }
  assert.ok(cCodes.has(3))
  assert.ok(can.detailRows>0,'Canary v009 rows still counted')
})

test('Mayfair edge has kerb railings and planters on its blocks only',()=>{
  activateV7(true)
  setActiveStreetlife(slkit)
  const p22=planPropsChunk([],22,v4kit)
  const rails22=p22.filter(p=>p.piece==='railing'&&p.mayfairRail)
  const mayBlocks=(activeBuildings().byChunk[22]||[]).filter(b=>b.district==='city'&&/^(mansion_block|stucco_bay)/.test(b.asset||''))
  assert.ok(mayBlocks.length>0)
  let expected=0
  for(const b of mayBlocks){
    const span=b.w-3.2
    if(span>3.3)expected+=Math.floor(span/3.143)
  }
  assert.equal(rails22.length,expected,'Mayfair railings on Mayfair rows')
  assert.equal(planPropsChunk([],23,v4kit).filter(p=>p.piece==='railing'&&p.mayfairRail).length,0,'no Mayfair railings on City office chunk 23')

  const sl22=planStreetlifeChunk([],22)
  for(const b of mayBlocks){
    const n=Math.max(1,Math.round(b.w/9.5))
    for(let k=0;k<n;k++){
      const st=b.d0+(k+.5)*b.w/n
      assert.ok(sl22.some(x=>x.piece==='street_planter'&&x.district==='mayfair'&&Math.abs(x.st-st)<1e-6),'kerbside Mayfair planter at '+st.toFixed(2))
    }
  }
  // City office chunk 23 keeps its bollard-only street-life plan.
  const sl23=planStreetlifeChunk([],23)
  assert.deepEqual([...new Set(sl23.map(x=>x.piece))],['london_bollard'])
})

test('district lamps: Mayfair quieter warm cream, City and Canary cool',()=>{
  const m=DISTRICT_LAMPS.mayfair,c=DISTRICT_LAMPS.city,ca=DISTRICT_LAMPS.canary
  assert.ok(m.colour[0]>m.colour[2]&&m.colour[0]-m.colour[2]<80&&m.colour[1]>200,'Mayfair lamp is quieter cream')
  assert.ok(m.strength<=1&&m.spacing>=8.6,'Mayfair lamps quiet and sparse')
  assert.ok(c.colour[2]>c.colour[0]&&ca.colour[2]>ca.colour[0],'City/Canary cool white')
  assert.ok(c.spacing<DISTRICT_LAMPS.docks.spacing&&ca.spacing>DISTRICT_LAMPS.camden.spacing)
})
