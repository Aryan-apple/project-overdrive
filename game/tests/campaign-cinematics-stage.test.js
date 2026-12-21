// M2-T3 tests: shot list cinematics, timed dialogue reveal, drive-and-talk,
// PR-01 canon intro/outro wiring and the skip flag.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Framework} from '../src/campaign/framework.js'
import {StoryState} from '../src/campaign/story.js'
import {CharacterManager} from '../src/campaign/characters.js'
import {DialogueManager,REVEAL_RATE} from '../src/campaign/dialogue.js'
import {CinematicManager,fovFromFocal,dofBlur,normalizeShot} from '../src/campaign/cinematics.js'
import {scenes as pr01,shots as pr01Shots} from '../src/campaign/data/scenes/pr01.js'
import {missionMap} from '../src/campaign/data/missions.js'
import {SAVE_KEY} from '../src/campaign/save.js'

function mockStorage(initial={}){
  const data=new Map(Object.entries(initial))
  const writes=[]
  return {data,writes,getItem(k){return data.has(k)?data.get(k):null},setItem(k,v){writes.push(k);data.set(k,String(v))},removeItem(k){writes.push(k);data.delete(k)}}
}
class FakeApp{
  constructor(){
    this.ready=true;this.campaignMission=false;this.cues=[];this.restarts=[];this.menu={page:''}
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
  try{return fn()}finally{if(had)globalThis.localStorage=old;else delete globalThis.localStorage}
}
const saved=storage=>JSON.parse(storage.data.get(SAVE_KEY))
const startPR01=fw=>{
  assert.equal(fw.action('open-select'),true)
  assert.equal(fw.action('start-mission:PR-01'),true)
  assert.equal(fw.advance(),true) // briefing -> intro cutscene
}
// Run an intro or outro to the end with Enter on each line.
const enterLines=(fw,max=14)=>{let n=0;while(fw.phase==='cinematic'&&n++<max)fw.advance();return n}
const tickFor=(fw,seconds,step=0.05)=>{let t=0;while(t<seconds-1e-9){const d=Math.min(step,seconds-t);fw.tick(d);t+=d}}

test('PR-01 canon scenes and shot list data are wired and marked stand-in',()=>{
  const m=missionMap.get('PR-01')
  assert.equal(m.standIn,true)
  assert.equal(m.gameplay.standIn,true)
  assert.deepEqual(m.scenes,['PR01_INTRO_01'])
  assert.equal(m.outro,'PR01_OUTRO_01')
  assert.equal(m.driveTalk,'PR01_DRIVE_01')
  const intro=pr01.PR01_INTRO_01,outro=pr01.PR01_OUTRO_01,talk=pr01.PR01_DRIVE_01
  assert.equal(intro.context,'cutscene')
  assert.equal(intro.skipFlag,'scene.PR01_INTRO_01.skipped')
  assert.equal(intro.lines.length,4,'intro: two lines each')
  assert.deepEqual(intro.lines.map(l=>l.speaker),['ISABELLA','ELIAS','ISABELLA','ELIAS'])
  assert.equal(intro.shots.length,4)
  assert.equal(outro.lines.length,6)
  assert.equal(outro.lines[4].speaker,null,'action-only line: taxi')
  assert.equal(outro.lines[5].speaker,null,'action-only line: long coat')
  assert.match(outro.lines[5].action,/long coat/)
  assert.equal(outro.shots.length,6)
  assert.equal(talk.context,'drive')
  assert.equal(talk.autoAdvance,true)
  assert.equal(talk.shots,undefined,'drive-and-talk has no shot list')
  // Every shot has position, look-at, focal length, duration, letterbox and dof.
  for(const [id,list] of Object.entries(pr01Shots)){
    assert.ok(list.length>0,id)
    for(const s of list){
      assert.equal(s.position.length,3,id+' position')
      assert.equal(s.lookAt.length,3,id+' lookAt')
      assert.ok(s.focalLength>=20&&s.focalLength<=120,id+' focal')
      assert.ok(s.duration>=3&&s.duration<=8,id+' duration')
      assert.equal(typeof s.letterbox,'boolean',id+' letterbox')
      assert.equal(typeof s.dof.focus,'number',id+' dof')
      assert.equal(typeof s.dof.blurPx,'number',id+' dof blur')
    }
  }
  // Shot list ids are unique across both scenes.
  const ids=[...intro.shots,...outro.shots].map(s=>s.id)
  assert.equal(new Set(ids).size,ids.length)
  // Focus maths helpers.
  assert.ok(Math.abs(fovFromFocal(28)-65.47)<0.1)
  assert.ok(fovFromFocal(50)<fovFromFocal(28),'longer lens = narrower view')
  assert.ok(dofBlur({focus:4,blurPx:6},0)>4,'near focus blurs the backdrop')
  assert.equal(dofBlur({focus:20,blurPx:6},0),0,'far focus keeps the backdrop sharp')
  const n=normalizeShot({position:[1,2,3]},0)
  assert.equal(n.id,'shot-1')
  assert.equal(n.letterbox,true)
  assert.deepEqual(n.props,[])
})

test('cinematic shots play in order over time and finish once',()=>{
  const story=new StoryState();const chars=new CharacterManager()
  const dialogue=new DialogueManager({story,characters:chars})
  for(const id of Object.keys(pr01))story.registerScene(id)
  const cin=new CinematicManager({dialogue,characters:chars,story,scenes:pr01})
  const done=[]
  assert.equal(cin.play('PR01_INTRO_01',{onDone:r=>done.push(r)}),true)
  assert.equal(cin.skippable,true)
  let s=cin.shot()
  assert.equal(s.id,'intro-01-wide');assert.equal(s.index,0);assert.equal(s.count,4);assert.equal(s.letterbox,true)
  assert.ok(s.dof && s.focalLength===28)
  cin.tick(1)
  assert.equal(cin.shot().index,0,'still on shot 1')
  assert.ok(cin.shot().progress>0.2&&cin.shot().progress<0.3,'progress moves')
  const first=cin.view()
  assert.equal(first.speaker,'ISABELLA')
  // Finish shot 1 -> shot 2 and next line.
  cin.tick(3.3)
  s=cin.shot()
  assert.equal(s.index,1);assert.equal(s.id,'intro-02-coupe')
  assert.equal(cin.view().speaker,'ELIAS')
  assert.equal(cin.view().reveal.complete,false,'new line starts its timed reveal')
  assert.equal(done.length,0)
  // Tick through the rest of the shots: lines and shots end together.
  tickFor(cin,15,0.25)
  assert.equal(cin.state,'done')
  assert.equal(done.length,1)
  assert.equal(done[0].id,'PR01_INTRO_01')
  assert.equal(done[0].skipped,false)
  assert.deepEqual(done[0].flags,[])
  assert.equal(story.has('scene.PR01_INTRO_01.done'),true)
  assert.equal(story.has('scene.PR01_INTRO_01.skipped'),false)
  assert.equal(cin.shot(),null)
})

test('skip ends the sequence at once and sets the skip flag once',()=>{
  const story=new StoryState();const chars=new CharacterManager()
  const dialogue=new DialogueManager({story,characters:chars})
  for(const id of Object.keys(pr01))story.registerScene(id)
  const cin=new CinematicManager({dialogue,characters:chars,story,scenes:pr01})
  const done=[]
  cin.play('PR01_OUTRO_01',{onDone:r=>done.push(r)})
  cin.tick(1)
  assert.equal(cin.skip(),true)
  assert.equal(cin.state,'done')
  assert.equal(done.length,1)
  assert.equal(done[0].skipped,true)
  assert.deepEqual(done[0].flags,['scene.PR01_OUTRO_01.skipped'])
  assert.equal(story.has('scene.PR01_OUTRO_01.skipped'),true)
  // Later skip, finish, complete and ticks do nothing and never set the flag again.
  assert.equal(cin.skip(),false)
  assert.equal(cin.finish(false),false)
  assert.equal(cin.complete(),false)
  cin.tick(10)
  assert.equal(done.length,1)
  const skips=story.reasonLog.filter(r=>r.flag==='scene.PR01_OUTRO_01.skipped')
  assert.equal(skips.length,1,'skip flag set once')
  assert.equal(story.has('scene.PR01_OUTRO_01.done'),false,'skip does not fake a normal end')
})

test('timed reveal shows text at the fixed character rate and completes',()=>{
  const story=new StoryState();const chars=new CharacterManager()
  const dlg=new DialogueManager({story,characters:chars})
  for(const id of Object.keys(pr01))story.registerScene(id)
  dlg.open(pr01.PR01_INTRO_01)
  let v=dlg.current()
  assert.equal(v.speaker,'ISABELLA')
  assert.equal(v.text,'I am driving the shot myself.')
  assert.equal(v.visibleText,'')
  assert.equal(v.reveal.total,v.text.length)
  dlg.tick(0.2)
  v=dlg.current()
  assert.equal(v.visibleText.length,Math.floor(0.2*REVEAL_RATE))
  assert.equal(v.reveal.complete,false)
  dlg.tick(2)
  v=dlg.current()
  assert.equal(v.visibleText,v.text)
  assert.equal(v.reveal.complete,true)
  // Text-only: no voice field, action line is separate.
  assert.equal(dlg.current().action,'Isabella stands beside the red coupé. Night. Rain.')
  // Action-only line carries no speaker name.
  dlg.advance();dlg.advance();dlg.advance() // -> line 5? no: intro has 4 lines; open outro instead
  dlg.close()
  dlg.open(pr01.PR01_OUTRO_01)
  for(let i=0;i<4;i++)dlg.advance()
  v=dlg.current()
  assert.equal(v.speaker,null)
  assert.match(v.action,/taxi/)
  assert.equal(v.text,'')
  assert.equal(v.visibleText,'')
  dlg.advance()
  v=dlg.current()
  assert.match(v.action,/long coat/)
  assert.equal(dlg.advance(),false)
  assert.equal(story.has('scene.PR01_OUTRO_01.done'),true)
})

test('framework: locked intro pauses the sim, shots advance, then the race starts',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  assert.equal(fw.phase,'cinematic')
  assert.equal(fw.transitions.mode,'cinematic-lock')
  assert.equal(fw.blocksSim(),true,'sim pauses through the existing still path')
  assert.equal(app.state.racing,false,'race has not started yet')
  assert.equal(fw.cinematics.id,'PR01_INTRO_01')
  assert.equal(fw.cinematics.shot().id,'intro-01-wide')
  // Tick while locked: shot moves, sim state does not.
  tickFor(fw,4.3,0.1)
  assert.equal(fw.phase,'cinematic')
  assert.equal(fw.cinematics.shot().id,'intro-02-coupe')
  assert.equal(app.state.racing,false)
  assert.equal(app.state.mode,'drive')
  assert.equal(fw.missions.state,'BRIEFING')
  assert.equal(saved(storage).run.phase,'briefing')
  // Enter through the rest: when it ends the race starts.
  enterLines(fw)
  assert.equal(fw.phase,'gameplay')
  assert.equal(app.state.mode,'trial')
  assert.equal(app.state.racing,true)
  assert.equal(app.campaignMission,true)
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(fw.transitions.mode,'cinematic-live','drive-and-talk follows the intro')
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.story.has('scene.PR01_INTRO_01.done'),true)
  assert.equal(fw.story.has('scene.PR01_INTRO_01.skipped'),false)
  assert.equal(saved(storage).run.phase,'active')
}))

