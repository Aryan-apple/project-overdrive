// CharacterManager: canon cast registry, subtitle labels and scene character slots.
// M2-T4 adds one active slot per scene role (player, passenger, speaker).
// A slot loads its character by id from the canon list and starts with a
// low-poly stand-in figure (head, torso, limbs; idle, walk and talk loops).
// swap()/loadGlb() replace the stand-in with a real .glb in the same slot,
// keeping the id, position, facing and the clip names. A missing file keeps
// the stand-in and logs a warning. No DOM and no WebGL renderer here.
import * as T from 'three'
import {characters as cast} from './data/characters.js'
import {buildStandIn,prepareFigure,disposeFigure,figureStats,ANIMATIONS} from './standin.js'

export const ROLES=['player','passenger','speaker']
export const GLB_DIR='./data/characters/'

const DEFAULT_POSITION={
  player:[-1.4,0,1.8],
  passenger:[1.4,0,1.8],
  speaker:[0,0,2.4]
}

// Vite picks up any .glb file in src/campaign/data/characters at dev/build time.
// Node tests get an empty map (import.meta.glob does not exist there).
export function projectGlbUrls(){
  const out={}
  try{
    if(typeof import.meta!=='undefined'&&typeof import.meta.glob==='function'){
      const map=import.meta.glob('./data/characters/*.glb',{eager:true,query:'?url',import:'default'})
      for(const [p,u] of Object.entries(map)){
        const name=p.split('/').pop().replace(/\.glb$/i,'')
        if(name)out[name]=u
      }
    }
  }catch{}
  return out
}

// Load a .glb with GLTFLoader. A loader (or function) can be injected for tests.
export async function loadGlbFile(url,loader=null){
  let l=loader
  if(typeof l==='function')return await l(url)
  if(!l){
    const mod=await import('three/addons/loaders/GLTFLoader.js')
    l=new mod.GLTFLoader()
  }
  if(typeof l.loadAsync==='function')return await l.loadAsync(url)
  if(typeof l.load==='function'){
    return await new Promise((resolve,reject)=>l.load(url,resolve,undefined,reject))
  }
  throw Error('no gltf loader')
}

