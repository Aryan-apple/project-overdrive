// CinematicManager: authored sequences over the dialogue runner.
// A scene may carry a shot list: camera position, look-at, focal length,
// duration, letterbox and depth of field. Shots play in order, one per line,
// driven by tick(dt). Lines advance on input; when the last line ends the
// sequence finishes. Skip ends the sequence at once and sets the scene skip
// flag once. The manager never writes story flags itself except the skip flag:
// it calls onDone({id,skipped,flags}) and the framework applies done flags.

// Full-frame 36 mm sensor: focal length in mm -> vertical-ish FOV in degrees.
export function fovFromFocal(focalLength=50){
  const f=Number.isFinite(focalLength)&&focalLength>0?focalLength:50
  return +(2*Math.atan(18/f)*180/Math.PI).toFixed(2)
}

// Placeholder depth of field: the backdrop sits about 14 m behind the subject.
// Near focus blurs the backdrop; far focus keeps it sharp. Optional rack pulls
// focus from rackFrom to focus across the shot.
export function dofBlur(dof={},progress=0){
  const blur=Number.isFinite(dof?.blurPx)?dof.blurPx:0
  if(blur<=0)return 0
  let focus=Number.isFinite(dof.focus)?dof.focus:16
  if(Number.isFinite(dof.rackFrom)){
    const t=Math.min(1,Math.max(0,progress))
    focus=dof.rackFrom+(focus-dof.rackFrom)*t
  }
  const near=1-Math.min(1,Math.max(0,(focus-4)/12))
  return +(blur*near).toFixed(2)
}

const vec=(v,d)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?v.map(Number):d
export function normalizeShot(s={},i=0){
  return {
    id:s.id||'shot-'+(i+1),
    position:vec(s.position,[0,1.6,6]),
    lookAt:vec(s.lookAt,[0,1,0]),
    focalLength:Number.isFinite(s.focalLength)&&s.focalLength>0?s.focalLength:40,
    duration:Number.isFinite(s.duration)&&s.duration>0?s.duration:4.5,
    letterbox:s.letterbox!==false,
    dof:{focus:Number.isFinite(s.dof?.focus)?s.dof.focus:16,blurPx:Number.isFinite(s.dof?.blurPx)?s.dof.blurPx:0,rackFrom:Number.isFinite(s.dof?.rackFrom)?s.dof.rackFrom:null},
    props:Array.isArray(s.props)?[...s.props]:[]
  }
}

export class CinematicManager{
  constructor({dialogue,characters,story,scenes={}}){
    this.dialogue=dialogue
    this.characters=characters
    this.story=story
    this.scenes=scenes
    this.state='idle' // idle | playing | done
    this.id=null
    this.lockControl=false
    this.skippable=true
    this.finished=false
    this.onDone=null
    this.lastResult=null
    this.definition=null
    this.shots=[]
    this.shotIndex=0
    this.shotElapsed=0
  }
  play(id,{onDone=null}={}){
    if(this.state==='playing')return false
    const scene=typeof id==='string'?this.scenes[id]:id
    if(!scene)return false
    this.id=scene.id
    this.definition=scene
    this.lockControl=scene.lockControl!==false
    this.skippable=scene.skippable!==false
    this.shots=Array.isArray(scene.shots)?scene.shots.map(normalizeShot):[]
    this.shotIndex=0
    this.shotElapsed=0
    this.finished=false
    this.onDone=onDone
    this.lastResult=null
    this.state='playing'
    const opened=this.dialogue.open(scene,{onDone:()=>this.finish(false),autoAdvance:false})
    if(opened)this.syncShot()
    if(!opened&&this.state==='playing')this.finish(false)
    return true
  }
  get scene(){return this.dialogue.scene}
  syncShot(){
    const n=this.shots.length
    this.shotIndex=n?Math.min(Math.max(0,this.dialogue.index),n-1):0
    this.shotElapsed=0
  }
  // Current shot with progress 0..1, or null when the scene has no shot list.
  shot(){
    if(this.state!=='playing'||!this.shots.length)return null
    const base=this.shots[Math.min(this.shotIndex,this.shots.length-1)]
    const progress=base.duration>0?Math.min(1,Math.max(0,this.shotElapsed/base.duration)):1
    return {...base,index:Math.min(this.shotIndex,this.shots.length-1),count:this.shots.length,elapsed:+this.shotElapsed.toFixed(3),progress:+progress.toFixed(4)}
  }
  // Advance the shot timeline. One shot per dialogue line: a shot that reaches
  // its duration moves to the next line; the end of the last line ends the
  // sequence. Without a shot list, lines just reveal over time.
  tick(dt=0){
    if(this.state!=='playing')return
    this.dialogue.tick(dt)
    if(!this.shots.length||this.state!=='playing')return
    const shot=this.shots[Math.min(this.shotIndex,this.shots.length-1)]
    this.shotElapsed+=Math.max(0,dt)
    if(this.shotElapsed<shot.duration)return
    this.shotElapsed=0
    if(this.dialogue.state==='closed'){this.finish(false);return}
    this.dialogue.advance() // closes and calls onDone -> finish(false) on the last line
    if(this.state==='playing')this.syncShot()
  }
  view(){return this.dialogue.current()}
  advance(){
    if(this.state!=='playing')return false
    const ok=this.dialogue.advance()
    if(this.state==='playing')this.syncShot()
    return ok
  }
  choose(index){
    if(this.state!=='playing')return false
    return this.dialogue.choose(index)
  }
  skip(){
    if(this.state!=='playing'||!this.skippable)return false
    this.dialogue.cancel()
    return this.finish(true)
  }
  // Test/debug: end the running cinematic as finished.
  complete(){
    if(this.state!=='playing')return false
    this.dialogue.cancel()
    return this.finish(false)
  }
  finish(skipped){
    if(this.finished||this.state!=='playing')return false
    this.finished=true
    const done=this.onDone
    const flags=[]
    const skipFlag=this.definition?.skipFlag
    if(skipped&&skipFlag&&this.story){
      if(this.story.setFlag(skipFlag,'skip:'+this.id))flags.push(skipFlag)
    }
    const result={id:this.id,skipped:!!skipped,flags}
    this.state='done'
    this.lastResult=result
    this.onDone=null
    this.dialogue.cancel()
    if(done)done(result)
    return true
  }
  reset(){
    this.state='idle'
    this.id=null
    this.finished=false
    this.onDone=null
    this.definition=null
    this.shots=[]
    this.shotIndex=0
    this.shotElapsed=0
  }
}
