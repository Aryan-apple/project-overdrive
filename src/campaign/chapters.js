// ChapterManager: chapter list, unlock rules, chapter completion and the
// per-mission state used by the mission select screen.
import {chapters as canonChapters} from './data/chapters.js'
import {testChapters} from './data/test-mission.js'
import {missionMap} from './data/missions.js'

export const MISSION_STATES=['locked','available','complete']

export class ChapterManager{
  constructor(story,{chapters=[],test=true}={}){
    this.story=story
    this.chapters=chapters.length?chapters:(test?[...canonChapters,...testChapters]:canonChapters)
    this.byId=new Map(this.chapters.map(c=>[c.id,c]))
    this.test=test
  }
  get(id){return this.byId.get(id)||null}
  current(){return this.get(this.story.chapter)}
  canonical(){return this.chapters.filter(c=>c.id>=0)}
  missionsOf(id){
    const c=this.get(id)
    return c?[...c.missions]:[]
  }
  chapterOfMission(missionId){
    return this.chapters.find(c=>c.missions.includes(missionId))||null
  }
  isUnlocked(id){
    const c=this.get(id)
    if(!c)return false
    return !c.requiresFlag||this.story.has(c.requiresFlag)
  }
  // locked | available | complete. Availability rules:
  // - a completed mission stays open for replay and shows as complete;
  // - locked while the chapter is locked;
  // - the current story mission is available;
  // - IT-06A and IT-06B are both available once IT-05 is complete (the choice).
  missionState(missionId){
    const c=this.chapterOfMission(missionId)
    if(!c)return 'locked'
    if(this.story.completed.includes(missionId))return 'complete'
    if(!this.isUnlocked(c.id))return 'locked'
    if(missionId==='IT-05')return this.story.mission==='IT-05'?'available':'locked'
    if(missionId==='IT-06A'||missionId==='IT-06B'){
      return this.story.completed.includes('IT-05')?'available':'locked'
    }
    return this.story.mission===missionId?'available':'locked'
  }
  // Called after a mission succeeds. Sets the chapter done flag when the
  // chapter's last canon mission is complete, and moves chapter forward.
  onMissionComplete(id){
    const m=this.chapters.find(c=>c.missions.includes(id))
    if(!m)return false
    if(m.doneFlag&&m.missions.every(x=>this.story.completed.includes(x)||x==='IT-06A'||x==='IT-06B')){
      this.story.setFlag(m.doneFlag,'chapter:'+m.key)
    }
    const next=this.nextChapter(m.id)
    if(next!=null&&this.isUnlocked(next))this.story.chapter=next
    return true
  }
  nextChapter(id){
    const c=this.get(id)
    return c?c.next:null
  }
  replayList(){
    return this.canonical().filter(c=>this.isUnlocked(c.id)).map(c=>({
      id:c.id,key:c.key,name:c.name,
      missions:c.missions.filter(id=>this.story.completed.includes(id)||this.story.mission===id)
    }))
  }
  // Full mission list for the select screen: 4 canon chapters, 22 missions.
  list(){
    return this.canonical().map(c=>({
      id:c.id,key:c.key,name:c.name,
      unlocked:this.isUnlocked(c.id),requiresFlag:c.requiresFlag||null,
      missions:c.missions.map(id=>{
        const rec=missionMap.get(id)||{}
        return {
          id,chapter:c.id,name:rec.name||id,type:rec.type||'mission',place:rec.place||'',
          state:this.missionState(id),
          playable:!!rec.gameplay
        }
      })
    }))
  }
}
