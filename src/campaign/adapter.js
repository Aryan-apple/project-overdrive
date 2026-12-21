// StradaAdapter: the ONLY campaign file that calls the Strada hub or touches
// STRADA-owned pages. It mounts the #campaign DOM layer (outside #hud/#overlay),
// starts the existing time trial with app.restart(), and reads app.state.
const STYLE=`
#campaign{position:fixed;inset:0;z-index:4;pointer-events:none;font-family:Bahnschrift,"Segoe UI",Arial,sans-serif;color:#e9edf0}
#campaign button{pointer-events:auto;font:inherit;cursor:pointer}
#campaign .od-stage{position:absolute;inset:0;z-index:0;overflow:hidden;background:#05080d;pointer-events:none}
#campaign .od-stage[hidden]{display:none}
#campaign .od-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#campaign .od-stage-back{z-index:1}
#campaign .od-stage-front{z-index:2}
#campaign .od-stage.od-stage-live{inset:auto;right:22px;top:calc(9vh + 58px);left:auto;bottom:auto;width:min(420px,30vw);height:auto;aspect-ratio:16/9;background:#05080d55;border:1px solid #2a3a44;box-shadow:0 10px 30px #000b;overflow:hidden;z-index:5}
#campaign .od-stage.od-stage-live .od-stage-back{display:none}
#campaign .od-bar{position:absolute;left:0;right:0;height:0;background:#04070acc;transition:height .22s ease;z-index:6}
#campaign .od-bar.top{top:0}#campaign .od-bar.bottom{bottom:0}
#campaign.od-cine .od-bar{height:9vh}
#campaign .od-card{position:absolute;z-index:7;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,90vw);background:#0b1318f2;border:1px solid #2a3a44;border-left:4px solid #e0452f;padding:26px 30px;box-shadow:0 18px 60px #000a;pointer-events:auto}
#campaign .od-card[hidden]{display:none}
#campaign .od-kicker{font-size:12px;letter-spacing:.18em;color:#e0452f;margin:0 0 6px}
#campaign .od-title{font-size:30px;line-height:1.1;margin:0 0 12px;letter-spacing:.02em;text-transform:uppercase}
#campaign .od-title.pass{color:#7fd6a4}#campaign .od-title.fail{color:#ef7b6a}
#campaign .od-lines{margin:0 0 18px;padding:0;list-style:none;font-size:16px;line-height:1.45;color:#c9d2d8}
#campaign .od-lines li{margin:0 0 6px}
#campaign .od-actions{display:flex;gap:10px;flex-wrap:wrap}
#campaign .od-actions button{padding:10px 18px;background:#1c2a32;color:#e9edf0;border:1px solid #38505c;font-size:15px;letter-spacing:.04em}
#campaign .od-actions button.primary{background:#e0452f;border-color:#e0452f;color:#fff;font-weight:600}
#campaign .od-actions button:hover{filter:brightness(1.12)}
#campaign .od-sub{position:absolute;z-index:7;left:50%;bottom:11vh;transform:translateX(-50%);width:min(760px,92vw);background:#070c10e6;border-left:3px solid #8a98a6;padding:12px 16px 14px;pointer-events:auto}
#campaign .od-sub[hidden]{display:none}
#campaign .od-sub .od-speaker{font-size:12px;letter-spacing:.14em;margin:0 0 4px}
#campaign .od-sub .od-text{font-size:19px;line-height:1.35;margin:0}
#campaign .od-sub .od-action{font-size:13px;font-style:italic;color:#93a1ab;margin:4px 0 0}
#campaign .od-sub .od-prompt{font-size:12px;color:#93a1ab;margin:8px 0 4px}
#campaign .od-sub .od-choices{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
#campaign .od-sub .od-choices button{padding:8px 14px;background:#1c2a32;border:1px solid #38505c;color:#e9edf0;font-size:15px}
#campaign .od-skip{position:absolute;z-index:8;right:22px;top:calc(9vh + 14px);pointer-events:auto;padding:8px 14px;background:#0b1318e6;border:1px solid #38505c;color:#c9d2d8;font-size:13px}
#campaign .od-hint{position:absolute;z-index:8;left:50%;bottom:2.2vh;transform:translateX(-50%);font-size:13px;letter-spacing:.06em;color:#b9c4cb;background:#070c10cc;padding:4px 10px}
#campaign .od-debug{position:absolute;z-index:9;left:14px;top:14px;width:min(360px,46vw);background:#05090be8;border:1px solid #2f6b4f;padding:10px 12px;font:12px/1.4 Consolas,"Courier New",monospace;color:#cfe6d8;pointer-events:auto;max-height:92vh;overflow:auto}
#campaign .od-debug[hidden]{display:none}
#campaign .od-debug b{color:#7fd6a4}
#campaign .od-debug .row2{white-space:pre-wrap;word-break:break-word;margin:6px 0}
#campaign .od-debug .od-dbuttons{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
#campaign .od-debug .od-dbuttons button{padding:5px 8px;font-size:11px;background:#122019;border:1px solid #2f6b4f;color:#cfe6d8}
#campaign .od-badge{position:absolute;z-index:5;right:16px;bottom:16px;font-size:11px;letter-spacing:.08em;color:#c9d2d8aa;background:#070c10aa;padding:3px 8px}
#campaign .od-select{position:absolute;z-index:7;inset:3.5vh 6vw;background:#080f14f7;border:1px solid #2a3a44;border-top:3px solid #e0452f;box-shadow:0 22px 70px #000c;padding:20px 26px 24px;overflow:auto;pointer-events:auto;display:flex;flex-direction:column}
#campaign .od-select[hidden]{display:none}
#campaign .od-select .od-shead{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px}
#campaign .od-select .od-shead h2{margin:0;font-size:26px;letter-spacing:.04em;text-transform:uppercase}
#campaign .od-select .od-shead .od-close{padding:8px 14px;background:#1c2a32;border:1px solid #38505c;color:#e9edf0;font-size:13px}
#campaign .od-select .od-chapter{border-top:1px solid #22323c;padding:12px 0 6px}
#campaign .od-select .od-chapter h3{margin:0 0 8px;font-size:16px;letter-spacing:.1em;text-transform:uppercase;color:#e9edf0}
#campaign .od-select .od-chapter h3 small{font-weight:400;font-size:12px;letter-spacing:.04em;color:#93a1ab;margin-left:8px;text-transform:none}
#campaign .od-select .od-mrow{display:flex;align-items:center;gap:12px;padding:7px 8px;border:1px solid transparent}
#campaign .od-select .od-mrow:hover{border-color:#22323c;background:#0d171d}
#campaign .od-select .od-mrow .od-mid{width:58px;font:12px Consolas,"Courier New",monospace;color:#93a1ab}
#campaign .od-select .od-mrow .od-mname{flex:1;min-width:0;font-size:15px}
#campaign .od-select .od-mrow .od-mname small{display:block;color:#93a1ab;font-size:12px}
#campaign .od-select .od-mrow .od-mbest{width:130px;text-align:right;font:12px Consolas,"Courier New",monospace;color:#c9d2d8}
#campaign .od-select .od-mrow .od-mstate{width:86px;text-align:center;font-size:11px;letter-spacing:.1em;text-transform:uppercase;padding:3px 6px;border:1px solid #38505c;color:#93a1ab}
#campaign .od-select .od-mrow .od-mstate.available{color:#9fd3ff;border-color:#3b6ea5}
#campaign .od-select .od-mrow .od-mstate.complete{color:#7fd6a4;border-color:#2f6b4f}
#campaign .od-select .od-mrow .od-mstate.locked{opacity:.75}
#campaign .od-select .od-mrow button{padding:6px 14px;min-width:96px;background:#1c2a32;border:1px solid #38505c;color:#e9edf0;font-size:13px}
#campaign .od-select .od-mrow button.primary{background:#e0452f;border-color:#e0452f;color:#fff;font-weight:600}
#campaign .od-select .od-mrow button:disabled{opacity:.4;cursor:default}
`
export class StradaAdapter{
  constructor(app){
    this.app=app
    this.campaign=null
    this.campaignMission=false
    this.root=null
    this.cardEl=null
    this.subEl=null
    this.skipEl=null
    this.hintEl=null
    this.bars=[]
    if(typeof document!=='undefined')this.mount()
  }
  mount(){
    let style=document.getElementById('campaign-style')
    if(!style){style=document.createElement('style');style.id='campaign-style';style.textContent=STYLE;document.head.appendChild(style)}
    let root=document.getElementById('campaign')
    if(!root){root=document.createElement('div');root.id='campaign';document.body.appendChild(root)}
    this.root=root
    root.innerHTML='<div class="od-stage" hidden><canvas class="od-stage-back"></canvas><canvas class="od-stage-front"></canvas></div>'+
      '<div class="od-bar top"></div><div class="od-bar bottom"></div>'+
      '<div class="od-select" hidden></div>'+
      '<div class="od-card" hidden></div><button class="od-skip" hidden>Skip</button>'+
      '<div class="od-sub" hidden></div><div class="od-hint" hidden></div>'+
      '<div class="od-badge" hidden>M2 framework</div><div class="od-debug" hidden></div>'
    this.stageEl=root.querySelector('.od-stage')
    this.selectEl=root.querySelector('.od-select')
    this.bars=[...root.querySelectorAll('.od-bar')]
    this.cardEl=root.querySelector('.od-card')
    this.subEl=root.querySelector('.od-sub')
    this.skipEl=root.querySelector('.od-skip')
    this.hintEl=root.querySelector('.od-hint')
    this.badgeEl=root.querySelector('.od-badge')
    this.debugEl=root.querySelector('.od-debug')
    root.addEventListener('click',e=>{
      const b=e.target.closest?.('button[data-campaign-action]')
      if(b&&this.campaign){e.preventDefault();this.campaign.action(b.dataset.campaignAction);return}
      const c=e.target.closest?.('button[data-campaign-choice]')
      if(c&&this.campaign){e.preventDefault();this.campaign.choose(Number(c.dataset.campaignChoice))}
    })
  }
  setCampaign(manager){this.campaign=manager}
  // Only the framework calls this. STRADA free play stays unchanged when false.
  setCampaignMission(on){this.campaignMission=!!on;this.app.campaignMission=this.campaignMission}
  ready(){return !!this.app.ready&&!!this.app.state}
  driveState(){
    const s=this.app.state
    if(!s)return {ready:false}
    return {
      ready:!!this.app.ready,mode:s.mode,racing:!!s.racing,competing:!!s.competing,
      finished:!!s.finished,timing:Number.isFinite(s.timing)?s.timing:0,
      d:Number.isFinite(s.d)?s.d:0,started:!!s.started,kmh:Number.isFinite(s.kmh)?s.kmh:0,
      wrecked:!!s.wrecked,place:s.race?.place??null,total:s.race?.total??null,
      carId:s.carId
    }
  }
  // Start the existing STRADA time trial. No driving code is changed.
  startTrial({distance=0}={}){
    const app=this.app
    if(!app?.ready)return false
    this.setCampaignMission(true)
    app.restart(distance,'trial')
    app.invalidate?.()
    return true
  }
  startRace(){
    const app=this.app
    if(!app?.ready)return false
    this.setCampaignMission(true)
    app.restart(0,'race')
    app.invalidate?.()
    return true
  }
  cue(name){try{this.app.audio?.cue?.(name)}catch{}}
  selectCar(id){return this.app.select(id)}
  hideStradaHud(hide){if(this.app.hud?.root)this.app.hud.root.hidden=!!hide}

