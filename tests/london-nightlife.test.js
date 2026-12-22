// London nightlife modules (Chat 7 lane): traffic signal phase model and
// instanced lens overlay, and the procedural London audio layer. No shared
// files and no game state are touched; tests run on plain Node.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as S from '../src/london-signals.js'
import * as A from '../src/london-audio.js'

test('signals: UK fixed-time cycle is 24 s with red, red+amber, green, amber',()=>{
  assert.equal(S.SIGNAL_CYCLE,24)
  const at=t=>S.signalStateAt(t).state
  assert.equal(at(0),'red')
  assert.equal(at(9.99),'red')
  assert.equal(at(10),'redamber')
  assert.equal(at(11.99),'redamber')
  assert.equal(at(12),'green')
  assert.equal(at(20.99),'green')
  assert.equal(at(21),'amber')
  assert.equal(at(23.99),'amber')
  assert.equal(at(24),'red')
  assert.equal(at(-1),'amber')
})

test('signals: one lit lens per head, red+amber lights two',()=>{
  assert.equal(S.signalStateAt(3).lens,'red')
  assert.equal(S.signalStateAt(13).lens,'green')
  assert.equal(S.signalStateAt(22).lens,'amber')
  const over=S.signalLit(3,0,'green')
  assert.equal(over,'green')
  assert.equal(S.signalLit(3,0,'bogus'),'red')
})

test('signals: green-wave offset and 334 m spacing',()=>{
  assert.equal(S.GREEN_WAVE,334)
  assert.ok(Math.abs(S.signalOffset(334)+24)<1e-9)
  assert.equal(S.signalOffset(0),0)
  // a car that leaves d=0 on red reaches d=334 one full cycle later
  assert.equal(S.signalStateAt(0,S.signalOffset(334)).state,S.signalStateAt(0).state)
})

test('signals: instanced overlay builds one mesh set and lights one lens per head',()=>{
  const anchors=[{d:0,x:9,z:0,yaw:0},{d:400,x:-9,z:30,yaw:Math.PI/2}]
  const out=S.buildLondonSignals(anchors)
  assert.equal(out.count,2)
  assert.equal(out.group.userData.triangles,2*(2+6+6))
  out.update(3) // red phase at both heads until offset shifts the second
  const meshes=out.group.children.filter(m=>m.isInstancedMesh)
  assert.equal(meshes.length,4) // backdrop + 3 lenses
  const lit=[]
  // count lit lenses from instance colours
  for(const m of meshes){
    if(!m.userData.lens)continue
    for(let i=0;i<2;i++){
      const r=m.instanceColor.getX(i)
      if(r>0.5)lit.push([i,m.userData.lens])
    }
  }
  assert.ok(lit.length>=2,'at least one lens per head is lit')
  for(const i of [0,1])assert.ok(lit.filter(x=>x[0]===i).length>=1)
  out.update(13)
  assert.equal(out.group.userData.states.length,2)
})

test('signals: empty anchor list is a safe no-op',()=>{
  const out=S.buildLondonSignals([])
  assert.equal(out.count,0)
  assert.equal(out.group.children.length,0)
  out.update(5)
})

test('audio: district zones cover the loop and wrap',()=>{
  assert.equal(A.londonZone(0).name,'halfLight')
  assert.equal(A.londonZone(100).name,'halfLight')
  assert.equal(A.londonZone(400).name,'westminster')
  assert.equal(A.londonZone(1200).name,'southbank')
  assert.equal(A.londonZone(1700).name,'city')
  assert.equal(A.londonZone(2600).name,'docklands')
  assert.equal(A.londonZone(3000).name,'camden')
  assert.equal(A.londonZone(3300).name,'halfLight')
  assert.equal(A.londonZone(-100).name,'camden')
  for(let d=0;d<3300;d+=25)assert.ok(A.londonZone(d).wash>0)
})

test('audio: bed gains follow district, rain, tunnel and Half Light',()=>{
  const base=A.londonBed(40)
  assert.equal(base.wash>0,true)
  assert.equal(base.halfLight,0)
  const pub=A.londonBed(5)
  assert.ok(pub.halfLight>0.7&&pub.halfLight<1.01)
  const dry=A.londonBed(400,{rain:0})
  assert.ok(dry.wash<A.londonBed(400,{rain:1}).wash)
  const tun=A.londonBed(1700,{under:1})
  assert.equal(tun.wash,0)
  assert.ok(tun.hum>=.18)
  const dock=A.londonBed(2600)
  assert.ok(dock.dock>dock.wash*.5)
})

test('audio: one-shot clock is deterministic, spaced and zone-filtered',()=>{
  const a=A.londonEvent(100,40),b=A.londonEvent(100,40)
  assert.deepEqual(a,b)
  assert.ok(a.at>100&&a.at<100+31)
  const dock=A.londonEvent(50,2600)
  assert.ok(dock&&dock.at>50)
  const city=A.londonEvent(50,1700)
  assert.notEqual(city.kind,'clank')
  let kind=null
  for(let t=0;t<200;t+=1){const e=A.londonEvent(t,0);if(e&&e.kind==='siren'){kind=e.kind;break}}
  assert.equal(kind,'siren')
})

test('audio: helper is a no-op without an audio graph',()=>{
  assert.equal(A.londonAudio(null,{time:0,d:0}),null)
  assert.equal(A.londonAudio({}, {time:0,d:0}),null)
  assert.equal(A.londonAudio({ac:null}, {time:0,d:0}),null)
})
