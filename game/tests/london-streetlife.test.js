// Verify v009 storefront merging inside buildKitChunk and the v011 Blender
// street-life prop kit (phone booths, post boxes, cafe sets, planters, bollards, bus stops).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setActiveBuildings,setActiveDetails,buildKitChunk} from '../src/london-buildings.js'
import {setActiveStreetlife,buildChunkStreetlife,planStreetlifeChunk,streetDistrictAt,streetlifeRowDistrict,STREETLIFE_PROFILES} from '../src/london-streetlife.js'
import {districtFixtures,DISTRICT_LAMPS} from '../src/london-districts.js'
import {districtArchitectureTone,districtToneMaterials} from '../src/london-architecture.js'

const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'))

test('v009 details merge into v007 chunk geometries with zero extra families',()=>{
  const v7kit=read('../public/london/v007/building-kit.json')
  const v7plan=read('../public/london/v007/placements.json')
  const v9kit=read('../public/london/v009/detail-kit.json')
  const v9plan=read('../public/london/v009/placements.json')

  setActiveBuildings(v7kit,v7plan)
  const base=buildKitChunk(20)
  assert.ok(base)
  assert.equal(base.detailRows,0)

  setActiveDetails(v9kit,v9plan)
  const withV9=buildKitChunk(20)
  assert.ok(withV9)
  assert.ok(withV9.detailRows>0,'chunk 20 merges v009 detail rows')
  assert.ok(withV9.tris.lod0>base.tris.lod0,'LOD0 tris include v009 geometry')
  assert.ok(withV9.tris.lod1>base.tris.lod1,'LOD1 tris include v009 geometry')
  assert.deepEqual(Object.keys(withV9.lods[0]).sort(),['glass','glow','masonry','trim'])
})

test('v011 street-life kit loads and builds valid chunk geometries',()=>{
  const slKit=read('../public/london/v011/streetlife-kit.json')
  for(const name of ['phone_booth','post_box','cafe_set','street_planter','london_bollard','bus_stop']){
    assert.ok(slKit.pieces[name]?.lods?.[0]?.tris>0,name+' LOD0')
    assert.ok(slKit.pieces[name]?.lods?.[1]?.tris>0,name+' LOD1')
  }
  setActiveStreetlife(slKit)
  const [l0,l1]=buildChunkStreetlife([],20)
  assert.ok(l0&&l1,'chunk 20 builds LOD0 and LOD1 street-life geometry')
  assert.ok(l0.attributes.aEmit,'has aEmit attribute for warm night glow')
  assert.ok(l0.attributes.aGloss,'has aGloss attribute for wet sheen')
  assert.ok(l0.index.count>l1.index.count,'LOD0 is richer than LOD1')
  // City tunnel chunk stays clear.
  const [t0,t1]=buildChunkStreetlife([],26)
  assert.equal(t0,null)
  assert.equal(t1,null)
})

function activateRollout(){
  const slKit=read('../public/london/v011/streetlife-kit.json')
  setActiveBuildings(read('../public/london/v007/building-kit.json'),read('../public/london/v007/placements.json'))
  setActiveDetails(read('../public/london/v009/detail-kit.json'),read('../public/london/v009/placements.json'))
  setActiveStreetlife(slKit)
  return slKit
}
const countPiece=(chunk,piece)=>planStreetlifeChunk([],chunk).filter(x=>x.piece===piece).length

test('v011 rollout covers every built street chunk and keeps tunnel 26 and seam 41 clear',()=>{
  activateRollout()
  const used=new Set()
  for(let c=0;c<=40;c++){
    if(c===26)continue // City tunnel chunk stays clear.
    const plan=planStreetlifeChunk([],c)
    assert.ok(plan.length>0,'built street chunk '+c+' has street-life placements')
    for(const it of plan){
      used.add(it.piece)
      assert.ok(it.district&&STREETLIFE_PROFILES[it.district],'chunk '+c+' has a district')
    }
  }
  assert.deepEqual([...used].sort(),['bus_stop','cafe_set','london_bollard','phone_booth','post_box','street_planter'])
  for(const c of [26,41]){
    assert.equal(planStreetlifeChunk([],c).length,0,'chunk '+c+' stays clear')
    const [l0,l1]=buildChunkStreetlife([],c)
    assert.equal(l0,null)
    assert.equal(l1,null)
  }
  // One merged LOD0 + LOD1 geometry per active chunk (same draw path as before).
  const [l0,l1]=buildChunkStreetlife([],23)
  assert.ok(l0&&l1)
  assert.ok(l0.index.count>l1.index.count)
})

