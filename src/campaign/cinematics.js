// CinematicManager: short authored sequences over the dialogue runner.
// M2 has no camera-track playback. A cinematic is a text card with letterbox.
// Finish and skip both fire once and set the same flag. The manager never
// writes story flags itself: it calls onDone({id,skipped,flags}) and the
// mission/framework applies them.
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
  }
  play(id,{onDone=null}={}){
    if(this.state==='playing')return false
    const scene=typeof id==='string'?this.scenes[id]:id
    if(!scene)return false
    this.id=scene.id
    this.lockControl=scene.lockControl!==false
    this.skippable=scene.skippable!==false
    this.finished=false
    this.onDone=onDone
    this.lastResult=null
    this.state='playing'
    const opened=this.dialogue.open(scene,{onDone:()=>this.finish(false)})
    if(!opened&&this.state==='playing')this.finish(false)
    return true
  }
  get scene(){return this.dialogue.scene}
  view(){return this.dialogue.current()}
  advance(){
    if(this.state!=='playing')return false
    return this.dialogue.advance()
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
    const result={id:this.id,skipped:!!skipped,flags:[]}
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
  }
}
