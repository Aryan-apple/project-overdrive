// MissionManager: mission state machine from TECHNICAL_ARCHITECTURE.md section 8.
// IDLE -> BRIEFING -> ACTIVE -> SUCCESS | FAILED -> (retry) ACTIVE | ABANDONED -> IDLE
// Pure module: no DOM, no STRADA imports. The framework and adapter start gameplay.
import {missionMap as canonMissions} from './data/missions.js'
import {testMission} from './data/test-mission.js'

export const STATES=['IDLE','BRIEFING','ACTIVE','SUCCESS','FAILED','ABANDONED']

export class MissionManager{
  constructor({story,chapters,missions=null,onEvent=null}){
    this.story=story
    this.chapters=chapters
    this.missions=missions||new Map([...canonMissions,['TEST-01',testMission]])
    this.onEvent=onEvent
    this.state='IDLE'
    this.missionId=null
    this.mission=null
    this.checkpoint=0
    this.attempts=0
    this.result=null
    this.history=[]
  }
  emit(type,data=null){if(this.onEvent)this.onEvent(type,data)}
  go(state,reason=''){
    const from=this.state
    this.state=state
    this.history.push({from,to:state,mission:this.missionId,reason,at:Date.now()})
    if(this.history.length>120)this.history.shift()
    this.emit('transition',{from,to:state,mission:this.missionId,reason})
  }
  get(id){return this.missions.get(id)||null}
  get active(){return this.state==='BRIEFING'||this.state==='ACTIVE'||this.state==='FAILED'||this.state==='SUCCESS'}
  canStart(id){
    if(this.state!=='IDLE')return {ok:false,reason:'mission-busy'}
    const m=this.get(id)
    if(!m)return {ok:false,reason:'unknown-mission'}
    if(m.canon===false||id==='TEST-01')return {ok:true}
    if(!m.gameplay)return {ok:false,reason:'mission-not-playable'}
    const chapter=this.chapters.get(m.chapter)
    if(!chapter)return {ok:false,reason:'unknown-chapter'}
    if(!this.chapters.isUnlocked(m.chapter))return {ok:false,reason:'chapter-locked'}
    const replay=this.story.completed.includes(id)
    if(!replay){
      if(this.story.mission!==id)return {ok:false,reason:'not-current-mission'}
      if(this.story.chapter!==m.chapter)return {ok:false,reason:'other-chapter'}
    }
    return {ok:true}
  }
  start(id){
    const check=this.canStart(id)
    if(!check.ok)return check
    this.missionId=id
    this.mission=this.get(id)
    this.checkpoint=0
    this.attempts=0
    this.result=null
    this.go('BRIEFING','start')
    return {ok:true}
  }
  // BRIEFING -> ACTIVE (the intro has finished or was skipped).
  beginActive(){
    if(this.state!=='BRIEFING')return false
    this.go('ACTIVE','briefing-done')
    return true
  }
  // FAILED -> ACTIVE. Does not replay the briefing.
  retry(){
    if(this.state!=='FAILED')return false
    this.result=null
    this.go('ACTIVE','retry')
    return true
  }
  abandon(){
    if(this.state==='IDLE')return false
    this.go('ABANDONED','abandon')
    this.missionId=null
    this.mission=null
    this.checkpoint=0
    this.attempts=0
    this.result=null
    this.go('IDLE','abandoned')
    return true
  }
  // Clean reset after SUCCESS + Continue (or debug reset).
  reset(){
    if(this.state==='IDLE')return false
    this.missionId=null
    this.mission=null
    this.checkpoint=0
    this.attempts=0
    this.result=null
    this.go('IDLE','reset')
    return true
  }
  fail(reason,{time=null,place=null}={}){
    if(this.state!=='ACTIVE')return null
    this.attempts++
    this.result={passed:false,reason,time,place,assisted:false}
    this.go('FAILED',reason)
    return this.result
  }
  // Called every frame while ACTIVE. Checks story checkpoints and live fail rules.
  checkLive({time=null,distance=null,disabled=false}={}){
    const out={checkpoint:false,failed:false,reason:null}
    if(this.state!=='ACTIVE'||!this.mission)return out
    const m=this.mission
    const cp=m.checkpoints?.[this.checkpoint]
    if(cp&&Number.isFinite(distance)&&distance>=cp.at){
      this.checkpoint++
      out.checkpoint=true
      this.emit('checkpoint',{id:cp.id,index:this.checkpoint,distance})
    }
    const rules=m.failRules||[]
    if(rules.includes('time_over')&&Number.isFinite(time)&&m.gameplay?.targetTime!=null&&time>m.gameplay.targetTime){
      this.fail('time_over',{time})
      out.failed=true
      out.reason='time_over'
    }else if(rules.includes('car_disabled')&&disabled){
      this.fail('car_disabled')
      out.failed=true
      out.reason='car_disabled'
    }
    return out
  }
  targetsMet({time,place}){
    const gp=this.mission?.gameplay
    if(!gp)return true
    if(gp.targetPlace!=null)return Number.isFinite(place)&&place<=gp.targetPlace
    if(gp.targetTime!=null)return Number.isFinite(time)&&time<=gp.targetTime
    return true
  }
  finish({time=null,place=null}={}){
    if(this.state!=='ACTIVE'||!this.mission)return null
    if(!this.targetsMet({time,place})){
      return this.fail(this.mission.gameplay?.targetPlace!=null?'target_place':'target_time',{time,place})
    }
    const m=this.mission
    for(const f of m.flagsOnSuccess||[])this.story.setFlag(f,'mission:'+m.id)
    this.story.completeMission(m.id)
    this.chapters.onMissionComplete(m.id)
    this.result={passed:true,time,place,assisted:false}
    this.go('SUCCESS','target-met')
    return this.result
  }
  // Skip after three fails: story missions only, no best time, assisted flag.
  canSkipAfterFails(){
    const m=this.mission
    return this.state==='FAILED'&&!!m&&m.retries?.skipAfterFails===3&&this.attempts>=3&&m.type!=='race'
  }
  skipAfterFails(){
    if(!this.canSkipAfterFails())return null
    const m=this.mission
    for(const f of m.flagsOnSuccess||[])this.story.setFlag(f,'mission:'+m.id)
    this.story.completeMission(m.id,{assisted:true})
    this.chapters.onMissionComplete(m.id)
    this.result={passed:true,time:null,place:null,assisted:true}
    this.go('SUCCESS','assisted-pass')
    return this.result
  }
  nextMissionId(){
    if(!this.missionId)return null
    if(this.missionId==='TEST-01')return null
    return this.story.nextMissionId(this.missionId,this.story.ending)
  }
  runSnapshot(phase='active'){
    if(!this.missionId)return null
    return {
      id:this.missionId,phase,state:this.state,checkpoint:this.checkpoint,
      attempts:this.attempts,
      result:this.result?{...this.result}:null,
      updatedAt:Date.now()
    }
  }
  restoreRun(run){
    if(!run||!this.get(run.id))return false
    const m=this.get(run.id)
    this.missionId=m.id
    this.mission=m
    this.checkpoint=Number.isInteger(run.checkpoint)?Math.min(run.checkpoint,m.checkpoints?.length||0):0
    this.attempts=Number.isInteger(run.attempts)?run.attempts:0
    this.result=run.result?{...run.result}:null
    const state=STATES.includes(run.state)?run.state:(run.phase==='result'?(run.result?.passed?'SUCCESS':'FAILED'):'ACTIVE')
    this.go(state,'restore')
    return true
  }
}
