// ChapterManager: chapter list, unlock rules and chapter completion.
import {chapters as canonChapters} from './data/chapters.js'
import {testChapters} from './data/test-mission.js'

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
  isUnlocked(id){
    const c=this.get(id)
    if(!c)return false
    return !c.requiresFlag||this.story.has(c.requiresFlag)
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
}