test('district profiles give distinct street furniture mix and density',()=>{
  activateRollout()
  // Canon joins used by the placement profiles.
  assert.equal(streetDistrictAt(549),'north')
  assert.equal(streetDistrictAt(550),'westminster')
  assert.equal(streetDistrictAt(1100),'south-bank')
  assert.equal(streetDistrictAt(1650),'city')
  assert.equal(streetDistrictAt(2150),'docks')
  assert.equal(streetDistrictAt(2630),'canary')
  assert.equal(streetDistrictAt(2830),'docks')
  assert.equal(streetDistrictAt(2900),'camden')

  // North / Half Light: dense mixed street, benchmark chunk 0 still phone + bollards.
  assert.equal(countPiece(0,'phone_booth'),1)
  assert.equal(countPiece(0,'london_bollard'),10)
  assert.equal(countPiece(2,'bus_stop'),1)

  // Westminster: no phone boxes, rare cafes, wider bollard rhythm, park-edge planters,
  // three transit stops across the civic stretch (including right-side chunk 13).
  assert.equal(countPiece(8,'phone_booth'),0)
  assert.equal(countPiece(8,'street_planter'),2)
  assert.equal(countPiece(8,'london_bollard'),8)
  assert.equal(countPiece(10,'bus_stop'),1)
  assert.equal(countPiece(13,'bus_stop'),1)
  assert.equal(countPiece(13,'post_box'),1)
  assert.equal(STREETLIFE_PROFILES.westminster.bollardSpacing,20)

  // South Bank: warm dense riverside cafes/planters, one phone story stop at 18,
  // post boxes at 16 and 18, bus stop at 17.
  assert.ok(countPiece(16,'cafe_set')>=3)
  assert.ok(countPiece(18,'street_planter')>=4)
  assert.equal(countPiece(18,'phone_booth'),1)
  assert.equal(countPiece(18,'post_box'),1)
  assert.equal(countPiece(17,'bus_stop'),1)

  // Mayfair edge: only City rows on mansion/stucco blocks get the restrained
  // planter language; no cafe set, no phone box, and no Mayfair set/sign.
  assert.equal(streetlifeRowDistrict({district:'city',blockAsset:'mansion_block_brick_5s_v007'},{asset:'mansion_block_brick_5s_v007'}),'mayfair')
  assert.equal(streetlifeRowDistrict({district:'city',blockAsset:'city_office_stone_6s_v007'},{asset:'city_office_stone_6s_v007'}),'city')
  const c20=planStreetlifeChunk([],20)
  assert.ok(c20.some(x=>x.piece==='street_planter'&&x.district==='mayfair'))
  assert.ok(!c20.some(x=>x.piece==='cafe_set'&&x.district==='mayfair'))
  assert.equal(countPiece(20,'phone_booth'),0)

  // City: minimal kerbside (tight bollards only at plain chunk 23), one post box
  // and one bus stop at 22, no cafes, no phones, no entrance planters.
  assert.deepEqual([...new Set(planStreetlifeChunk([],23).map(x=>x.piece))],['london_bollard'])
  assert.equal(countPiece(23,'london_bollard'),14)
  assert.equal(countPiece(22,'bus_stop'),1)
  assert.equal(countPiece(22,'post_box'),1)
  assert.equal(countPiece(22,'phone_booth'),0)
  assert.equal(countPiece(21,'cafe_set'),0)

  // Docklands: sparse industrial street, no cafes/planters/phones, one bus at 29
  // and one post box at 30; chunk 28 is bollards only.
  assert.deepEqual([...new Set(planStreetlifeChunk([],28).map(x=>x.piece))],['london_bollard'])
  assert.equal(countPiece(28,'london_bollard'),6)
  assert.equal(countPiece(29,'bus_stop'),1)
  assert.equal(countPiece(30,'post_box'),1)
  assert.equal(countPiece(29,'phone_booth'),0)
  assert.equal(STREETLIFE_PROFILES.docks.bollardSpacing,26)

  // Canary Wharf: clean formal lobby planters + bus stop at 33, regular bollards,
  // no red phone/post boxes and no pavement cafes.
  assert.ok(countPiece(33,'street_planter')>=3)
  assert.equal(countPiece(33,'bus_stop'),1)
  assert.equal(countPiece(33,'phone_booth'),0)
  assert.equal(countPiece(33,'post_box'),0)
  assert.equal(countPiece(33,'cafe_set'),0)
  assert.ok(countPiece(33,'london_bollard')<countPiece(23,'london_bollard'))

  // Camden return: dense warm cafe/greenery street, phones 36/38, bus stops 36/39.
  assert.ok(countPiece(38,'cafe_set')>=2)
  assert.ok(countPiece(38,'street_planter')>=4)
  assert.equal(countPiece(38,'phone_booth'),1)
  assert.equal(countPiece(39,'bus_stop'),1)
})