export class CharacterManager{
  constructor(list=cast,{glbUrls=null,glbBase=GLB_DIR,autoGlb=true,loader=null,warn=null}={}){
    this.list=list
    this.byId=new Map(list.map(c=>[c.id,c]))
    this.byName=new Map()
    for(const c of list){this.byName.set(c.name,c.id);this.byName.set(c.fullName,c.id)}
    this.slots=new Map()
    this.stage=null
    this.activeSpeaker=null
    this.glbBase=glbBase
    this.glbUrls=glbUrls??projectGlbUrls()
    this.autoGlb=autoGlb!==false
    this.loader=loader||null
    this.warn=typeof warn==='function'?warn:(msg=>{try{console.warn(msg)}catch{}})
    this._warned=new Set()
    this.lastSwap=null
    this.lastError=null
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
  glbPath(id){return this.glbBase+id+'.glb'}
  warnOnce(key,msg){
    if(this._warned.has(key))return false
    this._warned.add(key)
    this.warn(msg)
    return true
  }
  // --- slots -----------------------------------------------------------
  slot(role){return this.slots.get(role)||null}
  slotsList(){return [...this.slots.values()]}
  ownerSlot(role){
    const s=this.slots.get(role)
    if(!s)return null
    return s.sharedFrom?(this.slots.get(s.sharedFrom)||s):s
  }
  activeSlot(){
    const id=this.activeSpeaker
    if(!id)return null
    for(const role of ROLES){
      const s=this.slots.get(role)
      if(s&&s.characterId===id)return s
    }
    return null
  }
  // Load a character by id from the canon list into a scene role slot.
  load(id,role='speaker',opts={}){return this.assign(role,id,opts)}
  assign(role,id,{position=null,facing=null,visible=true,glb=null}={}){
    if(!ROLES.includes(role)){this.lastError='Unknown role: '+role;return false}
    const character=this.byId.get(id)
    if(!character){this.lastError='Unknown character: '+id;return false}
    this.lastError=null
    // A shared speaker slot never owns a figure: drop the alias first.
    const prev=this.slots.get(role)
    if(prev?.sharedFrom)this.slots.delete(role)
    else if(prev)this._release(role,prev)
    if(role!=='speaker'){
      const alias=this.slots.get('speaker')
      if(alias?.sharedFrom===role)this.slots.delete('speaker')
    }
    const fig=buildStandIn(character)
    const root=fig.root
    const mixer=new T.AnimationMixer(root)
    const actions={}
    for(const clip of fig.clips)actions[clip.name]=mixer.clipAction(clip)
    const def=DEFAULT_POSITION[role]||[0,0,0]
    const slot={
      role,characterId:id,character,root,
      mesh:fig.mesh,skeleton:fig.skeleton,bones:fig.bones,
      mixer,actions,clips:fig.animations,
      source:'stand-in',anim:'Idle_Loop',currentAction:null,
      position:Array.isArray(position)?position.map(Number):[...def],
      facing:Number.isFinite(facing)?facing:0,
      visible:visible!==false,sharedFrom:null,
      tris:fig.tris,drawCalls:fig.drawCalls,
      swapAttempts:0,pending:null,url:null
    }
    slot.dispose=fig.dispose
    this.slots.set(role,slot)
    this.place(role,{position:slot.position,facing:slot.facing,visible:slot.visible})
    this.play(role,'Idle_Loop')
    this._attach(slot)
    // Try a real .glb when one exists for this character.
    if(this.autoGlb&&glb!==false){
      const url=typeof glb==='string'?glb:this.glbUrls?.[id]||null
      if(url)slot.pending=this.swap(role,url)
      else this.warnOnce('glb:'+id,`[campaign] character glb missing for ${id} (${this.glbPath(id)}); stand-in stays`)
    }
    return slot
  }
  _release(role,slot){
    this._detach(slot.root)
    if(slot.sharedFrom){return}
    if(slot.dispose)try{slot.dispose()}catch{}
    else disposeFigure(slot.root)
    this.slots.delete(role)
  }
  clear(role){
    const s=this.slots.get(role)
    if(!s)return false
    if(s.sharedFrom){this.slots.delete(role);return true}
    const alias=this.slots.get('speaker')
    if(alias?.sharedFrom===role)this.slots.delete('speaker')
    this._release(role,s)
    return true
  }
  clearAll(){
    for(const role of [...this.slots.keys()])this.clear(role)
    this.activeSpeaker=null
    return true
  }
  place(role,{position,facing,visible}={}){
    const slot=this.ownerSlot(role)
    if(!slot)return false
    if(Array.isArray(position)&&position.length===3&&position.every(Number.isFinite)){
      slot.position=position.map(Number)
      slot.root.position.set(slot.position[0],slot.position[1],slot.position[2])
    }
    if(Number.isFinite(facing)){
      slot.facing=facing
      slot.root.rotation.y=facing
    }
    if(typeof visible==='boolean'){
      slot.visible=visible
      slot.root.visible=visible
    }
    return true
  }
  play(role,name){
    const slot=this.ownerSlot(role)
    if(!slot||!name)return false
    const action=slot.actions?.[name]
    if(!action)return false
    if(slot.currentAction&&slot.currentAction!==action)slot.currentAction.fadeOut(0.12)
    action.reset().fadeIn(0.12).play()
    slot.currentAction=action
    slot.anim=name
    for(const alias of this.slots.values()){
      if(alias.sharedFrom&&this.ownerSlot(alias.role)===slot)alias.anim=name
    }
    return true
  }
  update(dt=0){
    if(!(dt>0))return
    for(const slot of this.slots.values()){
      if(slot.sharedFrom||!slot.mixer)continue
      slot.mixer.update(dt)
    }
  }
  // --- scene roles -----------------------------------------------------
  // Apply scene data for the current line: one active slot per role, speaker
  // = the canon character of the line, talking loop for the speaker and idle
  // for the rest. line.cast can override position, facing or visibility.
  applyScene(scene,{line=null,speaker=null,cast=null}={}){
    const sc=scene||{}
    const baseCast=cast||sc.cast||null
    const overrides=line?.cast||null
    const desired={}
    if(baseCast){
      for(const role of ROLES){
        const e=baseCast[role]
        if(e&&this.byId.has(e.id))desired[role]={...e}
      }
    }else if(Array.isArray(sc.characters)){
      if(sc.characters[0]&&this.byId.has(sc.characters[0]))desired.player={id:sc.characters[0]}
      if(sc.characters[1]&&this.byId.has(sc.characters[1]))desired.passenger={id:sc.characters[1]}
    }
    if(overrides){
      for(const role of ROLES){
        if(overrides[role])desired[role]={...(desired[role]||{}),...overrides[role]}
      }
    }
    const spk=speaker??line?.speaker??null
    const spkChar=spk!=null?this.resolve(spk):null
    const spkId=spkChar?spkChar.id:null
    this.activeSpeaker=spkId
    const inCast=spkId?['player','passenger'].some(r=>desired[r]?.id===spkId):false
    if(spkId&&!inCast){
      const explicit=baseCast?.speaker||overrides?.speaker
      if(explicit)desired.speaker=desired.speaker&&desired.speaker.id===spkId?desired.speaker:{...explicit,id:spkId}
      else if(!desired.player&&!desired.passenger&&!desired.speaker)desired.speaker={id:spkId}
    }
    for(const role of ROLES){
      const want=desired[role]
      if(!want){this.clear(role);continue}
      const cur=this.slots.get(role)
      if(!cur||cur.sharedFrom||cur.characterId!==want.id){
        this.assign(role,want.id,{position:want.position??null,facing:want.facing??null,visible:want.visible!==false,glb:want.glb??null})
      }else{
        this.place(role,{position:want.position,facing:want.facing,visible:want.visible!==false})
      }
    }
    if(spkId&&inCast){
      const owner=['player','passenger'].find(r=>desired[r]?.id===spkId)
      const o=this.slots.get(owner)
      if(o){
        const alias={...o,role:'speaker',sharedFrom:owner}
        this.slots.set('speaker',alias)
        this.play(owner,'Idle_Talking_Loop')
      }
    }else if(spkId&&this.slots.get('speaker')&&!this.slots.get('speaker').sharedFrom){
      if(this.slots.get('speaker').characterId===spkId)this.play('speaker','Idle_Talking_Loop')
    }
    for(const role of ['player','passenger']){
      const s=this.slots.get(role)
      if(!s)continue
      if(s.characterId!==spkId)this.play(role,'Idle_Loop')
    }
    const sp=this.slots.get('speaker')
    if(sp&&!sp.sharedFrom&&sp.characterId!==spkId)this.play('speaker','Idle_Loop')
    return this.castList()
  }
  castList(){
    return [...this.slots.values()].map(s=>({
      role:s.role,id:s.characterId,sharedFrom:s.sharedFrom||null,
      source:s.source,anim:s.anim,position:[...s.position],facing:s.facing,
      visible:s.visible,tris:s.tris,drawCalls:s.drawCalls
    }))
  }
  // --- stage hooks -------------------------------------------------------
  attachStage(stage){
    if(this.stage&&this.stage!==stage){
      for(const s of this.slots.values())if(!s.sharedFrom)this.stage?.detachFigure?.(s.root)
    }
    this.stage=stage||null
    if(!this.stage)return
    for(const s of this.slots.values())if(!s.sharedFrom)this._attach(s)
  }
  _attach(slot){
    if(slot?.root)this.stage?.attachFigure?.(slot.root)
  }
  _detach(root){
    if(root)this.stage?.detachFigure?.(root)
  }
  // --- glb swap ----------------------------------------------------------
  // Replace the stand-in (or an older glb) in the same slot. Keeps the slot
  // character id, position, facing and clip names. Missing file: warning and
  // stand-in stays. Never throws.
  async swap(role,url,{loader=null}={}){
    const owner=this.ownerSlot(role)
    if(!owner)return {ok:false,role,reason:'no-slot',url:url||null}
    if(!url){
      this.warnOnce('glb:'+owner.characterId,`[campaign] character glb missing for ${owner.characterId} (${this.glbPath(owner.characterId)}); stand-in stays`)
      return {ok:false,role,id:owner.characterId,url:null,reason:'missing',source:owner.source}
    }
    owner.swapAttempts++
    try{
      const gltf=await loadGlbFile(url,loader||this.loader)
      if(!gltf||!gltf.scene)throw Error('glb has no scene')
      if(this.ownerSlot(role)!==owner){
        return {ok:false,role,id:owner.characterId,url,reason:'stale',source:owner.source}
      }
      const root=new T.Group()
      root.name='character:'+owner.characterId
      root.userData={characterId:owner.characterId,source:'glb',url}
      root.add(gltf.scene)
      prepareFigure(root)
      const oldRoot=owner.root
      root.position.copy(oldRoot.position)
      root.rotation.y=oldRoot.rotation.y
      root.visible=oldRoot.visible
      const stats=figureStats(gltf.scene)
      const clips=(gltf.animations||[]).map(c=>c.name)
      const mixer=new T.AnimationMixer(root)
      const actions={}
      for(const clip of gltf.animations||[])actions[clip.name]=mixer.clipAction(clip)
      let glbMesh=null
      root.traverse(o=>{if(!glbMesh&&(o.isMesh||o.isSkinnedMesh))glbMesh=o})
      const glbBones=glbMesh?.skeleton?.bones||[]
      owner.root=root
      owner.mesh=glbMesh
      owner.skeleton=glbMesh?.skeleton||null
      owner.bones=glbBones
      owner.mixer=mixer
      owner.actions=actions
      owner.clips=clips
      owner.currentAction=null
      owner.source='glb'
      owner.url=url
      owner.tris=stats.tris
      owner.drawCalls=stats.drawCalls
      for(const alias of this.slots.values()){
        if(!alias.sharedFrom||alias.sharedFrom!==owner.role)continue
        alias.root=root;alias.source='glb';alias.mixer=mixer;alias.actions=actions
        alias.clips=clips;alias.currentAction=null;alias.tris=stats.tris;alias.drawCalls=stats.drawCalls
        alias.url=url;alias.mesh=glbMesh;alias.skeleton=glbMesh?.skeleton||null;alias.bones=glbBones
      }
      this._detach(oldRoot)
      if(oldRoot!==root){
        if(owner.dispose)try{owner.dispose()}catch{}
        disposeFigure(oldRoot)
      }
      owner.dispose=null
      this._attach(owner)
      const want=owner.anim||'Idle_Loop'
      const played=this.play(role,want)
      if(!played){
        this.warnOnce('anim:'+owner.characterId,
          `[campaign] character glb for ${owner.characterId} has no clip ${want}; clips: ${clips.join(', ')||'(none)'}`)
        if(clips.includes('Idle_Loop'))this.play(role,'Idle_Loop')
        else if(clips[0])this.play(role,clips[0])
      }
      const res={ok:true,role,id:owner.characterId,url,source:'glb',clips,anim:owner.anim,
        position:[...owner.position],facing:owner.facing,tris:owner.tris,drawCalls:owner.drawCalls}
      this.lastSwap=res
      return res
    }catch(err){
      const msg=String(err?.message||err)
      this.warnOnce('glb:'+owner.characterId+'|'+url,
        `[campaign] character glb missing for ${owner.characterId} (${url}); stand-in stays`)
      const res={ok:false,role,id:owner.characterId,url,reason:'load-failed',error:msg,source:owner.source}
      this.lastSwap=res
      return res
    }
  }
  // Use the project .glb for this character when present; otherwise warn.
  loadGlb(role,{loader=null}={}){
    const owner=this.ownerSlot(role)
    if(!owner)return Promise.resolve({ok:false,role,reason:'no-slot'})
    const url=owner.url||this.glbUrls?.[owner.characterId]||null
    if(!url){
      this.warnOnce('glb:'+owner.characterId,`[campaign] character glb missing for ${owner.characterId} (${this.glbPath(owner.characterId)}); stand-in stays`)
      return Promise.resolve({ok:false,role,id:owner.characterId,url:null,reason:'missing',source:owner.source})
    }
    return this.swap(role,url,{loader})
  }
  stats(){
    const slots=this.castList()
    return {
      roles:slots.map(s=>s.role),
      tris:slots.filter(s=>!s.sharedFrom).reduce((a,s)=>a+s.tris,0),
      drawCalls:slots.filter(s=>!s.sharedFrom).reduce((a,s)=>a+s.drawCalls,0),
      animations:ANIMATIONS,
      slots
    }
  }
}
