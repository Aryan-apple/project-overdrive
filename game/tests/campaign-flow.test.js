// M2-T2 tests: canon chapter manager, mission select model, PR-01 chain unlock,
// best results, and load of a real M2-T1 version 1 save.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Framework} from '../src/campaign/framework.js'
import {StoryState} from '../src/campaign/story.js'
import {ChapterManager} from '../src/campaign/chapters.js'
import {SAVE_KEY,SAVE_VERSION,SaveStore,migrate,sanitize} from '../src/campaign/save.js'

function mockStorage(initial={}){
  const data=new Map(Object.entries(initial))
  const writes=[]
  return {
    data,writes,
    getItem(k){return data.has(k)?data.get(k):null},
    setItem(k,v){writes.push(k);data.set(k,String(v))},
    removeItem(k){writes.push(k);data.delete(k)}
  }
}
class FakeApp{
  constructor(){
    this.ready=true
    this.campaignMission=false
    this.cues=[]
    this.restarts=[]
    this.menu={page:''}
    this.hud={root:{hidden:false}}
    this.state={mode:'drive',racing:false,competing:false,finished:false,timing:0,d:0,started:false,kmh:0,wrecked:false,place:null,total:null,carId:0}
    this.audio={cue:n=>this.cues.push(n)}
  }
  restart(distance=0,mode=this.state.mode){
    this.restarts.push({distance,mode})
    const s=this.state
    s.mode=mode;s.racing=mode==='trial';s.competing=mode==='race'
    s.finished=false;s.started=false;s.timing=0;s.d=distance;s.kmh=0;s.place=null
  }
  invalidate(){}
  async select(){return true}
}
function withStorage(storage,fn){
  const had=Object.prototype.hasOwnProperty.call(globalThis,'localStorage')
  const old=globalThis.localStorage
  globalThis.localStorage=storage
  try{return fn()}finally{
    if(had)globalThis.localStorage=old
    else delete globalThis.localStorage
  }
}
const saved=storage=>JSON.parse(storage.data.get(SAVE_KEY))
// PR-01 flow helpers: briefing -> intro cutscene (Enter through 4 lines) -> gameplay.
const enterPR01=fw=>{
  assert.equal(fw.advance(),true)
  assert.equal(fw.phase,'cinematic')
  let guard=0
  while(fw.phase==='cinematic'&&guard++<12)fw.advance()
  assert.equal(fw.phase,'gameplay')
}
// Finish -> outro cutscene (Enter through 6 lines) -> result card.
const passPR01=fw=>{
  let guard=0
  assert.equal(fw.phase,'cinematic','outro cutscene plays first')
  while(fw.phase==='cinematic'&&guard++<14)fw.advance()
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
}

// Real M2-T1 save after TEST-01 success + Continue: version 1, no best map.
const M2_T1_V1_SAVE={
  version:1,chapter:0,mission:'PR-01',checkpoint:0,completed:['TEST-01'],ending:null,credits:0,
  assisted:{},cars:{owned:{ashcroft_gt:true},active:'ashcroft_gt',setups:{ashcroft_gt:{paint:3,wheels:1,body:0,engine:1}},presets:{}},
  unlocks:{},flags:{test:{done:true},'test.done':true,'scene.TEST_INTRO_01.seen':true,'scene.TEST_INTRO_01.done':true},
  choices:{},scenes:{},stats:{distance:0,racesWon:0,crashes:0,timePlayed:0},
  settings:{subtitles:true,textScale:100,shake:100,units:'kmh',music:.38,sfx:.8},
  run:null,updatedAt:1797864514000
}
// M2-T1 save taken while the result screen was open (resume path).
const M2_T1_V1_RESULT_RUN={
  ...M2_T1_V1_SAVE,
  completed:['TEST-01'],flags:{'test.done':true,'scene.TEST_INTRO_01.seen':true,'scene.TEST_INTRO_01.done':true},
  run:{id:'TEST-01',phase:'result',state:'SUCCESS',checkpoint:0,attempts:0,result:{passed:true,time:3.87,reason:null,place:null,assisted:false},updatedAt:1797864520000}
}

