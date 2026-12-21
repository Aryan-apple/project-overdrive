// M2-T4 tests: character manager slots, stand-in figures, glb swap and PR-01
// character placement in cutscenes and drive-and-talk.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Framework} from '../src/campaign/framework.js'
import {CharacterManager,ROLES,loadGlbFile} from '../src/campaign/characters.js'
import {characters as cast} from '../src/campaign/data/characters.js'
import {ANIMATIONS,buildStandIn,figureStats,prepareFigure} from '../src/campaign/standin.js'
import {scenes as pr01} from '../src/campaign/data/scenes/pr01.js'
import {SAVE_KEY} from '../src/campaign/save.js'

function mockStorage(initial={}){
  const data=new Map(Object.entries(initial))
  const writes=[]
  return {data,writes,getItem(k){return data.has(k)?data.get(k):null},setItem(k,v){writes.push(k);data.set(k,String(v))},removeItem(k){writes.push(k);data.delete(k)}}
}
function withStorage(storage,fn){
  const had=Object.prototype.hasOwnProperty.call(globalThis,'localStorage')
  const old=globalThis.localStorage
  globalThis.localStorage=storage
  try{return fn()}finally{if(had)globalThis.localStorage=old;else delete globalThis.localStorage}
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
class FakeStage{
  constructor(){
    this.scene=new T.Scene()
    this.attached=new Set()
    this.calls=[]
    this.hidden=true
    this.live=false
  }
  attachFigure(root){this.attached.add(root);this.scene.add(root);this.calls.push('attach')}
  detachFigure(root){this.attached.delete(root);this.scene.remove(root);this.calls.push('detach')}
  show(){this.hidden=false;this.live=false;this.calls.push('show')}
  showLive(){this.hidden=false;this.live=true;this.calls.push('showLive')}
  hide(){this.hidden=true;this.live=false;this.calls.push('hide')}
  update(shot,dt=0,opts={}){this.lastShot=shot;this.lastMode=opts.live?'live':'cine'}
}
// Fake gltf loader: returns a box scene plus clips with the canon names.
function fakeLoader({clips=ANIMATIONS,fail=false,tris=1}={}){
  return {
    calls:[],
    async loadAsync(url){
      this.calls.push(url)
      if(fail)throw Error('404 Not Found')
      const geo=new T.BoxGeometry(1,1,1)
      const mesh=new T.Mesh(geo,new T.MeshBasicMaterial())
      mesh.name='glbBody'
      const scene=new T.Group();scene.add(mesh)
      const animations=clips.map(name=>new T.AnimationClip(name,1,[
        new T.VectorKeyframeTrack('glbBody.position',[0,1],[0,0,0,0,0.1,0])
      ]))
      return {scene,animations}
    }
  }
}
const mgr=(opts={})=>new CharacterManager(undefined,{autoGlb:false,...opts})
const mkFramework=(opts={})=>{
  const app=new FakeApp()
  const fw=new Framework(app,{debug:true})
  const stage=new FakeStage()
  fw.stage=stage
  fw.characters.attachStage(stage)
  fw.start()
  return {app,fw,stage}
}
const startPR01=fw=>{
  assert.equal(fw.action('open-select'),true)
  assert.equal(fw.action('start-mission:PR-01'),true)
  assert.equal(fw.advance(),true) // briefing -> intro cutscene
}
const enterLines=(fw,max=14)=>{let n=0;while(fw.phase==='cinematic'&&n++<max)fw.advance();return n}
const tickFor=(fw,seconds,step=0.05)=>{let t=0;while(t<seconds-1e-9){const d=Math.min(step,seconds-t);fw.tick(d);t+=d}}

test('stand-in figure: canon cast 11, low-poly human under budget with three loops',()=>{
  assert.equal(cast.length,11)
  const cm=mgr()
  const list=cm.all()
  assert.deepEqual(list.map(c=>c.id),['elias','isabella','nathan','marco','chloe','daniel','sophie','moretti','adrian','lucien','varga'])
  for(const role of ROLES){
    const id=role==='player'?'elias':role==='passenger'?'isabella':'daniel'
    const slot=cm.assign(role,id)
    assert.ok(slot,role)
    assert.equal(slot.source,'stand-in')
    assert.ok(slot.tris>=1800&&slot.tris<=3500,role+' tris about 2-3k: '+slot.tris)
    assert.equal(slot.drawCalls,1,role+' one draw call')
    assert.ok(slot.drawCalls<=6&&slot.tris<=60000,role+' inside budget')
    assert.deepEqual(slot.clips,['Idle_Loop','Walk_Loop','Idle_Talking_Loop'])
    assert.equal(slot.mesh.isSkinnedMesh,true)
    // Head, torso, arms and legs are on the rig.
    const names=slot.bones.map(b=>b.name)
    for(const n of ['hips','torso','head','armL','armR','forearmL','forearmR','legL','legR'])assert.ok(names.includes(n),n)
    // Figures sit on the sharp foreground layer used by the stage.
    slot.root.traverse(o=>{if(o.layers)assert.equal(o.layers.mask,1<<1)})
  }
  assert.equal(cm.stats().slots.filter(s=>!s.sharedFrom).length,3)
  const daniel=buildStandIn(cm.get('daniel'))
  assert.ok(daniel.tris>=1800&&daniel.tris<30000)
  assert.equal(figureStats(daniel.root).drawCalls,1)
  assert.deepEqual(Object.keys(figureStats(daniel.root)).sort(),['drawCalls','tris'])
})

test('character manager: load by canon id, one active slot per role, unknown rejected',()=>{
  const cm=mgr()
  assert.equal(cm.load('elias','player').characterId,'elias')
  assert.equal(cm.load('isabella','passenger').characterId,'isabella')
  assert.equal(cm.load('daniel','speaker').characterId,'daniel')
  assert.equal(cm.slots.size,3)
  assert.equal(cm.slot('player').characterId,'elias')
  assert.equal(cm.slot('passenger').characterId,'isabella')
  assert.equal(cm.slot('speaker').characterId,'daniel')
  // Unknown id or role does nothing.
  assert.equal(cm.assign('player','nobody'),false)
  assert.equal(cm.lastError,'Unknown character: nobody')
  assert.equal(cm.assign('driver','elias'),false)
  assert.equal(cm.slot('player').characterId,'elias')
  // Replacing a slot swaps the character in place, still one slot per role.
  const oldRoot=cm.slot('player').root
  const repl=cm.assign('player','nathan',{position:[2,0,3],facing:1.2})
  assert.equal(repl.characterId,'nathan')
  assert.equal(cm.slots.size,3)
  assert.notEqual(cm.slot('player').root,oldRoot)
  assert.deepEqual(cm.slot('player').position,[2,0,3])
  assert.equal(cm.slot('player').facing,1.2)
  assert.equal(cm.clear('speaker'),true)
  assert.equal(cm.slot('speaker'),null)
  assert.equal(cm.clearAll(),true)
  assert.equal(cm.slots.size,0)
  // Cast registry helpers still work for dialogue.
  assert.equal(cm.label('ELIAS'),'ELIAS')
  assert.equal(cm.accent('ISABELLA'),'#a8323a')
  assert.equal(cm.resolve('Daniel Reyes').id,'daniel')
})

test('place and animation loops: position, facing, idle, walk, talk and mixer update',()=>{
  const cm=mgr()
  const s=cm.assign('player','elias')
  assert.equal(cm.place('player',{position:[-2,0,1.5],facing:1.4,visible:true}),true)
  assert.deepEqual([s.root.position.x,s.root.position.y,s.root.position.z],[-2,0,1.5])
  assert.equal(s.root.rotation.y,1.4)
  assert.equal(s.anim,'Idle_Loop')
  assert.equal(cm.play('player','Walk_Loop'),true)
  assert.equal(s.anim,'Walk_Loop')
  assert.equal(cm.play('player','Idle_Talking_Loop'),true)
  assert.equal(s.anim,'Idle_Talking_Loop')
  assert.equal(cm.play('player','No_Such_Loop'),false)
  assert.equal(s.anim,'Idle_Talking_Loop')
  // The mixer moves a bone over time.
  const arm=s.bones.find(b=>b.name==='armL')
  const q0=arm.quaternion.x
  cm.update(0.4)
  assert.ok(Math.abs(arm.quaternion.x-q0)>0.05,'bone moved by talk loop')
  assert.equal(cm.place('player',{visible:false}),true)
  assert.equal(s.root.visible,false)
  assert.equal(cm.place('nobody',{visible:true}),false)
  // Shared speaker alias follows the owner figure and animation.
  cm.applyScene({id:'t',characters:['elias','isabella']},{speaker:'ELIAS'})
  const owner=cm.slot('player')
  const alias=cm.slot('speaker')
  assert.equal(alias.characterId,'elias')
  assert.equal(alias.sharedFrom,'player')
  assert.equal(alias.root,owner.root,'no duplicate figure for the speaker')
  assert.equal(owner.anim,'Idle_Talking_Loop')
  assert.equal(cm.slot('passenger').anim,'Idle_Loop')
  cm.play('speaker','Walk_Loop')
  assert.equal(owner.anim,'Walk_Loop')
  assert.equal(alias.anim,'Walk_Loop')
})

test('PR-01 scene data cast: canon people per line; drive-and-talk and outro overrides',()=>{
  const cm=mgr()
  const intro=pr01.PR01_INTRO_01
  assert.deepEqual(intro.cast.player.id,'elias')
  assert.deepEqual(intro.cast.passenger.id,'isabella')
  // Line 1 ISABELLA speaks: she is the speaker slot, Elias idles.
  cm.applyScene(intro,{line:intro.lines[0],speaker:intro.lines[0].speaker})
  assert.equal(cm.slot('player').characterId,'elias')
  assert.equal(cm.slot('passenger').characterId,'isabella')
  assert.equal(cm.slot('speaker').characterId,'isabella')
  assert.equal(cm.slot('speaker').sharedFrom,'passenger')
  assert.equal(cm.slot('passenger').anim,'Idle_Talking_Loop')
  assert.equal(cm.slot('player').anim,'Idle_Loop')
  assert.equal(cm.slots.size,3)
  assert.equal(new Set([...cm.slots.values()].map(s=>s.root)).size,2,'two figures only')
  // Line 2 ELIAS speaks: speaker follows the line, no new figure.
  cm.applyScene(intro,{line:intro.lines[1],speaker:intro.lines[1].speaker})
  assert.equal(cm.slot('speaker').characterId,'elias')
  assert.equal(cm.slot('speaker').sharedFrom,'player')
  assert.equal(cm.slot('player').anim,'Idle_Talking_Loop')
  assert.equal(cm.slot('passenger').anim,'Idle_Loop')
  // Drive-and-talk: Isabella drives in the live window; radio Elias is not a figure.
  const talk=pr01.PR01_DRIVE_01
  assert.equal(talk.cast.player.id,'isabella')
  assert.ok(talk.liveShot&&talk.liveShot.position.length===3)
  cm.applyScene(talk,{line:talk.lines[0],speaker:talk.lines[0].speaker})
  assert.equal(cm.slot('player').characterId,'isabella')
  assert.equal(cm.slot('player').anim,'Idle_Loop')
  assert.equal(cm.slot('passenger'),null)
  assert.equal(cm.slot('speaker'),null)
  assert.equal(cm.activeSpeaker,'elias')
  cm.applyScene(talk,{line:talk.lines[1],speaker:talk.lines[1].speaker})
  assert.equal(cm.slot('player').anim,'Idle_Talking_Loop')
  assert.equal(cm.slot('speaker').characterId,'isabella')
  assert.equal(cm.slot('speaker').sharedFrom,'player')
  // Outro: taxi line moves Isabella; last gate line hides her, Elias stays.
  const outro=pr01.PR01_OUTRO_01
  assert.equal(outro.lines[4].cast.passenger.position[0],-4.9)
  assert.equal(outro.lines[5].cast.passenger.visible,false)
  cm.applyScene(outro,{line:outro.lines[4],speaker:null})
  assert.equal(cm.slot('player').characterId,'elias')
  assert.equal(cm.slot('passenger').characterId,'isabella')
  assert.deepEqual(cm.slot('passenger').position,[-4.9,0,2.5])
  assert.equal(cm.slot('passenger').visible,true)
  assert.deepEqual(cm.slot('player').position,[-1.6,0,1.35])
  cm.applyScene(outro,{line:outro.lines[5],speaker:null})
  assert.equal(cm.slot('passenger').visible,false)
  assert.equal(cm.slot('player').visible,true)
  cm.applyScene(outro,{line:null,speaker:null})
  assert.equal(cm.slot('passenger').visible,true,'line override does not stick')
  cm.applyScene(null,{})
  assert.equal(cm.slots.size,0)
})

test('glb swap: replaces stand-in in the same slot, keeps id, position, facing and clip names',async()=>{
  const cm=mgr()
  const fake=fakeLoader()
  const slot=cm.assign('player','elias',{position:[-2,0,1.5],facing:1.4})
  cm.play('player','Walk_Loop')
  const oldRoot=slot.root
  const oldMesh=slot.mesh
  const res=await cm.swap('player','/test/elias.glb',{loader:fake})
  assert.equal(res.ok,true,JSON.stringify(res))
  assert.deepEqual(fake.calls,['/test/elias.glb'])
  assert.equal(res.source,'glb')
  assert.equal(res.id,'elias')
  assert.deepEqual(res.clips,['Idle_Loop','Walk_Loop','Idle_Talking_Loop'])
  assert.equal(res.anim,'Walk_Loop','keeps the current animation name')
  assert.deepEqual(res.position,[-2,0,1.5])
  assert.equal(res.facing,1.4)
  const s=cm.slot('player')
  assert.equal(s.characterId,'elias')
  assert.equal(s.source,'glb')
  assert.equal(s.url,'/test/elias.glb')
  assert.notEqual(s.root,oldRoot)
  assert.equal(s.root.position.x,-2)
  assert.equal(s.root.rotation.y,1.4)
  assert.equal(s.anim,'Walk_Loop')
  assert.equal(cm.slots.size,1,'same slot, no extra role')
  assert.deepEqual(s.clips,['Idle_Loop','Walk_Loop','Idle_Talking_Loop'])
  for(const name of ANIMATIONS)assert.ok(s.actions[name],'action '+name)
  // Swapped figure is on the foreground layer and counted.
  s.root.traverse(o=>{if(o.layers)assert.equal(o.layers.mask,1<<1)})
  assert.equal(s.tris,12)
  assert.equal(s.drawCalls,1)
  // Stand-in geometry is disposed (no mesh left on the old figure).
  assert.notEqual(slot.mesh,oldMesh)
  assert.equal(oldRoot.parent,null)
  // play() on the glb uses the same clip names.
  assert.equal(cm.play('player','Idle_Talking_Loop'),true)
  assert.equal(s.anim,'Idle_Talking_Loop')
})

test('glb missing file: stand-in stays, warning is logged once, never crashes',async()=>{
  const warnings=[]
  const cm=mgr({warn:m=>warnings.push(m)})
  const fake=fakeLoader({fail:true})
  const slot=cm.assign('player','elias',{position:[1,0,2],facing:0.5})
  const root=slot.root
  const res=await cm.swap('player','/models/characters/missing.glb',{loader:fake})
  assert.equal(res.ok,false)
  assert.equal(res.reason,'load-failed')
  assert.equal(res.source,'stand-in')
  assert.equal(cm.slot('player').source,'stand-in')
  assert.equal(cm.slot('player').root,root,'stand-in figure stays in the slot')
  assert.equal(cm.slot('player').characterId,'elias')
  assert.deepEqual(cm.slot('player').position,[1,0,2])
  assert.equal(cm.slot('player').facing,0.5)
  assert.equal(cm.slot('player').anim,'Idle_Loop')
  assert.equal(warnings.length,1)
  assert.match(warnings[0],/character glb missing for elias/i)
  assert.match(warnings[0],/stand-in stays/i)
  // A second miss does not spam warnings; still no throw.
  const res2=await cm.swap('player','/models/characters/missing.glb',{loader:fake})
  assert.equal(res2.ok,false)
  assert.equal(warnings.length,1)
  // No slot: returns a clean failure.
  const res3=await cm.swap('passenger','/x.glb',{loader:fake})
  assert.equal(res3.ok,false)
  assert.equal(res3.reason,'no-slot')
  // loadGlb without a project file also keeps the stand-in and warns.
  const w2=[]
  const cm2=mgr({warn:m=>w2.push(m)})
  cm2.assign('passenger','isabella')
  const res4=await cm2.loadGlb('passenger')
  assert.equal(res4.ok,false)
  assert.equal(res4.reason,'missing')
  assert.equal(cm2.slot('passenger').source,'stand-in')
  assert.match(w2[0],/glb missing for isabella/i)
  assert.equal(typeof loadGlbFile,'function')
})

test('glb without a named clip warns and falls back; project glb urls auto-swap',async()=>{
  const warnings=[]
  const cm=mgr({warn:m=>warnings.push(m)})
  cm.assign('player','elias')
  cm.play('player','Walk_Loop')
  const fake=fakeLoader({clips:['Idle_Loop','Walk_Loop']})
  const res=await cm.swap('player','/test/elias.glb',{loader:fake})
  assert.equal(res.ok,true)
  assert.equal(res.anim,'Walk_Loop','requested clip kept if present')
  // Ask for a clip that the glb does not contain.
  const warnings2=[]
  const cm2=mgr({warn:m=>warnings2.push(m)})
  const s=cm2.assign('player','elias')
  cm2.play('player','Idle_Talking_Loop')
  const fake2=fakeLoader({clips:['Idle_Loop','Walk_Loop']})
  const res2=await cm2.swap('player','/test/elias.glb',{loader:fake2})
  assert.equal(res2.ok,true)
  assert.match(warnings2[0],/no clip Idle_Talking_Loop/)
  assert.equal(cm2.slot('player').anim,'Idle_Loop','falls back to Idle_Loop')
  assert.equal(cm2.slot('player').actions.Walk_Loop!==undefined,true)
  // autoGlb: when a glb url is known for the character, assign loads it at once.
  const fake3=fakeLoader()
  const cm3=new CharacterManager(undefined,{autoGlb:true,glbUrls:{elias:'/assets/elias.glb'},loader:fake3,warn:()=>{}})
  const slot=cm3.assign('player','elias',{position:[0,0,1],facing:2})
  assert.ok(slot.pending,'swap started')
  await slot.pending
  assert.equal(cm3.slot('player').source,'glb')
  assert.equal(cm3.slot('player').root.position.z,1)
  assert.equal(cm3.slot('player').facing,2)
  assert.equal(cm3.slot('player').characterId,'elias')
  // autoGlb with no file: warning once, stand-in stays.
  const w3=[]
  const cm4=mgr({autoGlb:true,warn:m=>w3.push(m)})
  cm4.assign('player','elias')
  cm4.assign('passenger','isabella')
  cm4.assign('speaker','daniel')
  assert.equal(cm4.slot('player').source,'stand-in')
  assert.equal(w3.length,3)
  assert.match(w3[0],/glb missing for elias/)
  assert.match(w3[1],/glb missing for isabella/)
})

test('framework: locked PR-01 intro holds Elias and Isabella figures while the sim is paused',()=>withStorage(mockStorage(),()=>{
  const {app,fw,stage}=mkFramework()
  startPR01(fw)
  assert.equal(fw.phase,'cinematic')
  assert.equal(fw.blocksSim(),true)
  assert.equal(app.state.racing,false)
  // Two stand-in figures attached to the stage, one shared speaker slot.
  assert.equal(fw.characters.slots.size,3)
  assert.equal(stage.attached.size,2)
  const p=fw.characters.slot('player')
  const pass=fw.characters.slot('passenger')
  assert.equal(p.characterId,'elias')
  assert.equal(pass.characterId,'isabella')
  assert.equal(fw.characters.slot('speaker').characterId,'isabella')
  assert.equal(fw.characters.slot('speaker').sharedFrom,'passenger')
  assert.deepEqual(p.position,[-2.1,0,1.4])
  assert.deepEqual(pass.position,[1.2,0,1.5])
  assert.equal(pass.anim,'Idle_Talking_Loop')
  assert.equal(p.anim,'Idle_Loop')
  assert.equal(stage.live,false)
  assert.equal(stage.hidden,false)
  // Line 2 ELIAS speaks: talk moves to Elias, sim is still paused.
  fw.advance()
  assert.equal(fw.cinematics.shot().id,'intro-02-coupe')
  assert.equal(fw.characters.slot('speaker').characterId,'elias')
  assert.equal(fw.characters.slot('speaker').sharedFrom,'player')
  assert.equal(p.anim,'Idle_Talking_Loop')
  assert.equal(pass.anim,'Idle_Loop')
  assert.equal(fw.blocksSim(),true)
  assert.equal(app.state.racing,false)
  // The figure bones animate during the paused cinematic tick.
  const arm=p.bones.find(b=>b.name==='armL')
  const x0=arm.quaternion.x
  tickFor(fw,1.0,0.1)
  assert.ok(Math.abs(arm.quaternion.x-x0)>0.05,'figure animates while sim is paused')
  // Skip clears the figures and starts the race.
  assert.equal(fw.action('skip-intro'),true)
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.blocksSim(),false)
  assert.equal(stage.attached.size,1,'only the drive-and-talk driver figure remains')
  assert.equal(fw.characters.slot('player').characterId,'isabella')
}))