test('framework: skipping the intro sets the skip flag once and starts the race',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  assert.equal(fw.action('skip-intro'),true)
  assert.equal(fw.phase,'gameplay')
  assert.equal(app.state.mode,'trial')
  assert.equal(app.state.racing,true)
  assert.equal(fw.story.has('scene.PR01_INTRO_01.skipped'),true)
  assert.equal(fw.story.has('scene.PR01_INTRO_01.done'),true)
  assert.equal(fw.action('skip-intro'),false,'second skip ignored')
  const skips=fw.story.reasonLog.filter(r=>r.flag==='scene.PR01_INTRO_01.skipped')
  assert.equal(skips.length,1)
  assert.equal(saved(storage).flags['scene.PR01_INTRO_01.skipped'],true)
  assert.equal(saved(storage).run.phase,'active')
}))

test('drive-and-talk: subtitles advance beside the running sim without pausing it',()=>withStorage(mockStorage(),()=>{
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  enterLines(fw)
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(fw.transitions.mode,'cinematic-live')
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.dialogue.autoAdvance,true)
  let v=fw.dialogue.current()
  assert.equal(v.sceneId,'PR01_DRIVE_01')
  assert.equal(v.context,'drive')
  assert.equal(v.speaker,'ELIAS')
  assert.equal(v.visibleText,'')
  // Reveal advances with sim time; the sim is not paused.
  fw.tick(0.2)
  v=fw.dialogue.current()
  assert.ok(v.visibleText.length>0&&v.visibleText.length<v.text.length)
  // Auto-advance to line 2 after reveal + hold, while the mission stays live.
  tickFor(fw,4.2,0.1)
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.dialogue.current().speaker,'ISABELLA')
  assert.equal(fw.dialogue.current().text,'I see the pool of light.')
  // Another line advances on its own; no key needed.
  tickFor(fw,4.2,0.1)
  assert.equal(fw.dialogue.current().speaker,'ELIAS')
  assert.equal(fw.dialogue.current().text,'Stay off the brakes. Stop in the light.')
  // Run to the end of the scene: back to normal mission mode, sim never paused.
  let guard=0
  while(fw.dialogue.state!=='closed'&&guard++<120)fw.tick(0.1)
  assert.equal(fw.dialogue.state,'closed')
  assert.equal(fw.transitions.mode,'mission')
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(fw.story.has('scene.PR01_DRIVE_01.done'),true)
  assert.equal(/^ERROR/.test(fw.lastSaveNote),false,'no save error')
}))

