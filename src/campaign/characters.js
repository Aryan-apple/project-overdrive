// CharacterManager: canon cast registry and subtitle labels. No models, no DOM.
import {characters as cast} from './data/characters.js'

export class CharacterManager{
  constructor(list=cast){
    this.list=list
    this.byId=new Map(list.map(c=>[c.id,c]))
    this.byName=new Map()
    for(const c of list){this.byName.set(c.name,c.id);this.byName.set(c.fullName,c.id)}
  }
  all(){return this.list.map(c=>({...c}))}
  get(id){return this.byId.get(id)||null}
  resolve(name){
    if(typeof name!=='string')return null
    const id=this.byName.get(name)||(this.byId.has(name)?name:null)
    return id?this.byId.get(id):null
  }
  label(name){
    const c=this.resolve(name)
    return c?c.name:null
  }
  accent(name){
    return this.resolve(name)?.colour||'#d9dee3'
  }
  speakersOf(scene){
    const ids=scene?.characters||[]
    return ids.map(id=>this.byId.get(id)).filter(Boolean)
  }
  isCanonSpeaker(speaker){return !!this.resolve(speaker)}
}
