// DebugOverlay: F9 panel for Milestone 2. DOM only, writes inside #campaign.
// Shows story state, mission state machine, transition mode, save state and
// test buttons. Test buttons only act on TEST-01; they never unlock canon story.
export class DebugOverlay{
  constructor(framework,{enabled=false,open=false}={}){
    this.fw=framework
    this.enabled=!!enabled
    this.open=!!open&&this.enabled
    this.lastAt=0
  }
  get el(){return this.fw.adapter?.debugEl||null}
  toggle(){
    if(!this.enabled)return false
    this.open=!this.open
    this.render(true)
    return this.open
  }
  hide(){this.open=false;this.render(true)}
  buttons(){
    const fw=this.fw,m=fw.missions
    const out=[]
    if(fw.debugEnabled){
      if(fw.phase==='story'&&m.state==='IDLE'){out.push(['open-select','Mission select (L)']);out.push(['start-test','Start TEST-01'])}
      if(fw.phase==='briefing'||fw.phase==='cinematic')out.push(['skip-intro','Skip scene'])
      if(fw.phase==='gameplay')out.push(['force-finish','Force finish (test)'])
      if(fw.phase==='gameplay'&&fw.dialogue.state!=='closed')out.push(['skip-talk','Skip talk'])
      if(fw.phase==='result'&&m.state==='FAILED')out.push(['retry','Retry'])
      if(m.canSkipAfterFails())out.push(['skip-mission','Assisted pass'])
      if(fw.phase!=='story')out.push(['abandon','Abandon'])
      out.push(['reset-save','Reset save'])
      out.push(['clear-test','Clear test save'])
    }
    return out
  }
  render(force=false){
    const el=this.el
    if(!el)return
    if(!this.enabled||!this.open){el.hidden=true;return}
    const now=Date.now()
    if(!force&&now-this.lastAt<180)return
    this.lastAt=now
    const fw=this.fw,s=fw.story,m=fw.missions,st=fw.adapter?.driveState?.()||{}
    const flags=Object.keys(s.flags).filter(k=>s.flags[k])
    const save=fw.saveStore
    const run=fw.saveData?.run
    const lines=[
      ['phase',fw.phase+'  (transition '+fw.transitions.mode+')'],
      ['story', 'chapter '+s.chapter+'  mission '+(s.mission||'null')+'  ending '+(s.ending||'null')],
      ['mission', m.state+'  '+(m.missionId||'-')+'  cp '+m.checkpoint+'  tries '+m.attempts],
      ['drive', st.mode?(st.mode+'  racing='+st.racing+'  started='+st.started+'  kmh='+Math.round(st.kmh)+'  t='+(st.timing||0).toFixed(2)):'not ready'],
      ['flags', flags.length?flags.join(', '):'(none)'],
      ['cast', fw.characters?.slotsList?.().filter(s=>!s.sharedFrom).map(s=>s.role+':'+s.characterId+' ('+s.source+', '+s.anim+')').join('  ')||'(none)'],
      ['save', save.key+' v'+fw.saveData.version+'  '+(save.lastWrite?(save.lastWrite.ok?'written '+new Date(save.lastWrite.at).toISOString().slice(11,19):'ERROR '+save.lastWrite.error):'not written yet')],
      ['run', run?JSON.stringify({id:run.id,phase:run.phase,state:run.state,cp:run.checkpoint}):'(none)'],
      ['last', fw.lastSaveNote||'-']
    ]
    el.innerHTML='<b>OVERDRIVE · M2 FRAMEWORK DEBUG</b>'+
      lines.map(([k,v])=>'<div class="row2"><b>'+k+':</b> '+String(v??'').replace(/</g,'&lt;')+'</div>').join('')+
      '<div class="od-dbuttons">'+this.buttons().map(([a,l])=>'<button data-campaign-action="'+a+'">'+l+'</button>').join('')+'</div>'
    el.hidden=false
  }
}
