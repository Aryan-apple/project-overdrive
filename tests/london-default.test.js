// The default map must stay Passo Sera: no ?map, no global override.
import test from 'node:test'
import assert from 'node:assert/strict'

const maps=await import('../src/maps/index.js')
const route=await import('../src/route.js')
const verge=await import('../src/verge-ground.js')

test('Passo Sera is the default map and its profile is unchanged',()=>{
  assert.equal(maps.MAP_ID,'passo')
  assert.equal(maps.CITY,false)
  assert.equal(route.LENGTH,24000)
  assert.equal(route.STAGE,4000)
  assert.equal(route.finishName,'Punta Stella')
  assert.equal(route.sections.length,6)
  assert.equal(route.tunnels.length,10)
  assert.equal(route.bridges.length,11)
  assert.equal(route.towns.length,10)
  assert.equal(route.creeks.length,2)
  assert.equal(route.forests.length,17)
  assert.equal(verge.cuts.length,33)
  assert.ok(verge.cuts[0]>4.2&&verge.cuts.at(-1)>400)
  // Valley terrain still falls to the lake on the left and rises on the right.
  const left=route.terrainHeight(100,-60)
  const right=route.terrainHeight(100,40)
  assert.ok(left<route.altitude(100),'lake side below the road')
  assert.ok(right>route.altitude(100),'uphill shoulder above the road')
  // creek and tunnel queries still answer in the valley.
  assert.ok(route.creekWidth(4000)>8)
  assert.ok(route.tunnelShade(1560)>0)
  assert.equal(route.chunks,300)
})