test('framework: drive-and-talk shows Isabella in the live window; skip clears figures',()=>withStorage(mockStorage(),()=>{
  const {app,fw,stage}=mkFramework()
  startPR01(fw)
  enterLines(fw)
  assert.equal(fw.phase,'gameplay')
  assert.equal(fw.transitions.mode,'cinematic-live')
  assert.equal(fw.blocksSim(),false)
  // Live stage window: transparent small canvas, driver slot only.
  assert.equal(stage.live,true)
  assert.equal(stage.hidden,false)
  assert.equal(stage.lastMode,'live')
  assert.equal(stage.lastShot.id,'drive-talk-car')
  assert.equal(stage.attached.size,1)
  const driver=fw.characters.slot('player')
  assert.equal(driver.characterId,'isabella')
  assert.deepEqual(driver.position,[0.55,0,1.35])
  assert.equal(driver.anim,'Idle_Loop','radio line by Elias: driver idles')
  assert.equal(fw.characters.slot('speaker'),null,'radio speaker is not a figure')
  assert.equal(fw.characters.activeSpeaker,'elias')
  // Line 2 ISABELLA speaks: driver talks in the live window, sim keeps running.
  fw.advance()
  assert.equal(fw.dialogue.current().speaker,'ISABELLA')
  assert.equal(fw.characters.slot('speaker').characterId,'isabella')
  assert.equal(fw.characters.slot('speaker').sharedFrom,'player')
  assert.equal(driver.anim,'Idle_Talking_Loop')
  assert.equal(fw.blocksSim(),false)
  assert.equal(app.state.mode,'trial')
  // Skip talk: dialogue closes, live window hides, figures are cleared.
  assert.equal(fw.action('skip-talk'),true)
  assert.equal(fw.dialogue.state,'closed')
  assert.equal(stage.live,false)
  assert.equal(stage.hidden,true)
  assert.equal(stage.attached.size,0)
  assert.equal(fw.characters.slots.size,0)
  assert.equal(fw.transitions.mode,'mission')
  assert.equal(fw.blocksSim(),false)
}))