test('district fixtures set warm/cool lamp balance and spacing per district',()=>{
  activateRollout()
  const fx=districtFixtures()
  const by=g=>fx.filter(f=>f.group===g)
  assert.ok(by('city').length>0&&by('city').every(f=>f.colour[2]>f.colour[0]),'City fixtures cool white')
  assert.ok(by('canary').length>0&&by('canary').every(f=>f.colour[2]>f.colour[0]),'Canary fixtures cool white')
  assert.ok(by('south-bank').length>0&&by('south-bank').every(f=>f.colour[0]>f.colour[2]),'South Bank warm')
  assert.ok(by('docks').length>0&&by('docks').every(f=>f.colour[0]>f.colour[2]),'Docks dim warm')
  assert.ok(by('mayfair').length>0&&by('mayfair').every(f=>f.colour[0]>f.colour[2]),'Mayfair edge warm cream')
  assert.ok(by('camden').length>0&&by('camden').every(f=>f.colour[0]>f.colour[2]),'Camden warm')
  assert.ok(!fx.some(f=>f.chunk===26),'no district fixtures in the City tunnel')
  assert.ok(DISTRICT_LAMPS['south-bank'].spacing<DISTRICT_LAMPS.city.spacing)
  assert.ok(DISTRICT_LAMPS.city.spacing<DISTRICT_LAMPS.docks.spacing)
  assert.ok(DISTRICT_LAMPS.camden.spacing<DISTRICT_LAMPS.canary.spacing)
  assert.equal(DISTRICT_LAMPS.docks.dim,true)
  assert.equal(DISTRICT_LAMPS.city.dim,false)
})

test('district sign and awning tone reuses existing trim materials only',()=>{
  assert.equal(districtArchitectureTone(0,{}),'north')
  assert.equal(districtArchitectureTone(7,{}),'westminster')
  assert.equal(districtArchitectureTone(14,{}),'south-bank')
  assert.equal(districtArchitectureTone(20,{district:'city',asset:'mansion_block_brick_5s_v007'}),'mayfair')
  assert.equal(districtArchitectureTone(21,{district:'city',asset:'city_office_glass_8s_v007'}),'city')
  assert.equal(districtArchitectureTone(28,{district:'docklands-yard',asset:'docklands_warehouse_brick_v007'}),'docks')
  assert.equal(districtArchitectureTone(33,{district:'canary',asset:'canary_wharf_base_lobby_v007'}),'canary')
  assert.equal(districtArchitectureTone(38,{district:'camden-return',asset:'mansion_block_brick_5s_v007'}),'camden')
  for(const k of ['north','westminster','south-bank','mayfair','city','docks','canary','camden']){
    const pal=districtToneMaterials(k)
    assert.ok(pal.paints.length&&pal.boards.length&&pal.awnings.length&&pal.solids.length&&pal.boardCols.length,k+' palette present')
    for(const m of [...pal.paints,...pal.boardCols,...pal.solids,...pal.awnings.flat()])assert.equal(m.fam,'trim',k+' reuses trim material')
    for(const b of pal.boards)assert.ok(b.bg.fam==='trim'&&b.ink.fam==='trim',k+' board reuses trim material')
  }
  assert.notEqual(districtToneMaterials('city').awnings,districtToneMaterials('camden').awnings)
  assert.notEqual(districtToneMaterials('mayfair').boards,districtToneMaterials('north').boards)
})
