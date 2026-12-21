import test from 'node:test'
import assert from 'node:assert/strict'
import {StoryState} from '../src/campaign/story.js'
import {ChapterManager} from '../src/campaign/chapters.js'
import {MissionManager} from '../src/campaign/missions.js'

const make=()=>{
  const story=new StoryState()
  const chapters=new ChapterManager(story)
  const m=new MissionManager({story,chapters})
  return {story,chapters,m}
}
const active=(m)=>{assert.equal(m.start('TEST-01').ok,true);assert.equal(m.beginActive(),true)}

test('state machine: IDLE -> BRIEFING -> ACTIVE -> SUCCESS -> IDLE',()=>{
  const {story,m}=make()
  assert.equal(m.state,'IDLE')
  assert.equal(m.start('TEST-01').ok,true)
  assert.equal(m.state,'BRIEFING')
  assert.equal(m.start('TEST-01').ok,false,'cannot start while busy')
  assert.equal(m.beginActive(),true)
  assert.equal(m.state,'ACTIVE')
  const res=m.finish({time:30,place:null})
  assert.equal(res.passed,true)
  assert.equal(m.state,'SUCCESS')
  assert.equal(story.has('test.done'),true)
  assert.equal(m.reset(),true)
  assert.equal(m.state,'IDLE')
  const states=m.history.map(h=>h.from+'->'+h.to)
  assert.deepEqual(states.slice(0,5),['IDLE->BRIEFING','BRIEFING->ACTIVE','ACTIVE->SUCCESS','SUCCESS->IDLE'])
})

test('finish slower than target fails, then retry returns to ACTIVE without briefing',()=>{
  const {m}=make()
  active(m)
  const res=m.finish({time:61})
  assert.equal(res.passed,false)
  assert.equal(res.reason,'target_time')
  assert.equal(m.state,'FAILED')
  assert.equal(m.attempts,1)
  assert.equal(m.beginActive(),false,'beginActive is only for BRIEFING')
  assert.equal(m.retry(),true)
  assert.equal(m.state,'ACTIVE')
  assert.equal(m.history.at(-1).reason,'retry')
  const ok=m.finish({time:59.5})
  assert.equal(ok.passed,true)
  assert.equal(m.state,'SUCCESS')
})

test('live fail rule time_over at the target time and checkpoint crossing',()=>{
  const {m}=make()
  m.missions.set('CP-TEST',{id:'CP-TEST',chapter:-1,name:'CP Test',type:'test',canon:false,gameplay:{kind:'trial',targetTime:60},checkpoints:[{id:1,at:100},{id:2,at:300}],failRules:['time_over'],flagsOnSuccess:[],retries:{}})
  assert.equal(m.start('CP-TEST').ok,true)
  m.beginActive()
  let ev=m.checkLive({time:10,distance:99})
  assert.equal(ev.checkpoint,false)
  ev=m.checkLive({time:10,distance:100})
  assert.equal(ev.checkpoint,true)
  assert.equal(m.checkpoint,1)
  ev=m.checkLive({time:10,distance:350})
  assert.equal(ev.checkpoint,true)
  assert.equal(m.checkpoint,2)
  ev=m.checkLive({time:60.1,distance:350})
  assert.equal(ev.failed,true)
  assert.equal(ev.reason,'time_over')
  assert.equal(m.state,'FAILED')
})

test('abandon goes ABANDONED then IDLE and clears the run',()=>{
  const {m}=make()
  active(m)
  assert.equal(m.abandon(),true)
  assert.equal(m.state,'IDLE')
  assert.equal(m.missionId,null)
  const last=m.history.slice(-2).map(h=>h.to)
  assert.deepEqual(last,['ABANDONED','IDLE'])
})

test('skip after three fails: assisted pass, no time, story missions only',()=>{
  const {story,m}=make()
  active(m)
  for(let i=0;i<3;i++){
    m.fail('time_over',{time:61})
    assert.equal(m.state,'FAILED')
    if(i<2)assert.equal(m.retry(),true)
  }
  assert.equal(m.canSkipAfterFails(),true)
  const res=m.skipAfterFails()
  assert.equal(res.passed,true)
  assert.equal(res.assisted,true)
  assert.equal(res.time,null)
  assert.equal(m.state,'SUCCESS')
  assert.equal(story.assisted['TEST-01'],true)
  assert.equal(story.completed.includes('TEST-01'),true)
})