test('chapter manager: 4 canon chapters, 22 missions in canon order',()=>{
  const story=new StoryState()
  const c=new ChapterManager(story)
  const list=c.list()
  assert.deepEqual(list.map(x=>x.name),['Prologue','London','Paris','Italy'])
  const ids=list.flatMap(x=>x.missions.map(m=>m.id))
  assert.equal(ids.length,22)
  assert.deepEqual(ids,['PR-01','L-01','L-02','L-03','L-04','L-05','L-06','L-07','L-08',
    'PA-01','PA-02','PA-03','PA-04','PA-05','PA-06','IT-01','IT-02','IT-03','IT-04','IT-05','IT-06A','IT-06B'])
  const pr=list[0].missions[0]
  assert.equal(pr.name,'The Last Stunt')
  assert.equal(pr.state,'available')
  assert.equal(pr.playable,true)
  assert.equal(list[0].missions.length,1)
  assert.equal(list[1].missions[0].state,'locked')
  assert.equal(list[1].missions[0].playable,false)
  assert.equal(list[1].unlocked,false)
  assert.equal(list[2].unlocked,false)
  assert.equal(list[3].unlocked,false)
})

test('mission states follow completion, chapter unlock and the IT-05 branch',()=>{
  const story=new StoryState()
  const c=new ChapterManager(story)
  assert.equal(c.missionState('PR-01'),'available')
  assert.equal(c.missionState('L-01'),'locked')
  story.completeMission('PR-01')
  c.onMissionComplete('PR-01')
  assert.equal(c.missionState('PR-01'),'complete')
  assert.equal(c.missionState('L-01'),'available')
  assert.equal(c.missionState('L-02'),'locked')
  assert.equal(c.missionState('PA-01'),'locked')
  // Complete all of London: chapter 2 opens with PA-01 available.
  for(const id of c.missionsOf(1)){story.mission=id;story.completeMission(id);c.onMissionComplete(id)}
  assert.equal(c.missionState('L-08'),'complete')
  assert.equal(c.missionState('L-01'),'complete')
  assert.equal(c.missionState('PA-01'),'available')
  assert.equal(c.missionState('PA-02'),'locked')
  // Complete Paris and Italy up to IT-05: the choice opens both ending rows.
  for(const id of [...c.missionsOf(2),'IT-01','IT-02','IT-03','IT-04']){story.mission=id;story.completeMission(id);c.onMissionComplete(id)}
  assert.equal(c.missionState('IT-05'),'available')
  assert.equal(c.missionState('IT-06A'),'locked')
  assert.equal(c.missionState('IT-06B'),'locked')
  story.completeMission('IT-05')
  c.onMissionComplete('IT-05')
  assert.equal(c.missionState('IT-05'),'complete')
  assert.equal(c.missionState('IT-06A'),'available')
  assert.equal(c.missionState('IT-06B'),'available')
  assert.equal(story.chooseEnding('B'),true)
  assert.equal(story.mission,'IT-06B')
  assert.equal(story.has('ending_b')===false,true,'ending flag is set when the ending mission completes')
  story.completeMission('IT-06B')
  assert.equal(story.has('ending_b'),true)
  assert.equal(c.missionState('IT-06B'),'complete')
})

test('v1 M2-T1 save loads, migrates to v2 and keeps progress fields',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  storage.setItem(SAVE_KEY,JSON.stringify(M2_T1_V1_SAVE))
  const store=new SaveStore()
  const loaded=store.load()
  assert.equal(loaded.version,2)
  assert.equal(loaded.chapter,0)
  assert.equal(loaded.mission,'PR-01')
  assert.equal(loaded.flags['test.done'],true)
  assert.deepEqual(loaded.completed,['TEST-01'])
  assert.equal(loaded.settings.music,.38)
  assert.deepEqual(loaded.best,{})
  // Migration is a pure function and additive.
  const migrated=migrate(M2_T1_V1_SAVE)
  assert.equal(migrated.version,SAVE_VERSION)
  assert.equal(migrated.flags['test.done'],true)
  assert.deepEqual(migrated.completed,['TEST-01'])
  assert.deepEqual(migrated.best,{})
  // Write back persists as v2 and survives reload.
  const res=store.write(loaded)
  assert.equal(res.ok,true)
  const again=new SaveStore().load()
  assert.equal(again.version,2)
  assert.equal(again.flags['test.done'],true)
}))

