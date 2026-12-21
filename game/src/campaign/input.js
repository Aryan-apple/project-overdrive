// CampaignInput: key routing for the campaign layer. Capture phase, so STRADA
// Input/Menu never see a key the campaign UI consumed. Space is never used.
export class CampaignInput{
  constructor(framework){
    this.fw=framework
    this.onKey=this.onKey.bind(this)
    if(typeof window!=='undefined')window.addEventListener('keydown',this.onKey,true)
  }
  onKey(e){
    const fw=this.fw
    if(!fw||!fw.ready)return
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.target?.closest?.('input,textarea,select,[contenteditable]'))return
    const code=e.code
    if(code==='F9'){
      if(!fw.debugEnabled)return
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.action('toggle-debug')
      return
    }
    // Mission select: free key L opens and closes it, outside STRADA menus.
    if(code==='KeyL'&&!fw.app?.menu?.page&&(fw.phase==='story'||fw.phase==='select')){
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.action(fw.phase==='select'?'close-select':'open-select')
      return
    }
    if(fw.phase==='select'){
      // Keyboard scroll of the mission list: arrows, page keys, Home and End.
      const scrolls={ArrowDown:'down',ArrowUp:'up',PageDown:'page-down',PageUp:'page-up',Home:'top',End:'bottom'}
      if(code in scrolls){
        e.preventDefault();e.stopPropagation()
        if(!e.repeat)fw.scrollSelect(scrolls[code])
        return
      }
    }
    if(!fw.consumesKeys())return
    if(fw.phase==='gameplay'&&fw.dialogue.state!=='closed'&&code==='KeyX'){
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.action('skip-talk')
      return
    }
    if(code==='Escape'&&fw.phase==='select'){
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.action('close-select')
      return
    }
    if(code==='Enter'||code==='KeyE'||code==='Space'){
      if(code==='Space')return // handbrake stays STRADA
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.advance()
      return
    }
    if(code==='Digit1'||code==='Numpad1'||code==='Digit2'||code==='Numpad2'){
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.choose(code.endsWith('1')?0:1)
      return
    }
    if(code==='KeyR'){
      e.preventDefault();e.stopPropagation()
      if(!e.repeat)fw.action('retry')
      return
    }
    if(code==='Escape'){
      // Cards with an explicit back action consume Esc; otherwise STRADA pause.
      if(fw.phase==='briefing'){
        e.preventDefault();e.stopPropagation()
        if(!e.repeat)fw.action('abandon')
      }
      return
    }
  }
  destroy(){window.removeEventListener('keydown',this.onKey,true)}
}