test('drive-and-talk can be skipped with X and never replays after it was seen',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  enterLines(fw)
  assert.equal(fw.dialogue.state,'open')
  assert.equal(fw.action('skip-talk'),true)
  assert.equal(fw.dialogue.state,'closed')
  assert.equal(fw.transitions.mode,'mission')
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.blocksSim(),false)
  assert.equal(fw.story.has('scene.PR01_DRIVE_01.done'),true)
  assert.equal(saved(storage).flags['scene.PR01_DRIVE_01.done'],true)
  // Finish, continue, replay PR-01: intro plays again, drive-and-talk does not.
  app.state.timing=20
  fw.onDriveEvent('finish',{})
  enterLines(fw)
  assert.equal(fw.phase,'result')
  assert.equal(fw.advance(),true)
  assert.equal(fw.phase,'story')
  fw.action('open-select')
  assert.equal(fw.action('start-mission:PR-01'),true)
  assert.equal(fw.advance(),true)
  enterLines(fw)
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.dialogue.state,'closed','drive-and-talk played only once')
  assert.equal(fw.transitions.mode,'mission')
}))

test('outro: pass plays the canon outro, then the PASS card with unlock and best',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  enterLines(fw)
  app.state.timing=42.5
  assert.equal(fw.onDriveEvent('finish',{}),true)
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.phase,'cinematic','outro cutscene before the result card')
  assert.equal(fw.transitions.mode,'cinematic-lock')
  assert.equal(fw.blocksSim(),true)
  assert.equal(fw.cinematics.id,'PR01_OUTRO_01')
  assert.equal(fw.cinematics.shot().id,'outro-01-bay')
  assert.equal(fw.missions.result.time,42.5)
  assert.equal(saved(storage).run.phase,'result')
  assert.equal(saved(storage).best['PR-01'].time,42.5,'pass recorded at the end of the mission')
  // Lines walk the canon order; last two are action only.
  const seen=[]
  let guard=0
  while(fw.phase==='cinematic'&&guard++<14){
    const v=fw.cinematics.view()
    seen.push(v.speaker||'ACTION')
    if(v.action)assert.ok(v.action.length>0)
    fw.advance()
  }
  assert.deepEqual(seen,['ISABELLA','ISABELLA','ELIAS','ELIAS','ACTION','ACTION'])
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.transitions.mode,'result')
  assert.equal(fw.story.has('scene.PR01_OUTRO_01.done'),true)
  assert.equal(fw.story.has('scene.PR01_OUTRO_01.skipped'),false)
  const data=saved(storage)
  assert.equal(data.flags.prologue_done,true)
  assert.equal(data.flags['scene.PR01_OUTRO_01.done'],true)
  assert.equal(data.best['PR-01'].time,42.5)
  // Continue, open the result as normal.
  assert.equal(fw.advance(),true)
  assert.equal(fw.phase,'story')
}))