test('framework: locked outro shows figures, taxi line moves Isabella, gate line hides her',()=>withStorage(mockStorage(),()=>{
  const {app,fw,stage}=mkFramework()
  startPR01(fw)
  enterLines(fw)
  // Let the drive-and-talk finish so it does not run beside the outro.
  let guard=0
  while(fw.dialogue.state!=='closed'&&guard++<120)fw.tick(0.1)
  app.state.timing=41.5
  assert.equal(fw.onDriveEvent('finish',{}),true)
  assert.equal(fw.phase,'cinematic')
  assert.equal(fw.cinematics.id,'PR01_OUTRO_01')
  assert.equal(fw.blocksSim(),true)
  assert.equal(stage.hidden,false)
  assert.equal(stage.live,false)
  assert.equal(stage.attached.size,2)
  const p=fw.characters.slot('player')
  const pass=fw.characters.slot('passenger')
  assert.equal(p.characterId,'elias')
  assert.equal(pass.characterId,'isabella')
  assert.equal(fw.characters.slot('speaker').characterId,'isabella')
  assert.equal(pass.anim,'Idle_Talking_Loop')
  assert.equal(p.anim,'Idle_Loop')
  // Lines 1-4: Enter to the taxi action line (line 5, shot 5).
  for(let i=0;i<4;i++)fw.advance()
  assert.equal(fw.cinematics.shot().id,'outro-05-taxi')
  assert.equal(fw.dialogue.current().speaker,null)
  assert.deepEqual(pass.position,[-4.9,0,2.5],'Isabella moves to the taxi')
  assert.deepEqual(p.position,[-1.6,0,1.35],'Elias stays')
  assert.equal(pass.visible,true)
  // Last line: Isabella hidden (in the taxi), Elias stays on stage.
  fw.advance()
  assert.equal(fw.cinematics.shot().id,'outro-06-gate')
  assert.equal(pass.visible,false)
  assert.equal(p.visible,true)
  // End of outro -> result card, stage hidden, figures cleared.
  fw.advance()
  assert.equal(fw.phase,'result')
  assert.equal(fw.missions.state,'SUCCESS')
  assert.equal(stage.hidden,true)
  assert.equal(stage.attached.size,0)
  assert.equal(fw.characters.slots.size,0)
  assert.equal(fw.blocksSim(),true)
}))

