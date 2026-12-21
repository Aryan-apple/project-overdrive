// DialogueManager: data-only scenes, lines and choices.
// Rules: docs/knowledge/narrative/dialogue-framework.md and
// docs/knowledge/narrative/character-interaction-matrix.md section 5.
// Pure module: no DOM. The adapter draws the returned view.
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
  }
  open(scene,{onDone=null}={}){
    if(!scene||!Array.isArray(scene.lines))return false
    this.close()
    this.scene=scene
    this.story.registerScene(scene.id)
    if(scene.seenFlag)this.story.setFlag(scene.seenFlag,'scene:'+scene.id)
    this.onDone=onDone
    this.index=-1
    this.reply=null
    this.pendingChoice=null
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
      }else{
        this.pendingChoice=null
        this.state='open'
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
    if(done)done({id,skipped:false})
    return false
  }
  advance(){
    if(this.state==='closed')return false
    if(this.state==='choice')return false // choices wait for choose()
    if(this.reply){return this.next()}
    return this.next()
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
    let speakerLabel
    try{
      speakerLabel=this.characters.label(line.speaker)
    }catch{return null}
    if(!speakerLabel){this.lastError='Unknown speaker: '+line.speaker;return null}
    const choice=this.state==='choice'&&this.pendingChoice?this.pendingChoice.choice:null
    return {
      sceneId:this.scene.id,context:this.scene.context||'drive',
      speaker:speakerLabel,colour:this.characters.accent(line.speaker),
      text:line.text||'',action:line.action||null,mood:line.mood||null,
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
