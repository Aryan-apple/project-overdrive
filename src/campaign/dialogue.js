// DialogueManager: data-only scenes, lines and choices.
// Rules: docs/knowledge/narrative/dialogue-framework.md and
// docs/knowledge/narrative/character-interaction-matrix.md section 5.
// Pure module: no DOM. The adapter draws the returned view.
// Text is revealed at a fixed character rate by tick(dt). Lines wait for
// advance() unless the scene asks for autoAdvance (drive-and-talk radio).
export const REVEAL_RATE=46 // characters per second
export const HOLD_BASE=1.6 // seconds after a line is fully revealed
export const HOLD_PER_CHAR=0.028

export class DialogueManager{
  constructor({story,characters}){
    this.story=story
    this.characters=characters
    this.state='closed'
    this.scene=null
    this.index=0
    this.reply=null
    this.pendingChoice=null
    this.onDone=null
    this.lastError=null
    this.autoAdvance=false
    this.reveal={chars:0,total:0,time:0,hold:0,complete:true}
  }
  open(scene,{onDone=null,autoAdvance=scene?.autoAdvance===true}={}){
    if(!scene||!Array.isArray(scene.lines))return false
    this.close()
    this.scene=scene
    this.story.registerScene(scene.id)
    if(scene.seenFlag)this.story.setFlag(scene.seenFlag,'scene:'+scene.id)
    this.onDone=onDone
    this.index=-1
    this.reply=null
    this.pendingChoice=null
    this.autoAdvance=!!autoAdvance
    this.state='open'
    return this.next()
  }
  close(){
    this.state='closed'
    this.scene=null
    this.index=0
    this.reply=null
    this.pendingChoice=null
    this.onDone=null
    this.autoAdvance=false
    this.reveal={chars:0,total:0,time:0,hold:0,complete:true}
  }
  resetReveal(text,complete=false){
    const total=(text||'').length
    this.reveal={chars:complete?total:0,total,time:0,hold:0,complete:complete||total===0}
  }
  skipLine(line){
    if(line.requiresFlag&&!this.story.has(line.requiresFlag))return true
    if(line.blockedByFlag&&this.story.has(line.blockedByFlag))return true
    return false
  }
  applyLineFlags(line){
    if(line.flag)this.story.setFlag(line.flag,'line:'+this.scene.id)
    if(Array.isArray(line.set))for(const f of line.set)this.story.setFlag(f,'line:'+this.scene.id)
  }
  next(){
    const scene=this.scene
    if(!scene)return false
    // Find the next line that passes its flag gates.
    for(let i=this.index+1;i<scene.lines.length;i++){
      const line=scene.lines[i]
      if(this.skipLine(line))continue
      this.index=i
      this.reply=null
      this.applyLineFlags(line)
      if(line.choice&&Array.isArray(line.choice.options)&&line.choice.options.length){
        this.pendingChoice={nodeId:scene.id+'@'+i,line,choice:line.choice}
        this.state='choice'
        this.resetReveal(line.text||'',true)
      }else{
        this.pendingChoice=null
        this.state='open'
        this.resetReveal(line.text||'',line.speaker==null)
      }
      return true
    }
    // End of scene.
    if(scene.doneFlag)this.story.setFlag(scene.doneFlag,'scene:'+scene.id)
    const done=this.onDone
    this.state='closed'
    const id=scene.id
    this.scene=null
    this.onDone=null
    this.pendingChoice=null
    this.reply=null
    this.autoAdvance=false
    if(done)done({id,skipped:false})
    return false
  }
  advance(){
    if(this.state==='closed')return false
    if(this.state==='choice')return false // choices wait for choose()
    return this.next()
  }
  // Timed reveal. With autoAdvance on (drive-and-talk) the line also moves on
  // after the hold time, so the player can keep driving.
  tick(dt=0){
    if(this.state==='closed'||!this.scene)return
    if(!(dt>0))return
    if(this.state==='choice')return
    const rev=this.reveal
    if(!rev.complete){
      rev.time+=dt
      const chars=Math.floor(rev.time*REVEAL_RATE)
      if(chars>=rev.total){rev.chars=rev.total;rev.complete=true}
      else rev.chars=chars
      return
    }
    if(!this.autoAdvance)return
    rev.hold+=dt
    if(rev.hold>=HOLD_BASE+HOLD_PER_CHAR*rev.total)this.advance()
  }
  choose(index){
    if(this.state!=='choice'||!this.pendingChoice)return false
    const {nodeId,choice}=this.pendingChoice
    if(!Number.isInteger(index)||index<0||index>=choice.options.length)return false
    const option=choice.options[index]
    this.story.recordChoice(nodeId,index)
    if(option.flag)this.story.setFlag(option.flag,'choice:'+nodeId)
    this.pendingChoice=null
    this.state='open'
    if(option.reply&&option.reply.text){
      this.reply={...option.reply,isReply:true,choice:null,requiresFlag:null,blockedByFlag:null}
      this.resetReveal(option.reply.text)
    }
    return true
  }
  // Close the scene without calling onDone. Used by cinematic skip.
  cancel(){
    this.close()
  }
  current(){
    if(this.state==='closed'||!this.scene)return null
    const line=this.reply||this.scene.lines[this.index]
    if(!line)return null
    let speakerLabel=null,colour='#8a98a6'
    if(line.speaker!=null){
      try{
        speakerLabel=this.characters.label(line.speaker)
      }catch{return null}
      if(!speakerLabel){this.lastError='Unknown speaker: '+line.speaker;return null}
      colour=this.characters.accent(line.speaker)
    }
    const choice=this.state==='choice'&&this.pendingChoice?this.pendingChoice.choice:null
    const text=line.text||''
    const total=this.reveal.total||text.length
    const shown=this.reveal.complete?text:text.slice(0,Math.min(this.reveal.chars,total))
    return {
      sceneId:this.scene.id,context:this.scene.context||'drive',
      speaker:speakerLabel,colour,
      text,visibleText:shown,reveal:{chars:this.reveal.complete?text.length:this.reveal.chars,total,complete:!!this.reveal.complete},
      action:line.action||null,mood:line.mood||null,
      reply:!!this.reply,isChoice:!!choice,
      prompt:choice?.prompt||null,
      choices:choice?choice.options.map((o,i)=>({index:i,text:o.text,tone:o.tone||'serious'})):[]
    }
  }
  // Debug/test helper: complete the scene even if it has a pending choice.
  forceFinish(){
    if(this.state==='closed'||!this.scene)return false
    const scene=this.scene
    if(scene.doneFlag)this.story.setFlag(scene.doneFlag,'scene:'+scene.id)
    const done=this.onDone
    const id=scene.id
    this.state='closed'
    this.scene=null
    this.onDone=null
    this.pendingChoice=null
    this.reply=null
    if(done)done({id,skipped:true})
    return true
  }
}