test('glb swap keeps the stage attachment and shared speaker alias in sync',async()=>{
  const {fw,stage}=(()=>{
    const cm=mgr()
    const st=new FakeStage()
    cm.attachStage(st)
    return {fw:{characters:cm},stage:st}
  })()
  const cm=fw.characters
  cm.applyScene(pr01.PR01_INTRO_01,{line:pr01.PR01_INTRO_01.lines[0],speaker:'ISABELLA'})
  assert.equal(stage.attached.size,2)
  const oldPass=cm.slot('passenger').root
  assert.equal(cm.slot('speaker').root,oldPass)
  const res=await cm.swap('speaker','/test/isabella.glb',{loader:fakeLoader()})
  assert.equal(res.ok,true)
  assert.equal(res.source,'glb')
  const pass=cm.slot('passenger')
  const alias=cm.slot('speaker')
  assert.equal(pass.characterId,'isabella')
  assert.equal(pass.source,'glb')
  assert.equal(alias.root,pass.root,'alias follows the swapped glb root')
  assert.equal(alias.source,'glb')
  assert.equal(stage.attached.size,2,'old figure detached, new figure attached once')
  assert.equal(stage.attached.has(pass.root),true)
  assert.equal(stage.attached.has(oldPass),false)
  assert.equal(stage.scene.children.filter(o=>o.userData?.characterId==='isabella').length,1)
  // Swapping a normal slot updates its root in the stage.
  await cm.swap('player','/test/elias.glb',{loader:fakeLoader()})
  assert.equal(cm.slot('player').source,'glb')
  assert.equal(stage.attached.size,2)
  cm.clearAll()
  assert.equal(stage.attached.size,0)
})

test('every canon character builds a stand-in inside the character budget',()=>{
  const cm=mgr()
  let totalTris=0
  for(const c of cm.all()){
    const fig=buildStandIn(c)
    assert.ok(fig.tris>=1800&&fig.tris<=3500,c.id+' tris about 2-3k: '+fig.tris)
    assert.ok(fig.tris<=60000,c.id+' triangles under 60k')
    assert.ok(fig.drawCalls<=6,c.id+' draw calls under 6')
    assert.equal(fig.drawCalls,1)
    assert.deepEqual(fig.animations,ANIMATIONS)
    assert.equal(fig.clips.length,3)
    for(const clip of fig.clips)assert.ok(clip.duration>0&&clip.tracks.length>0,clip.name)
    totalTris+=fig.tris
    fig.dispose()
  }
  // Three named characters in frame stay far below the scene budget.
  assert.ok(totalTris<60000*3,'all 11 stand-ins together are still light')
  const three=cm.stats()
  assert.ok(three.drawCalls<=6*3)
})