test('race missions and early fails cannot skip; assisted pass needs 3 fails',()=>{
  const {m}=make()
  active(m)
  m.fail('x');m.retry();m.fail('x')
  assert.equal(m.attempts,2)
  assert.equal(m.canSkipAfterFails(),false)
  assert.equal(m.skipAfterFails(),null)
  m.retry()
  m.mission={...m.mission,type:'race'}
  m.fail('x')
  assert.equal(m.attempts,3)
  assert.equal(m.canSkipAfterFails(),false,'race missions cannot skip')
})

test('targetPlace rule for race records',()=>{
  const {story,chapters}=make()
  const m=new MissionManager({story,chapters})
  m.missions.set('R-TEST',{id:'R-TEST',chapter:-1,name:'Race Test',type:'test',canon:false,gameplay:{kind:'race',targetPlace:2},checkpoints:[],failRules:[],flagsOnSuccess:[],retries:{}})
  m.start('R-TEST');m.beginActive()
  assert.equal(m.finish({time:100,place:3}).passed,false)
  assert.equal(m.state,'FAILED')
  m.retry()
  assert.equal(m.finish({time:100,place:2}).passed,true)
  assert.equal(m.state,'SUCCESS')
})

test('canStart refuses locked chapter, non-current mission and non-playable canon mission',()=>{
  const {story,m}=make()
  assert.deepEqual(m.canStart('PR-01'),{ok:true},'PR-01 is playable via the time-trial stand-in')
  assert.deepEqual(m.canStart('L-01'),{ok:false,reason:'mission-not-playable'})
  assert.deepEqual(m.canStart('L-02'),{ok:false,reason:'mission-not-playable'})
  assert.deepEqual(m.canStart('NOPE'),{ok:false,reason:'unknown-mission'})
  assert.equal(m.canStart('TEST-01').ok,true)
  active(m)
  assert.deepEqual(m.canStart('TEST-01'),{ok:false,reason:'mission-busy'})
  m.abandon()
  m.missions.set('L-PLAY',{id:'L-PLAY',chapter:1,name:'Locked',type:'race',gameplay:{kind:'trial'},checkpoints:[],failRules:[]})
  assert.equal(m.canStart('L-PLAY').ok,false)
  story.chapter=1;story.mission='L-01'
  m.missions.set('L-01',{...m.get('L-01'),gameplay:{kind:'trial'}})
  assert.deepEqual(m.canStart('L-01'),{ok:false,reason:'chapter-locked'})
  story.setFlag('prologue_done','test')
  assert.deepEqual(m.canStart('L-01'),{ok:true})
  story.chapter=0
  assert.deepEqual(m.canStart('L-01'),{ok:false,reason:'other-chapter'})
})

test('run snapshot and restore keep state for reload',()=>{
  const {story,chapters}=make()
  const m=new MissionManager({story,chapters})
  active(m)
  m.fail('time_over',{time:65})
  const run=m.runSnapshot('result')
  assert.equal(run.id,'TEST-01')
  assert.equal(run.phase,'result')
  assert.equal(run.state,'FAILED')
  assert.equal(run.result.passed,false)
  const m2=new MissionManager({story:new StoryState(),chapters})
  assert.equal(m2.restoreRun(JSON.parse(JSON.stringify(run))),true)
  assert.equal(m2.state,'FAILED')
  assert.equal(m2.missionId,'TEST-01')
  assert.equal(m2.result.reason,'time_over')
  assert.equal(m2.restoreRun({id:'NOPE',phase:'result'}),false)
})

test('mission registry holds 22 canon missions and TEST-01',()=>{
  const {m}=make()
  assert.equal(m.missions.size,23)
  assert.equal(m.missions.get('IT-06B').canonicalEnding,true)
  assert.equal(m.nextMissionId(),null)
  m.start('TEST-01');m.beginActive()
  assert.equal(m.nextMissionId(),null)
})
