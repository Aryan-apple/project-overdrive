// StoryState: single owner of campaign flags, chapter, current mission, ending.
// Pure module. No DOM, no Three.js, no STRADA imports.
// Canon flags: STORY_BIBLE.md section 14; narrative flags:
// docs/knowledge/narrative/character-interaction-matrix.md section 4.
import {missionMap} from './data/missions.js'

export const CANON_FLAGS=[
  'prologue_done','london_done','paris_done','italy_done',
  'nathan_suspected','nathan_confessed','relic_held',
  'isabella_saved','ending_a','ending_b'
]
export const NARRATIVE_FLAGS=['elias.suspectsFixer','nathan.calledOut','marco.respect','chloe.trustsElias','nathan.leakKnown']
export const TEST_FLAGS=['test.done','test.choice.one','test.choice.two']
// Scene flags are added to the known set by registerScene(id) only.

export class StoryState{
  constructor(data={}){
    this.known=new Set([...CANON_FLAGS,...NARRATIVE_FLAGS,...TEST_FLAGS])
    this.flags={}
    for(const f of this.known)this.flags[f]=false
    this.chapter=0
    this.mission='PR-01'
    this.completed=[]
    this.assisted={}
    this.ending=null
    this.choices={}
    this.reasonLog=[]
    this.lastRejected=null
    if(data&&typeof data==='object')this.restore(data)
  }
  registerScene(id){
    if(!id||typeof id!=='string')return false
    this.known.add('scene.'+id+'.seen')
    this.known.add('scene.'+id+'.done')
    this.known.add('scene.'+id+'.skipped')
    if(this.flags['scene.'+id+'.seen']===undefined)this.flags['scene.'+id+'.seen']=false
    if(this.flags['scene.'+id+'.done']===undefined)this.flags['scene.'+id+'.done']=false
    if(this.flags['scene.'+id+'.skipped']===undefined)this.flags['scene.'+id+'.skipped']=false
    return true
  }
  isKnownFlag(name){
    return this.known.has(name)
  }
  has(name){return this.flags[name]===true}
  setFlag(name,reason=''){
    if(!this.isKnownFlag(name)){this.lastRejected=name;return false}
    if(this.flags[name]===true)return false
    this.flags[name]=true
    this.reasonLog.push({flag:name,reason,at:Date.now()})
    if(this.reasonLog.length>80)this.reasonLog.shift()
    return true
  }
  recordChoice(node,index){
    this.choices[node]=index
  }
  nextMissionId(afterId=this.mission,ending=this.ending){
    const m=missionMap.get(afterId)
    if(!m)return null
    if(afterId==='IT-05')return ending==='A'?'IT-06A':ending==='B'?'IT-06B':null
    return typeof m.next==='string'?m.next:null
  }
  completeMission(id,{assisted=false}={}){
    if(!missionMap.has(id)&&id!=='TEST-01')return false
    if(!this.completed.includes(id))this.completed.push(id)
    if(assisted)this.assisted[id]=true
    const m=missionMap.get(id)
    if(m){
      if(m.flagsOnSuccess)for(const f of m.flagsOnSuccess)this.setFlag(f,'mission:'+id)
      if(id==='L-08')this.setFlag('london_done','mission:L-08')
      if(id==='PA-06')this.setFlag('paris_done','mission:PA-06')
      if(id==='IT-06A')this.setFlag('ending_a','mission:IT-06A')
      if(id==='IT-06B')this.setFlag('ending_b','mission:IT-06B')
    }
    if(id==='TEST-01')this.setFlag('test.done','mission:TEST-01')
    if(this.mission===id){
      const next=this.nextMissionId(id,this.ending)
      if(next)this.mission=next
    }
    return true
  }
  chooseEnding(letter){
    if(letter!=='A'&&letter!=='B')return false
    if(!this.completed.includes('IT-05'))return false
    if(this.ending)return false
    this.ending=letter
    this.mission=letter==='A'?'IT-06A':'IT-06B'
    return true
  }
  snapshot(){
    return {
      flags:{...this.flags},
      chapter:this.chapter,
      mission:this.mission,
      completed:[...this.completed],
      assisted:{...this.assisted},
      ending:this.ending,
      choices:{...this.choices}
    }
  }
  restore(s){
    if(Number.isInteger(s.chapter))this.chapter=s.chapter
    if(typeof s.mission==='string')this.mission=s.mission
    if(Array.isArray(s.completed))this.completed=s.completed.filter(x=>typeof x==='string')
    if(s.assisted&&typeof s.assisted==='object')this.assisted={...s.assisted}
    if(s.ending==='A'||s.ending==='B')this.ending=s.ending
    if(s.choices&&typeof s.choices==='object')this.choices={...s.choices}
    if(s.flags&&typeof s.flags==='object'){
      for(const k of Object.keys(s.flags))if(this.isKnownFlag(k)&&s.flags[k]===true)this.flags[k]=true
    }
    return this
  }
}