test('outro skip sets the skip flag once and shows the PASS card at once',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  enterLines(fw)
  app.state.timing=33
  fw.onDriveEvent('finish',{})
  assert.equal(fw.phase,'cinematic')
  assert.equal(fw.action('skip-intro'),true)
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(fw.story.has('scene.PR01_OUTRO_01.skipped'),true)
  assert.equal(fw.story.has('scene.PR01_OUTRO_01.done'),true)
  assert.equal(fw.action('skip-intro'),false)
  const skips=fw.story.reasonLog.filter(r=>r.flag==='scene.PR01_OUTRO_01.skipped')
  assert.equal(skips.length,1)
  assert.equal(saved(storage).flags['scene.PR01_OUTRO_01.skipped'],true)
  assert.equal(saved(storage).flags.prologue_done,true)
}))

test('fail during drive-and-talk closes the talk and retry resumes at the race',()=>withStorage(mockStorage(),()=>{
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  enterLines(fw)
  assert.equal(fw.dialogue.state,'open')
  app.state.timing=901
  fw.tick(0.016)
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'FAILED')
  assert.equal(fw.dialogue.state,'closed','talk stops on fail')
  assert.equal(fw.transitions.mode,'result')
  assert.equal(fw.advance(),true) // Retry
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.missions.state,'ACTIVE')
  assert.equal(fw.transitions.mode,'mission','retry skips intro and talk')
  assert.equal(app.state.racing,true)
  assert.equal(fw.dialogue.state,'closed')
}))

test('reload during an active PR-01 resumes the race and does not restart a seen talk',()=>withStorage(mockStorage(),()=>{
  const storage=globalThis.localStorage
  let app=new FakeApp()
  let fw=new Framework(app,{debug:true})
  fw.start()
  startPR01(fw)
  enterLines(fw)
  assert.equal(fw.transitions.mode,'cinematic-live')
  app=new FakeApp()
  fw=new Framework(app,{debug:true})
  fw.start()
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.missions.missionId,'PR-01')
  assert.equal(app.state.racing,true)
  assert.equal(app.campaignMission,true)
  assert.equal(fw.transitions.mode,'mission','seen drive-and-talk does not replay after reload')
  assert.equal(fw.dialogue.state,'closed')
  assert.equal(saved(storage).run.phase,'active')
}))
