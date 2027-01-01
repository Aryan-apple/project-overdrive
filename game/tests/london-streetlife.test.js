// Verify v009 storefront merging inside buildKitChunk and the v011 Blender
// street-life prop kit (phone booths, post boxes, cafe sets, planters, bollards, bus stops).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setActiveBuildings,setActiveDetails,buildKitChunk} from '../src/london-buildings.js'
import {setActiveStreetlife,buildChunkStreetlife} from '../src/london-streetlife.js'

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
