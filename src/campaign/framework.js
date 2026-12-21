// Framework spine for Project Overdrive Milestone 2.
// Wires the pure campaign managers to the STRADA hub through StradaAdapter.
// Owns the story flow: story -> briefing -> cinematic -> gameplay -> result.
import {StoryState} from './story.js'
import {ChapterManager} from './chapters.js'
import {CharacterManager} from './characters.js'
import {DialogueManager} from './dialogue.js'
import {CinematicManager} from './cinematics.js'
import {TransitionsManager} from './transitions.js'
import {MissionManager} from './missions.js'
import {SaveStore,defaultSave,SAVE_VERSION} from './save.js'
import {StradaAdapter} from './adapter.js'
import {CampaignInput} from './input.js'
import {DebugOverlay} from './debug-overlay.js'
import {scenes as testScenes} from './data/scenes/test.js'
import {scenes as pr01Scenes} from './data/scenes/pr01.js'
import {missionMap as canonMissions} from './data/missions.js'
import {testMission} from './data/test-mission.js'
import {createStage} from './stage.js'

const fmtTime=t=>t==null||!Number.isFinite(t)?'—':t.toFixed(2)+' s'
const clock=()=>new Date().toISOString().slice(11,19)

export class Framework{
  constructor(app,{debug=false,openDebug=false}={}){
    this.app=app
    this.debugEnabled=!!debug
    this.ready=false
    this.saveStore=new SaveStore()
    this.fresh=!this.saveStore.loadedRaw
    this.saveData=this.saveStore.load()
    if(this.fresh)this.saveData.settings=this.saveStore.seedSettings(this.saveData.settings)
    this.scenes={...testScenes,...pr01Scenes}
    this.story=new StoryState()
    for(const id of Object.keys(this.scenes))this.story.registerScene(id)
    this.story.restore({
      flags:this.saveData.flags,chapter:this.saveData.chapter,mission:this.saveData.mission,
      completed:this.saveData.completed,assisted:this.saveData.assisted,
      ending:this.saveData.ending,choices:this.saveData.choices
    })
    this.chapters=new ChapterManager(this.story)
    this.characters=new CharacterManager()
    this.dialogue=new DialogueManager({story:this.story,characters:this.characters})
    this.cinematics=new CinematicManager({dialogue:this.dialogue,characters:this.characters,story:this.story,scenes:this.scenes})
    this.transitions=new TransitionsManager({onChange:()=>this.invalidate()})
    const missions=new Map([...canonMissions,['TEST-01',testMission]])
    this.missions=new MissionManager({
      story:this.story,chapters:this.chapters,missions,
      onEvent:(type,data)=>this.onMissionEvent(type,data)
    })
    this.adapter=new StradaAdapter(app)
    this.adapter.setCampaign(this)
    this.stage=this.adapter.stageEl?createStage(this.adapter.stageEl):null
    this.characters.attachStage(this.stage)
    this.input=new CampaignInput(this)
    this.overlay=new DebugOverlay(this,{enabled:this.debugEnabled,open:this.debugEnabled&&!!openDebug})
    this.phase='story' // story | briefing | cinematic | gameplay | result
    this.lastSaveNote=''
    this.started=false
  }
  // Called by main.js after STRADA is ready.
  start(){
    this.ready=true
    this.started=true
    const run=this.saveData.run
    if(run&&this.missions.restoreRun(run)){
      if(run.phase==='result'){
        this.phase='result'
        this.transitions.enter('result','resume:result')
        this.adapter.setCampaignMission(true)
      }else if(run.phase==='active'){
        this.phase='gameplay'
        this.transitions.enter('mission','resume:active')
        this.adapter.setCampaignMission(true)
        if(this.missions.state==='BRIEFING')this.missions.beginActive()
        this.adapter.startTrial({distance:this.checkpointDistance()})
        this.maybeDriveTalk()
      }else{
        this.phase='briefing'
        this.transitions.enter('story','resume:briefing')
      }
    }else{
      this.phase='story'
      this.transitions.enter('story','boot')
    }
    if(this.fresh)this.saveNow()
    this.render()
  }
  get mission(){return this.missions.mission}
  get result(){return this.missions.result}
  blocksSim(){return this.transitions.blocksSim()}
  consumesKeys(){
    return this.phase==='select'||this.phase==='briefing'||this.phase==='cinematic'||this.phase==='result'||this.dialogue.state!=='closed'
  }
  scrollSelect(dir){return this.adapter?.scrollSelect?.(dir)??false}
  checkpointDistance(){
    const m=this.missions.mission
    if(!m)return 0
    const cp=m.checkpoints?.[Math.max(0,this.missions.checkpoint-1)]
    return cp?cp.at:(m.gameplay?.startDistance??0)
  }
  invalidate(){this.overlay.render(true)}
  onMissionEvent(type,data){
    if(type==='transition')this.invalidate()
  }
  // Main.js forwards every Drive event here. Returns true if the campaign
  // consumed it (finish during a campaign mission -> old finish page hidden).
  onDriveEvent(type,data){
    if(!this.ready)return false
    if(type==='finish'){
      if(this.phase!=='gameplay'||!this.adapter.campaignMission)return false
      const st=this.adapter.driveState()
      const time=st.timing||0
      let res=null
      try{res=this.missions.finish({time,place:st.competing?st.place:null})}catch(e){this.noteError(e);return true}
      if(this.missions.state==='SUCCESS')this.onSuccess()
      else if(this.missions.state==='FAILED')this.onFailed()
      return true
    }
    if(type==='impact'&&data?.critical&&this.phase==='gameplay'){
      const ev=this.missions.checkLive({time:this.adapter.driveState().timing,distance:this.adapter.driveState().d,disabled:true})
      if(ev.failed)this.onFailed()
    }
    return false
  }
  tick(dt=0){
    if(!this.ready)return
    this.characters.update(dt)
    if(this.phase==='cinematic'&&this.cinematics.state==='playing'){
      this.cinematics.tick(dt)
      if(this.phase==='cinematic'){
        this.syncCharacters()
        const shot=this.cinematics.shot()
        if(shot&&this.stage){this.stage.show();this.stage.update(shot,dt)}
        this.render()
      }
    }else if(this.phase==='gameplay'&&this.dialogue.state!=='closed'&&this.transitions.mode==='cinematic-live'){
      // Drive-and-talk: subtitles advance beside the running sim.
      this.dialogue.tick(dt)
      if(this.phase==='gameplay'&&this.dialogue.state!=='closed'){
        this.syncCharacters()
        const live=this.dialogue.scene?.liveShot
        if(live&&this.stage){this.stage.showLive();this.stage.update(live,dt,{live:true})}
        this.render()
      }
    }
    if(this.phase==='gameplay'&&this.missions.state==='ACTIVE'){
      const st=this.adapter.driveState()
      const ev=this.missions.checkLive({time:st.timing,distance:st.d,disabled:false})
      if(ev.checkpoint){this.saveRun('active');this.saveNow();this.render()}
      if(ev.failed)this.onFailed()
    }
    if(this.debugEnabled)this.overlay.render(false)
  }
  // --- flow ------------------------------------------------------------
  startMission(id){
    const res=this.missions.start(id)
    if(!res.ok){this.lastSaveNote='start refused: '+res.reason;this.render();return false}
    this.phase='briefing'
    this.transitions.enter('story','briefing')
    this.saveRun('briefing');this.saveNow()
    this.adapter.cue('confirm')
    this.render()
    return true
  }
  beginFromBriefing(){
    if(this.phase!=='briefing')return false
    const sceneId=this.missions.mission?.scenes?.[0]
    if(sceneId&&this.scenes[sceneId]){
      this.phase='cinematic'
      this.transitions.enter('cinematic-lock','intro')
      this.saveRun('briefing');this.saveNow()
      const played=this.cinematics.play(sceneId,{onDone:res=>this.onIntroDone(res)})
      if(!played)this.onIntroDone({id:sceneId,skipped:false})
    }else{
      this.onIntroDone({id:null,skipped:false})
    }
    this.render()
    return true
  }
  applySceneDone(res,label){
    if(!res)return
    if(res.skipped)this.lastSaveNote=label+' skipped'
    const scene=this.scenes[res.id]
    if(scene){
      if(scene.seenFlag)this.story.setFlag(scene.seenFlag,'scene:'+scene.id)
      if(scene.doneFlag)this.story.setFlag(scene.doneFlag,'scene:'+scene.id)
    }
  }
  onIntroDone(res){
    this.applySceneDone(res,'intro')
    this.cinematics.reset()
    this.stage?.hide()
    this.startGameplay({distance:0})
  }
  // Outro cutscene after a pass; when it ends the PASS result card shows.
  onOutroDone(res){
    this.applySceneDone(res,'outro')
    this.cinematics.reset()
    this.stage?.hide()
    this.phase='result'
    this.transitions.enter('result','outro-done')
    this.saveNow()
    this.render()
  }  startGameplay({distance=0}={}){
    this.phase='gameplay'
    this.transitions.enter('mission','gameplay')
    this.adapter.startTrial({distance})
    if(this.missions.state==='BRIEFING')this.missions.beginActive()
    this.saveRun('active');this.saveNow()
    this.adapter.cue('confirm')
    this.maybeDriveTalk()
    this.render()
  }
  // Drive-and-talk: a radio scene that runs beside the sim (cinematic-live,
  // blocksSim false). It never starts twice (seen flag).
  maybeDriveTalk(){
    if(this.phase!=='gameplay')return false
    const id=this.missions.mission?.driveTalk
    if(!id)return false
    const scene=this.scenes[id]
    if(!scene||(scene.seenFlag&&this.story.has(scene.seenFlag)))return false
    if(this.dialogue.state!=='closed')return false
    this.transitions.enter('cinematic-live','drive-talk')
    this.dialogue.open(scene,{autoAdvance:scene.autoAdvance===true,onDone:res=>this.onDriveTalkDone(res)})
    this.saveNow() // seen flag persists, so a reload does not replay the talk
    return true
  }
  onDriveTalkDone(res){
    if(this.phase==='gameplay'&&this.transitions.mode==='cinematic-live'){
      this.transitions.enter('mission','drive-talk-done')
      this.saveNow()
      this.render()
    }
  }
  onSuccess(){
    const r=this.missions.result
    // Best result per mission: unassisted finishes only, lower time wins.
    if(r.passed&&!r.assisted&&Number.isFinite(r.time)&&r.time>0){
      const id=this.missions.missionId
      const prev=this.saveData.best?.[id]
      if(!prev||r.time<prev.time){
        this.saveData.best={...(this.saveData.best||{}),[id]:{time:+r.time.toFixed(3),at:Date.now()}}
      }
    }
    this.endDriveTalk()
    this.saveRun('result');this.saveNow()
    const outroId=this.missions.mission?.outro
    const outro=outroId?this.scenes[outroId]:null
    if(outro){
      // Outro cutscene first (sim blocked), then the PASS result card.
      this.phase='cinematic'
      this.transitions.enter('cinematic-lock','outro')
      this.adapter.cue('confirm')
      const played=this.cinematics.play(outroId,{onDone:res=>this.onOutroDone(res)})
      if(!played)this.onOutroDone({id:outroId,skipped:false})
      this.render()
      return
    }
    this.phase='result'
    this.transitions.enter('result','success')
    this.adapter.cue('confirm')
    this.render()
  }
  onFailed(){
    this.endDriveTalk()
    this.phase='result'
    this.transitions.enter('result','fail')
    this.saveRun('result');this.saveNow()
    this.adapter.cue('back')
    this.render()
  }
  endDriveTalk(){
    if(this.dialogue.state!=='closed')this.dialogue.cancel()
  }
  advance(){
    if(this.phase==='briefing')return this.action('begin')
    if(this.phase==='cinematic'){
      const v=this.cinematics.view()
      if(v?.isChoice)return false
      const ok=this.cinematics.advance()
      this.render()
      return ok
    }
    if(this.phase==='result'){
      if(this.missions.state==='SUCCESS')return this.action('continue')
      if(this.missions.state==='FAILED')return this.action('retry')
      return false
    }
    if(this.phase==='gameplay'&&this.dialogue.state!=='closed'){
      if(this.dialogue.state==='choice')return false
      const ok=this.dialogue.advance()
      this.render()
      return ok
    }
    return false
  }
  choose(index){
    if(this.phase==='cinematic'&&this.cinematics.state==='playing'){
      const ok=this.cinematics.choose(index)
      this.render()
      return ok
    }
    if(this.phase==='gameplay'&&this.dialogue.state==='choice'){
      const ok=this.dialogue.choose(index)
      this.render()
      return ok
    }
    return false
  }
  action(name){
    const m=this.missions
    this.adapter.cue('tap')
    if(name==='toggle-debug'){
      const open=this.overlay.toggle()
      this.render()
      this.lastSaveNote=open?'debug overlay open':'debug overlay closed'
      this.overlay.render(true)
      return true
    }
    if(name==='open-select'){
      if((this.phase!=='story'&&this.phase!=='select')||m.state!=='IDLE'||this.app.menu?.page)return false
      this.phase='select'
      this.transitions.enter('menu','mission-select')
      this.adapter.setCampaignMission(false)
      this.render()
      return true
    }
    if(name==='close-select'){
      if(this.phase!=='select')return false
      this.adapter.cue('back')
      this.phase='story'
      this.transitions.enter('story','close-select')
      this.render()
      return true
    }
    if(name.startsWith('start-mission:')){
      if(this.phase!=='select'||m.state!=='IDLE')return false
      const id=name.slice('start-mission:'.length)
      const row=this.selectModel().chapters.flatMap(c=>c.missions).find(r=>r.id===id)
      if(!row||!row.canStart)return false
      return this.startMission(id)
    }
    if(name==='start-test'){
      if(this.phase!=='story'||m.state!=='IDLE')return false
      return this.startMission('TEST-01')
    }
    if(name==='begin'){
      return this.beginFromBriefing()
    }
    if(name==='skip-intro'){
      if(this.phase==='cinematic')return this.cinematics.skip()
      if(this.phase==='briefing'){
        this.beginFromBriefing()
        return this.cinematics.complete()
      }
      return false
    }
    if(name==='skip-talk'){
      if(this.phase!=='gameplay'||this.dialogue.state==='closed')return false
      const scene=this.dialogue.scene
      if(scene?.doneFlag)this.story.setFlag(scene.doneFlag,'talk-skip:'+scene.id)
      this.dialogue.cancel()
      this.transitions.enter('mission','drive-talk-skip')
      this.lastSaveNote='drive-talk skipped'
      this.saveNow()
      this.render()
      return true
    }
    if(name==='force-finish'){
      if(this.phase!=='gameplay'||!this.debugEnabled)return false
      const st=this.adapter.driveState()
      const time=st.timing>=1?st.timing:12.5
      const res=m.finish({time,place:st.competing?st.place:null})
      if(m.state==='SUCCESS')this.onSuccess()
      else if(m.state==='FAILED')this.onFailed()
      return !!res
    }
    if(name==='retry'){
      if(this.phase!=='result'||m.state!=='FAILED')return false
      if(!m.retry())return false
      this.startGameplay({distance:this.checkpointDistance()})
      return true
    }
    if(name==='skip-mission'){
      if(this.phase!=='result'||!m.canSkipAfterFails())return false
      const res=m.skipAfterFails()
      if(!res)return false
      this.onSuccess()
      return true
    }
    if(name==='continue'){
      if(this.phase!=='result'||m.state!=='SUCCESS')return false
      m.reset()
      this.saveData.run=null
      this.phase='story'
      this.transitions.enter('story','continue')
      this.adapter.setCampaignMission(false)
      this.saveNow()
      this.render()
      return true
    }
    if(name==='abandon'){
      if(m.state==='IDLE')return false
      m.abandon()
      this.saveData.run=null
      this.phase='story'
      this.transitions.enter('story','abandon')
      this.adapter.setCampaignMission(false)
      this.adapter.cue('back')
      this.saveNow()
      this.render()
      return true
    }
    if(name==='reset-save'){
      this.saveStore.remove()
      this.missions.reset()
      this.cinematics.reset()
      this.dialogue.close()
      this.characters.clearAll()
      const fresh=defaultSave()
      fresh.settings=this.saveStore.seedSettings(fresh.settings)
      this.saveData=fresh
      this.story.restore({flags:{},chapter:0,mission:'PR-01',completed:[],assisted:{},ending:null,choices:{}})
      for(const k of Object.keys(this.story.flags))this.story.flags[k]=false
      this.story.chapter=0;this.story.mission='PR-01';this.story.completed=[];this.story.assisted={};this.story.ending=null;this.story.choices={}
      this.phase='story'
      this.transitions.enter('story','reset-save')
      this.adapter.setCampaignMission(false)
      this.saveNow()
      this.render()
      return true
    }
    if(name==='clear-test'){
      // Removes only TEST-01 results/flags. Canon flags stay.
      const s=this.story
      for(const f of ['test.done','test.choice.one','test.choice.two','scene.TEST_INTRO_01.seen','scene.TEST_INTRO_01.done','scene.TEST_CHOICE_01.seen','scene.TEST_CHOICE_01.done'])if(f in s.flags)s.flags[f]=false
      s.completed=s.completed.filter(id=>id!=='TEST-01')
      delete s.assisted['TEST-01']
      if(this.saveData.best)delete this.saveData.best['TEST-01']
      this.missions.reset()
      this.cinematics.reset();this.dialogue.close()
      this.characters.clearAll()
      this.saveData.run=null
      this.phase='story'
      this.transitions.enter('story','clear-test')
      this.adapter.setCampaignMission(false)
      this.saveNow()
      this.render()
      return true
    }
    return false
  }
  // --- save ------------------------------------------------------------
  saveRun(phase){
    this.saveData.run=this.missions.runSnapshot(phase)
  }
  saveNow(){
    const snap=this.story.snapshot()
    Object.assign(this.saveData,{
      chapter:snap.chapter,mission:snap.mission,flags:snap.flags,completed:snap.completed,
      assisted:snap.assisted,ending:snap.ending,choices:snap.choices,
      checkpoint:this.missions.checkpoint
    })
    const res=this.saveStore.write(this.saveData)
    if(res.data)this.saveData=res.data
    if(res.ok){
      this.lastSaveNote='ok @'+clock()
    }else{
      this.lastSaveNote=(this.lastSaveNote?this.lastSaveNote+' | ':'')+'ERROR '+res.error
    }
    this.overlay.render(true)
  }
  // --- view ------------------------------------------------------------
  // Mission select model: 4 canon chapters, 22 missions in order, states,
  // best results from the save, and whether a start button is enabled.
  selectModel(){
    const best=this.saveData.best||{}
    const reqText={prologue_done:'PR-01',london_done:'L-08',paris_done:'PA-06'}
    const rows=[]
    const chapters=this.chapters.list().map(ch=>{
      const missions=ch.missions.map(m=>{
        const b=best[m.id]
        const state=m.state
        const canStart=(state==='available'||state==='complete')&&m.playable&&this.missions.state==='IDLE'
        let buttonLabel=state==='complete'?(m.playable?'Replay':'Complete'):state==='locked'?'Locked':m.playable?'Start':'Not built'
        const row={
          ...m,state,best:b?{...b}:null,
          bestText:b?'Best '+b.time.toFixed(2)+' s':'No best',
          canStart,buttonLabel,
          note:m.playable?'':(state==='locked'?'Locked':'Mission content not built yet')
        }
        rows.push({...row,chapter:ch.id})
        return row
      })
      return {id:ch.id,key:ch.key,name:ch.name,unlocked:ch.unlocked,requiresText:ch.requiresFlag?(reqText[ch.requiresFlag]||ch.requiresFlag):'',missions}
    })
    this._selectRows=rows
    return {chapters}
  }
  // Character slots follow the active dialogue scene and line: scene data
  // gives the cast, the line gives the speaker. Cleared when no scene runs.
  syncCharacters(){
    const dlg=this.dialogue
    if(!dlg.scene||dlg.state==='closed'){
      if(this.characters.slots.size)this.characters.clearAll()
      return
    }
    const line=dlg.reply||dlg.scene.lines?.[dlg.index]||null
    this.characters.applyScene(dlg.scene,{line,speaker:line?.speaker??null})
  }
  render(){
    const m=this.missions,s=this.story
    const stageShot=this.phase==='cinematic'?this.cinematics.shot():null
    const talkShot=this.phase==='gameplay'&&this.dialogue.state!=='closed'?this.dialogue.scene?.liveShot||null:null
    this.syncCharacters()
    if(this.stage){
      if(stageShot){this.stage.show();this.stage.update(stageShot,0)}
      else if(talkShot){this.stage.showLive();this.stage.update(talkShot,0,{live:true})}
      else this.stage.hide()
    }
    if(!this.adapter?.root)return
    const isTest=m.missionId==='TEST-01'
    const chapter=m.mission?this.chapters.get(m.mission.chapter):null
    let card=null,subtitle=null,letterbox=false,skip=null,hint=null,select=null
    if(this.phase==='select'){
      select=this.selectModel()
    }else if(this.phase==='briefing'&&m.mission){
      const gp=m.mission.gameplay||{}
      const lines=isTest?[
        'Wraps the existing STRADA time trial on Passo Sera.',
        'Target time: '+gp.targetTime+' s. Enter starts. Escape abandons.',
        'No driving, rendering or canon story data is changed by this test.'
      ]:[
        m.mission.place+'. Type: '+String(m.mission.type).replace(/_/g,' ')+'.',
        gp.standIn?'Stand-in for M2: the existing STRADA time trial on Passo Sera stands in for this mission until the London map exists.':null,
        gp.targetTime!=null?'Target time: '+gp.targetTime+' s. Finish under the target time.':null,
        'Enter starts. Escape abandons the mission.'
      ].filter(Boolean)
      card={
        kicker:isTest?'TEST MISSION · NOT CANON':[(chapter?chapter.name:'Overdrive'),'MISSION BRIEFING'].filter(Boolean).join(' · '),
        title:m.mission.name,lines,
        actions:[{action:'begin',label:'Start',primary:true},{action:'abandon',label:'Abandon'}]
      }
    }else if(this.phase==='cinematic'){
      letterbox=stageShot?stageShot.letterbox!==false:true
      subtitle=this.cinematics.view()
      skip={label:'Skip',action:'skip-intro'}
      hint='ENTER / E: next line · Skip (or Skip button) skips the scene'
    }else if(this.phase==='result'&&m.result){
      const r=m.result
      const passed=m.state==='SUCCESS'
      const lines=[]
      if(passed){
        lines.push('Time: '+fmtTime(r.time)+(r.assisted?' (assisted pass, no best time)':''))
        lines.push('Saved to project-overdrive-v1: '+m.missionId+' complete'+(r.assisted?' (assisted)':'')+'.')
        if(m.missionId==='IT-05'){
          lines.push('Choice open: IT-06A The Sacrifice or IT-06B The Last Drive. Ending B is canon.')
        }else{
          const next=m.nextMissionId()
          if(next){
            const nr=this.missions.get(next)
            lines.push('Next mission unlocked: '+next+(nr?' '+nr.name:'')+'.')
          }else{
            lines.push(isTest?'Next: no further test mission. TEST-01 is the end of M2 test data.':'Campaign complete.')
          }
        }
        lines.push('Story flag: '+(isTest?'test.done = '+(s.has('test.done')?'true':'false'):(m.mission.flagsOnSuccess||[]).join(', ')+' saved'))
        if(!r.assisted&&this.saveData.best?.[m.missionId])lines.push('Best result saved: '+fmtTime(this.saveData.best[m.missionId].time))
      }else{
        const reasonNames={time_over:'Target time missed (time over).',target_time:'Target time missed.',target_place:'Target place missed.',car_disabled:'Car disabled.'}
        lines.push('Reason: '+(reasonNames[r.reason]||r.reason||'failed'))
        lines.push('Time: '+fmtTime(r.time))
        lines.push('Attempt '+m.attempts+' of 3 before an assisted pass is offered.')
        lines.push('Retry restarts at the last checkpoint without the intro.')
      }
      const actions=passed
        ?[{action:'continue',label:'Continue',primary:true}]
        :[{action:'retry',label:'Retry',primary:true},{action:'abandon',label:'Abandon'}]
      if(!passed&&m.canSkipAfterFails())actions.push({action:'skip-mission',label:'Assisted pass'})
      card={
        kicker:isTest?'TEST MISSION · RESULT':[(chapter?chapter.name:'Overdrive'),'RESULT'].filter(Boolean).join(' · '),
        title:passed?'PASS':'FAIL',titleClass:passed?'pass':'fail',
        lines,actions
      }
    }else if(this.dialogue.state!=='closed'){
      subtitle=this.dialogue.current()
      if(this.phase==='gameplay'){
        skip={label:'Skip (X)',action:'skip-talk'}
        hint='ENTER / E: next line · X: skip talk'
      }
    }
    this.adapter.render({
      phase:this.phase,card,subtitle,letterbox,skip,hint,select,
      debugOpen:this.overlay.open
    })
    this.overlay.render(true)
  }
  noteError(e){
    this.lastSaveNote='ERROR '+(e?.message||e)
    this.overlay.render(true)
  }
}
