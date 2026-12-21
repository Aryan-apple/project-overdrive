// Integration test: real Framework + managers + SaveStore with a fake STRADA
// hub and a mock localStorage. No DOM, no Three.js, no driving code.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Framework} from '../src/campaign/framework.js'
import {SAVE_KEY,OLD_PREFS_KEY} from '../src/campaign/save.js'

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

test('full loop: briefing -> intro -> time trial -> pass -> save',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  storage.setItem(OLD_PREFS_KEY,JSON.stringify({music:.25,sfx:.6,imperial:false}))
  storage.writes.length=0 // ignore the test's own setup write
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'story')
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.action('start-test'),true)
  assert.equal(fw.phase,'briefing')
  assert.equal(fw.missions.state,'BRIEFING')
  assert.equal(fw.saveStore.readOldPrefs().music,.25)
  assert.equal(saved(storage).run.phase,'briefing')
  assert.equal(fw.advance(),true) // briefing -> cinematic intro
  assert.equal(fw.phase,'cinematic')
  assert.equal(fw.blocksSim(),true)
  assert.equal(fw.cinematics.state,'playing')
  assert.equal(fw.advance(),true) // line 1 -> line 2
  assert.equal(fw.advance(),false) // end of intro -> gameplay
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(app.state.mode,'trial')
  assert.equal(app.state.racing,true)
  assert.equal(app.campaignMission,true)
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.adapter.campaignMission,true)
  assert.equal(saved(storage).run.phase,'active')
  // Simulate driving and the existing STRADA finish event.
  app.state.started=true
  app.state.started=true
  app.state.timing=32.4
  app.state.d=24000
  assert.equal(fw.onDriveEvent('finish',{}),true,'campaign consumes finish')
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.missions.result.time,32.4)
  assert.equal(fw.blocksSim(),true)
  const data=saved(storage)
  assert.equal(data.flags['test.done'],true)
  assert.deepEqual(data.completed,['TEST-01'])
  assert.equal(data.run.phase,'result')
  assert.equal(data.run.result.passed,true)
  assert.equal(storage.data.get(OLD_PREFS_KEY),JSON.stringify({music:.25,sfx:.6,imperial:false}),'old prefs key untouched')
  assert.equal(storage.writes.every(k=>k===SAVE_KEY),true,'framework only writes the new key')
}))

test('reload after result resumes at the result screen and continue clears the run',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  let app=new FakeApp()
  let fw=new Framework(app,{debug:true})
  fw.start();fw.action('start-test');fw.advance();fw.advance();fw.advance()
  app.state.timing=20
  fw.onDriveEvent('finish',{})
  assert.equal(fw.phase,'result')
  // Reload: new framework, same save, fresh STRADA hub.
  app=new FakeApp()
  fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.missions.missionId,'TEST-01')
  assert.equal(fw.missions.result.time,20)
  assert.equal(fw.blocksSim(),true)
  assert.equal(fw.advance(),true) // result Enter = Continue
  assert.equal(fw.phase,'story')
  assert.equal(fw.missions.state,'IDLE')
  assert.equal(fw.blocksSim(),false)
  assert.equal(app.campaignMission,false)
  const data=saved(storage)
  assert.equal(data.run,null)
  assert.equal(data.flags['test.done'],true)
  assert.deepEqual(data.completed,['TEST-01'])
}))

test('reload during an active mission resumes the time trial at the checkpoint',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  let app=new FakeApp()
  let fw=new Framework(app,{debug:true})
  fw.start();fw.action('start-test');fw.advance();fw.advance();fw.advance()
  assert.equal(fw.phase,'gameplay')
  app.state.mode='drive';app.state.racing=false // pretend the reload lost runtime state
  app=new FakeApp()
  fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(app.state.mode,'trial')
  assert.equal(app.state.racing,true)
  assert.equal(app.campaignMission,true)
  assert.deepEqual(app.restarts.at(-1),{distance:0,mode:'trial'})
  assert.equal(saved(storage).run.phase,'active')
  assert.equal(fw.action('abandon'),true)
  assert.equal(fw.phase,'story')
  assert.equal(saved(storage).run,null)
}))

test('live time-over fail, retry, three fails offer assisted pass',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start();fw.action('start-test');fw.advance();fw.advance();fw.advance()
  for(let i=0;i<3;i++){
    app.state.timing=60.5
    fw.tick(0.016)
    assert.equal(fw.missions.state,'FAILED')
    assert.equal(fw.phase,'result')
    assert.equal(fw.missions.attempts,i+1)
    assert.equal(fw.missions.result.reason,'time_over')
    if(i<2){
      assert.equal(fw.advance(),true) // Enter on FAIL result = Retry
      assert.equal(fw.phase,'gameplay')
      assert.equal(fw.missions.state,'ACTIVE')
      assert.equal(app.state.racing,true)
    }
  }
  assert.equal(fw.missions.canSkipAfterFails(),true)
  assert.equal(fw.action('skip-mission'),true)
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.missions.result.assisted,true)
  assert.equal(fw.missions.result.time,null)
  assert.equal(saved(storage).assisted['TEST-01'],true)
  assert.equal(saved(storage).flags['test.done'],true)
}))

test('finish outside a campaign mission is not consumed (free play finish page stays)',()=>withStorage(mockStorage(),()=>{
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.onDriveEvent('finish',{}),false)
  app.state.mode='trial';app.state.racing=true;app.state.timing=10
  app.restart(0,'trial') // free-play time trial, campaignMission stays false
  assert.equal(app.campaignMission,false)
  assert.equal(fw.onDriveEvent('finish',{}),false,'old STRADA finish page still opens in free play')
}))

test('completing TEST-01 twice does not duplicate completion or reward',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  for(let run=0;run<2;run++){
    assert.equal(fw.action('start-test'),true)
    fw.advance();fw.advance();fw.advance()
    app.state.timing=15
    fw.onDriveEvent('finish',{})
    assert.equal(fw.missions.state,'SUCCESS')
    assert.equal(fw.advance(),true)
    assert.equal(fw.phase,'story')
  }
  const data=saved(storage)
  assert.deepEqual(data.completed,['TEST-01'])
  assert.equal(data.storyMission,undefined)
  assert.equal(data.mission,'PR-01')
  assert.equal(data.flags['test.done'],true)
}))

test('clear-test and reset-save work and never touch the old STRADA key',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  storage.setItem(OLD_PREFS_KEY,'{"sentinel":true}')
  storage.writes.length=0 // ignore the test's own setup write
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start();fw.action('start-test');fw.advance();fw.advance();fw.advance()
  app.state.timing=10;fw.onDriveEvent('finish',{});fw.advance()
  assert.equal(saved(storage).flags['test.done'],true)
  assert.equal(fw.action('clear-test'),true)
  assert.equal(saved(storage).flags['test.done'],undefined)
  assert.deepEqual(saved(storage).completed,[])
  assert.equal(fw.action('reset-save'),true)
  assert.equal(fw.phase,'story')
  assert.equal(storage.data.get(OLD_PREFS_KEY),'{"sentinel":true}')
  assert.equal(storage.writes.every(k=>k===SAVE_KEY),true)
}))

test('restored briefing run shows the briefing again',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  let app=new FakeApp()
  let fw=new Framework(app,{debug:true})
  fw.start();fw.action('start-test')
  app=new FakeApp()
  fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'briefing')
  assert.equal(fw.missions.state,'BRIEFING')
  assert.equal(fw.missions.missionId,'TEST-01')
}))