  // view: {phase, card, subtitle, cinematic, letterbox, skipLabel, hint}
  render(view){
    if(!this.root)return
    const {card,subtitle,letterbox,skip,hint,phase,select}=view
    this.root.classList.toggle('od-cine',!!letterbox)
    if(select){
      this.selectEl.innerHTML='<div class="od-shead"><h2>Project Overdrive — Missions</h2><button class="od-close" data-campaign-action="close-select">Close (Esc)</button></div>'+
        select.chapters.map(ch=>'<section class="od-chapter">'+
          '<h3>'+ch.name+'<small>'+(ch.unlocked?(ch.missions.filter(m=>m.state==='complete').length+' / '+ch.missions.length+' complete'):'Locked — finish '+ch.requiresText)+'</small></h3>'+
          ch.missions.map(m=>'<div class="od-mrow">'+
            '<span class="od-mid">'+m.id+'</span>'+
            '<span class="od-mname">'+m.name+'<small>'+m.place+'</small></span>'+
            '<span class="od-mbest">'+m.bestText+'</span>'+
            '<span class="od-mstate '+m.state+'">'+m.state+'</span>'+
            '<button data-campaign-action="start-mission:'+m.id+'"'+(m.canStart?(m.state==='complete'?'':' class="primary"'):' disabled')+'>'+m.buttonLabel+'</button>'+
          '</div>').join('')+
        '</section>').join('')
      this.selectEl.setAttribute('tabindex','0')
      this.selectEl.setAttribute('aria-label','Mission list. Use arrow keys or Page Up and Page Down to scroll.')
      this.selectEl.hidden=false
      this.cardEl.hidden=true
    }else{
      this.selectEl.hidden=true
      this.selectEl.innerHTML=''
    }
    if(card){
      const titleClass=card.titleClass||''
      this.cardEl.innerHTML='<p class="od-kicker">'+(card.kicker||'')+'</p>'+
        '<h2 class="od-title '+titleClass+'">'+(card.title||'')+'</h2>'+
        '<ul class="od-lines">'+(card.lines||[]).map(l=>'<li>'+l+'</li>').join('')+'</ul>'+
        (card.actions?.length?'<div class="od-actions">'+card.actions.map(a=>
          '<button data-campaign-action="'+a.action+'"'+(a.primary?' class="primary"':'')+(a.disabled?' disabled':'')+'>'+a.label+'</button>').join('')+'</div>':'')
      this.cardEl.hidden=false
    }else{
      this.cardEl.hidden=true
      this.cardEl.innerHTML=''
    }
    if(subtitle){
      const shown=subtitle.visibleText!=null?subtitle.visibleText:(subtitle.text||'')
      this.subEl.innerHTML=(subtitle.speaker?'<p class="od-speaker" style="color:'+(subtitle.colour||'#8a98a6')+'">'+subtitle.speaker+'</p>':'')+
        (subtitle.action?'<p class="od-action">'+subtitle.action+'</p>':'')+
        '<p class="od-text">'+shown+'</p>'+
        (subtitle.prompt?'<p class="od-prompt">'+subtitle.prompt+'</p>':'')+
        (subtitle.choices?.length?'<div class="od-choices">'+subtitle.choices.map(c=>
          '<button data-campaign-choice="'+c.index+'">'+(c.index+1)+'. '+c.text+'</button>').join('')+'</div>':'')
      this.subEl.hidden=false
      this.subEl.style.borderLeftColor=subtitle.colour||'#8a98a6'
    }else{
      this.subEl.hidden=true
      this.subEl.innerHTML=''
    }
    if(skip){
      this.skipEl.hidden=false
      this.skipEl.textContent=skip.label||'Skip'
      this.skipEl.dataset.campaignAction=skip.action
      this.skipEl.setAttribute('data-campaign-action',skip.action)
    }else{
      this.skipEl.hidden=true
    }
    if(hint){
      this.hintEl.hidden=false
      this.hintEl.textContent=hint
    }else this.hintEl.hidden=true
    this.badgeEl.hidden=phase==='story'&&!view.debugOpen
    this.badgeEl.textContent='L missions · F9 debug'
  }
  // Keyboard scroll for the mission list (select phase). Returns scrollTop.
  scrollSelect(dir){
    const el=this.selectEl
    if(!el||el.hidden)return false
    const page=Math.max(80,Math.round(el.clientHeight*0.8))
    if(dir==='down')el.scrollTop+=90
    else if(dir==='up')el.scrollTop-=90
    else if(dir==='page-down')el.scrollTop+=page
    else if(dir==='page-up')el.scrollTop-=page
    else if(dir==='top')el.scrollTop=0
    else if(dir==='bottom')el.scrollTop=el.scrollHeight
    else return false
    return el.scrollTop
  }
  showDevicePixel(){}
  destroy(){
    this.root?.remove()
    document.getElementById('campaign-style')?.remove()
  }
}