test('v1 save with best values and old fields is sanitized safely',()=>{
  const out=sanitize(migrate({...M2_T1_V1_SAVE,best:{'PR-01':{time:12.34,at:5},bogus:{time:'x'},'L-01':{time:-1}}}))
  assert.deepEqual(out.best,{'PR-01':{time:12.34,at:5}})
  const out2=sanitize(migrate({...M2_T1_V1_SAVE,best:'junk'}))
  assert.deepEqual(out2.best,{})
})

test('v1 result-run save still resumes at the TEST-01 result screen',()=>withStorage(mockStorage({[SAVE_KEY]:JSON.stringify(M2_T1_V1_RESULT_RUN)}),()=>{
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.missionId,'TEST-01')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.missions.result.time,3.87)
  assert.equal(fw.advance(),true) // Continue
  assert.equal(fw.phase,'story')
  const data=saved(globalThis.localStorage)
  assert.equal(data.version,2)
  assert.equal(data.run,null)
  assert.equal(data.flags['test.done'],true)
  assert.deepEqual(data.completed,['TEST-01'])
}))

test('mission select opens before STRADA menus, blocks the sim, and closes',()=>withStorage(mockStorage(),()=>{
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.action('open-select'),true)
  assert.equal(fw.phase,'select')
  assert.equal(fw.transitions.mode,'menu')
  assert.equal(fw.blocksSim(),true)
  assert.equal(app.campaignMission,false,'free play campaign flag stays off')
  const model=fw.selectModel()
  assert.equal(model.chapters.length,4)
  assert.equal(model.chapters.flatMap(c=>c.missions).length,22)
  const pr=model.chapters[0].missions[0]
  assert.equal(pr.id,'PR-01')
  assert.equal(pr.state,'available')
  assert.equal(pr.canStart,true)
  assert.equal(pr.buttonLabel,'Start')
  assert.equal(pr.bestText,'No best')
  const l01=model.chapters[1].missions[0]
  assert.equal(l01.id,'L-01')
  assert.equal(l01.state,'locked')
  assert.equal(l01.canStart,false)
  assert.equal(l01.buttonLabel,'Locked')
  // Not allowed to start a locked mission.
  assert.equal(fw.action('start-mission:L-01'),false)
  // STRADA menu open blocks opening mission select.
  fw.action('close-select')
  assert.equal(fw.phase,'story')
  assert.equal(fw.transitions.mode,'story')
  app.menu.page='pause'
  assert.equal(fw.action('open-select'),false)
  assert.equal(fw.phase,'story')
}))

test('PR-01 stand-in runs the chain: start -> fail -> retry -> pass -> unlock L-01, best saved',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  fw.action('open-select')
  assert.equal(fw.action('start-mission:PR-01'),true)
  assert.equal(fw.phase,'briefing')
  assert.equal(fw.missions.missionId,'PR-01')
  assert.equal(fw.missions.state,'BRIEFING')
  enterPR01(fw) // PR-01 intro cutscene (shots + canon lines) -> gameplay
  assert.equal(app.state.mode,'trial')
  assert.equal(app.state.racing,true)
  assert.equal(app.campaignMission,true)
  // Drive-and-talk starts beside the running sim (sim not blocked).
  assert.equal(fw.transitions.mode,'cinematic-live')
  assert.equal(fw.dialogue.state,'open')
  assert.equal(fw.blocksSim(),false)
  // Fail: time over (> 900 s target).
  app.state.timing=901
  fw.tick(0.016)
  assert.equal(fw.missions.state,'FAILED')
  assert.equal(fw.missions.result.reason,'time_over')
  assert.equal(fw.phase,'result')
  assert.equal(fw.blocksSim(),true)
  // Retry keeps the mission active without the briefing.
  assert.equal(fw.advance(),true)
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(fw.phase,'gameplay')
  assert.equal(app.state.racing,true)
  // Abandon returns to story and clears the run.
  assert.equal(fw.action('abandon'),true)
  assert.equal(fw.phase,'story')
  assert.equal(saved(storage).run,null)
  // Run again and pass.
  assert.equal(fw.action('open-select'),true)
  assert.equal(fw.action('start-mission:PR-01'),true)
  enterPR01(fw)
  app.state.timing=42.5
  assert.equal(fw.onDriveEvent('finish',{}),true)
  assert.equal(fw.missions.state,'SUCCESS')
  passPR01(fw)
  const data=saved(storage)
  assert.equal(data.flags.prologue_done,true)
  assert.deepEqual(data.completed,['PR-01'])
  assert.equal(data.mission,'L-01')
  assert.equal(data.chapter,1)
  assert.equal(data.best['PR-01'].time,42.5)
  assert.equal(data.run.phase,'result')
  // Continue and check the mission select shows the unlock.
  assert.equal(fw.advance(),true)
  assert.equal(fw.phase,'story')
  fw.action('open-select')
  const model=fw.selectModel()
  const pr=model.chapters[0].missions[0]
  assert.equal(pr.state,'complete')
  assert.equal(pr.canStart,true)
  assert.equal(pr.buttonLabel,'Replay')
  assert.equal(pr.bestText,'Best 42.50 s')
  const london=model.chapters[1]
  assert.equal(london.unlocked,true)
  assert.equal(london.missions[0].id,'L-01')
  assert.equal(london.missions[0].state,'available')
  assert.equal(london.missions[0].playable,false)
  assert.equal(london.missions[0].canStart,false)
  assert.equal(london.missions[0].buttonLabel,'Not built')
  assert.equal(london.missions[1].state,'locked')
  assert.equal(model.chapters[2].unlocked,false)
}))

