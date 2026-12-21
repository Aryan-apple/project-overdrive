import test from 'node:test'
import assert from 'node:assert/strict'
import {StoryState,CANON_FLAGS,NARRATIVE_FLAGS} from '../src/campaign/story.js'
import {ChapterManager} from '../src/campaign/chapters.js'
import {missions,missionMap} from '../src/campaign/data/missions.js'
import {testMission} from '../src/campaign/data/test-mission.js'

test('canon mission table: 22 records in canon order with one branch at IT-05',()=>{
  const ids=missions.map(m=>m.id)
  assert.deepEqual(ids,['PR-01','L-01','L-02','L-03','L-04','L-05','L-06','L-07','L-08',
    'PA-01','PA-02','PA-03','PA-04','PA-05','PA-06','IT-01','IT-02','IT-03','IT-04','IT-05','IT-06A','IT-06B'])
  const choices=missions.filter(m=>m.next&&typeof m.next==='object')
  assert.equal(choices.length,1)
  assert.equal(choices[0].id,'IT-05')
  assert.deepEqual(choices[0].next.choice,['IT-06A','IT-06B'])
  assert.equal(missionMap.get('IT-06B').canonicalEnding,true)
  assert.equal(missionMap.get('L-02').laps,3)
  assert.equal(missionMap.get('L-02').checkpointCount,18)
  assert.equal(missionMap.get('L-02').targetPlace,2)
  assert.deepEqual(missions.filter(m=>m.gameplay!==null).map(m=>m.id),['PR-01'],'only PR-01 has the M2 time-trial stand-in')
  assert.equal(missionMap.get('PR-01').gameplay.standIn,true)
  assert.equal(missionMap.get('PR-01').gameplay.kind,'trial')
  assert.equal(testMission.canon,false)
})

test('story flags: canon and narrative known, unknown rejected, set once',()=>{
  const s=new StoryState()
  for(const f of CANON_FLAGS)assert.equal(s.flags[f],false)
  for(const f of NARRATIVE_FLAGS)assert.equal(s.flags[f],false)
  assert.equal(s.setFlag('nonsense.flag','test'),false)
  assert.equal(s.lastRejected,'nonsense.flag')
  assert.equal(s.setFlag('prologue_done','test'),true)
  assert.equal(s.setFlag('prologue_done','again'),false)
  assert.equal(s.has('prologue_done'),true)
  assert.equal(s.reasonLog.length,1)
})

test('scene flags allowed after registerScene',()=>{
  const s=new StoryState()
  assert.equal(s.setFlag('scene.TEST_INTRO_01.done','x'),false)
  s.registerScene('TEST_INTRO_01')
  assert.equal(s.setFlag('scene.TEST_INTRO_01.done','x'),true)
  assert.equal(s.has('scene.TEST_INTRO_01.done'),true)
})

test('chapters unlock by chapter flag and follow canon order',()=>{
  const s=new StoryState()
  const c=new ChapterManager(s)
  assert.equal(c.canonical().length,4)
  assert.equal(c.isUnlocked(0),true)
  assert.equal(c.isUnlocked(1),false)
  assert.equal(c.isUnlocked(2),false)
  assert.equal(c.isUnlocked(3),false)
  assert.deepEqual(c.missionsOf(1),['L-01','L-02','L-03','L-04','L-05','L-06','L-07','L-08'])
  s.setFlag('prologue_done','test')
  assert.equal(c.isUnlocked(1),true)
  assert.equal(c.isUnlocked(2),false)
  c.onMissionComplete('PR-01')
  assert.equal(s.chapter,1)
  assert.equal(c.current().key,'london')
})

test('PR-01 completion sets prologue_done and moves the current mission to L-01',()=>{
  const s=new StoryState()
  const c=new ChapterManager(s)
  s.completeMission('PR-01')
  c.onMissionComplete('PR-01')
  assert.equal(s.has('prologue_done'),true)
  assert.equal(s.mission,'L-01')
  assert.equal(s.chapter,1)
  assert.deepEqual(s.completed,['PR-01'])
})

test('completing a chapter marks it done and unlocks the next one',()=>{
  const s=new StoryState({chapter:1,mission:'L-01',flags:{prologue_done:true}})
  const c=new ChapterManager(s)
  for(const id of c.missionsOf(1)){
    s.mission=id
    s.completeMission(id)
    c.onMissionComplete(id)
  }
  assert.equal(s.has('london_done'),true)
  assert.equal(s.chapter,2)
  assert.equal(c.isUnlocked(2),true)
  assert.equal(s.mission,'PA-01')
})

test('IT-05 has one branch: ending choice picks IT-06A or IT-06B',()=>{
  const s=new StoryState({chapter:3,mission:'IT-05',flags:{paris_done:true}})
  const c=new ChapterManager(s)
  s.completeMission('IT-05')
  c.onMissionComplete('IT-05')
  assert.equal(s.has('italy_done'),true)
  assert.equal(s.nextMissionId('IT-05'),null,'no ending picked yet')
  assert.equal(s.chooseEnding('A'),true)
  assert.equal(s.ending,'A')
  assert.equal(s.mission,'IT-06A')
  assert.equal(s.nextMissionId('IT-05','B'),'IT-06B')
  assert.equal(s.chooseEnding('B'),false,'ending can only be chosen once')
  assert.equal(s.setFlag('ending_b','never'),true)
})

test('chooseEnding refuses before IT-05 is complete and rejects bad values',()=>{
  const s=new StoryState({chapter:2,mission:'PA-06'})
  assert.equal(s.chooseEnding('B'),false)
  s.restore({chapter:3,mission:'IT-05',completed:['IT-05']})
  assert.equal(s.chooseEnding('C'),false)
  assert.equal(s.chooseEnding('B'),true)
})

test('snapshot and restore keep progress and ignore unknown flags',()=>{
  const s=new StoryState()
  s.completeMission('TEST-01')
  s.recordChoice('node',1)
  const snap=s.snapshot()
  const r=new StoryState().restore(JSON.parse(JSON.stringify(snap)))
  assert.equal(r.has('test.done'),true)
  assert.deepEqual(r.completed,['TEST-01'])
  assert.equal(r.choices.node,1)
  assert.equal(r.restore({flags:{bogus:true,prologue_done:true}}).has('bogus'),false)
  assert.equal(r.has('prologue_done'),true)
})

test('replayList only lists unlocked chapters and completed/current missions',()=>{
  const s=new StoryState({chapter:1,mission:'L-02',flags:{prologue_done:true},completed:['PR-01','L-01']})
  const c=new ChapterManager(s)
  const list=c.replayList()
  assert.deepEqual(list.map(x=>x.id),[0,1])
  assert.deepEqual(list[1].missions,['L-01','L-02'])
})