test('best result only improves and survives reload; replay of PR-01 is allowed',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const play=(time)=>{
    const app=new FakeApp()
    const fw=new Framework(app,{debug:true})
    fw.start()
    fw.action('open-select')
    assert.equal(fw.action('start-mission:PR-01'),true)
    enterPR01(fw)
    app.state.timing=time
    fw.onDriveEvent('finish',{})
    assert.equal(fw.missions.state,'SUCCESS')
    passPR01(fw)
    assert.equal(fw.advance(),true,'Continue closes the result before the next reload')
    return fw
  }
  play(50)
  assert.equal(saved(storage).best['PR-01'].time,50)
  play(60)
  assert.equal(saved(storage).best['PR-01'].time,50,'slower replay keeps the best')
  play(41.25)
  assert.equal(saved(storage).best['PR-01'].time,41.25,'faster replay replaces the best')
  // Reload: progress and best survive.
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'story')
  assert.equal(fw.story.has('prologue_done'),true)
  assert.equal(fw.story.chapter,1)
  assert.equal(fw.story.mission,'L-01')
  assert.deepEqual(fw.story.completed,['PR-01'])
  assert.equal(fw.saveData.best['PR-01'].time,41.25)
  fw.action('open-select')
  const pr=fw.selectModel().chapters[0].missions[0]
  assert.equal(pr.state,'complete')
  assert.equal(pr.bestText,'Best 41.25 s')
  assert.equal(pr.canStart,true)
  // Replay PR-01 from the select screen while the story waits at L-01.
  assert.equal(fw.action('start-mission:PR-01'),true)
  assert.equal(fw.phase,'briefing')
  assert.equal(fw.missions.missionId,'PR-01')
}))

test('abandon from the briefing returns to story and clears the run',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  fw.action('open-select')
  fw.action('start-mission:PR-01')
  assert.equal(saved(storage).run.phase,'briefing')
  assert.equal(fw.action('abandon'),true)
  assert.equal(fw.phase,'story')
  assert.equal(fw.missions.state,'IDLE')
  assert.equal(saved(storage).run,null)
  assert.equal(app.campaignMission,false)
}))

test('reset-save clears best results and unfreezes the campaign',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  fw.action('open-select');fw.action('start-mission:PR-01');enterPR01(fw)
  app.state.timing=30;fw.onDriveEvent('finish',{});passPR01(fw);fw.advance()
  assert.equal(saved(storage).best['PR-01'].time,30)
  assert.equal(fw.action('reset-save'),true)
  const data=saved(storage)
  assert.equal(data.chapter,0)
  assert.equal(data.mission,'PR-01')
  assert.deepEqual(data.completed,[])
  assert.deepEqual(data.best,{})
  assert.equal(fw.selectModel().chapters[0].missions[0].state,'available')
}))
