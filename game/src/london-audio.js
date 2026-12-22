// London street audio layer (Chat 7 lane, new file, no shared edits).
// Procedural Web Audio only: no sample files, 0 draws, 0 tris. Three layers:
//   1. district beds  - traffic wash, City hum, Docklands dock water/hum,
//      tunnel hum under `s.under` (chunks are derived from d in metres);
//   2. Half Light murmur near d 0-30 m (pub on the left, warm band);
//   3. seeded one-shots - cab pass-by, distant siren, dock clank, air brake.
// Wiring (one line in AudioDirector.update, after `const packet=state.sample(s,camera)`):
//   londonAudio(this,s,camera)
// Import in audio.js: import {londonAudio} from './london-audio.js'
// The helper lazily builds the graph on the first running frame and is a no-op
// without an AudioContext. It follows prefs.muted / prefs.sfx and pause.
export const LONDON_LOOP=3300
export const LONDON_DISTRICTS=[
  {from:0,to:250,name:'halfLight',wash:.32,hum:.05,dock:0},
  {from:250,to:560,name:'westminster',wash:.42,hum:.06,dock:0},
  {from:560,to:960,name:'westminster',wash:.38,hum:.10,dock:0},
  {from:960,to:1500,name:'southbank',wash:.34,hum:.05,dock:.10},
  {from:1500,to:1900,name:'city',wash:.28,hum:.22,dock:0},
  {from:1900,to:2300,name:'city',wash:.30,hum:.24,dock:.05},
  {from:2300,to:2830,name:'docklands',wash:.16,hum:.10,dock:.34},
  {from:2830,to:3300,name:'camden',wash:.30,hum:.08,dock:.04},
]
const wrap=d=>((d%LONDON_LOOP)+LONDON_LOOP)%LONDON_LOOP
export function londonZone(d){
  const x=wrap(d)
  return LONDON_DISTRICTS.find(z=>x>=z.from&&x<z.to)||LONDON_DISTRICTS[0]
}
// Returns bed gains, already shaped by rain, tunnel and district.
export function londonBed(d,{rain=1,under=0,muted=false}={}){
  const z=londonZone(d)
  const open=Math.max(0,1-under)
  return {
    zone:z.name,
    wash:z.wash*(.7+.3*rain)*open,
    hum:z.hum*open*.8+.18*under,
    dock:z.dock*open,
    tunnel:under,
    halfLight:z.name==='halfLight'?Math.max(0,1-wrap(d)/30):0,
  }
}
// Deterministic event clock. Returns the next event after `time` (seconds) and
// its kind; seeded by index so no Math.random is used at runtime.
const EVENTS=[
  {kind:'cab',gap:19,level:.5},
  {kind:'siren',gap:63,level:.22},
  {kind:'clank',gap:41,level:.3},
  {kind:'brake',gap:37,level:.28},
]
export function londonEvent(time,d){
  const x=wrap(d),i=Math.max(0,Math.floor(time/EVENTS[0].gap)),z=londonZone(d).name
  let best=null
  for(const e of EVENTS){
    if(e.kind==='clank'&&z!=='docklands'&&z!=='southbank')continue
    if(e.kind==='brake'&&(z==='docklands'||z==='camden'))continue
    if(e.kind==='siren'&&x>250&&x<560)continue
    const n=Math.floor(time/e.gap)
    let seed=((n+1)*2654435761+i*40503)>>>0
    seed=(seed^(seed>>>13))*1274126177>>>0
    const frac=(seed>>>8)/16777216
    const at=(n+1)*e.gap+frac*e.gap*.5
    if(!best||at<best.at)best={at,kind:e.kind,level:e.level,gain:e.level*(1-(at-time)/e.gap)}
  }
  return best
}

class LondonAudio{
  constructor(ac,out){
    this.ac=ac;this.out=out;this.ok=false;this.next=0
    if(!ac||!out)return
    try{
      const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
      const ch=noise.getChannelData(0)
      let b1=0,b2=0
      for(let i=0;i<ch.length;i++){
        const w=(Math.sin(i*12.9898)*43758.5453)%1
        b1=.98*b1+.02*w;b2=.995*b2+.005*w
        ch[i]=b1*3.2+b2*6
      }
      this.noise=noise
      const mk=(type,freq,q,gain)=>{
        const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q
        const g=ac.createGain();g.gain.value=gain
        f.connect(g);g.connect(out);return {f,g}
      }
      const src=()=>{const s=ac.createBufferSource();s.buffer=noise;s.loop=true;s.start();return s}
      const wash=mk('lowpass',420,.4,0),hum=mk('bandpass',92,1.4,0),dock=mk('bandpass',260,2.2,0),pub=mk('bandpass',640,.9,0)
      src().connect(wash.f);src().connect(dock.f)
      // road wash modulation (slow swell)
      const swell=ac.createOscillator();swell.frequency.value=.07
      const swellG=ac.createGain();swellG.gain.value=.06
      swell.connect(swellG);swellG.connect(wash.g.gain);swell.start()
      // hum: two detuned low oscillators
      for(const [f,g] of [[55,.6],[82.5,.35]]){
        const o=ac.createOscillator();o.type='sine';o.frequency.value=f
        const og=ac.createGain();og.gain.value=g;o.connect(og);og.connect(hum.f);o.start()
      }
      // pub murmur: band noise plus slow random-ish amplitude
      const pubDrone=ac.createOscillator();pubDrone.frequency.value=.31
      const pubDroneG=ac.createGain();pubDroneG.gain.value=.10
      pubDrone.connect(pubDroneG);pubDroneG.connect(pub.g.gain);pubDrone.start()
      src().connect(pub.f)
      this.beds={wash,hum,dock,pub}
      this.ok=true
    }catch{this.ok=false}
  }
  oneShot(kind,level){
    const ac=this.ac,t=ac.currentTime
    try{
      if(kind==='cab'){
        const s=ac.createBufferSource();s.buffer=this.noise
        const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=1.1
        f.frequency.setValueAtTime(760,t);f.frequency.exponentialRampToValueAtTime(230,t+1.1)
        const g=ac.createGain();g.gain.setValueAtTime(.0001,t)
        g.gain.exponentialRampToValueAtTime(.16*level+.01,t+.28);g.gain.exponentialRampToValueAtTime(.0001,t+1.25)
        s.connect(f);f.connect(g);g.connect(this.out);s.start(t);s.stop(t+1.3)
      }else if(kind==='siren'){
        const o=ac.createOscillator();o.type='triangle'
        o.frequency.setValueAtTime(640,t);o.frequency.linearRampToValueAtTime(880,t+.7)
        o.frequency.linearRampToValueAtTime(640,t+1.5);o.frequency.linearRampToValueAtTime(880,t+2.2)
        const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1100
        const g=ac.createGain();g.gain.setValueAtTime(.0001,t)
        g.gain.exponentialRampToValueAtTime(.05*level+.002,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+2.6)
        o.connect(f);f.connect(g);g.connect(this.out);o.start(t);o.stop(t+2.7)
      }else if(kind==='clank'){
        const o=ac.createOscillator();o.type='square';o.frequency.setValueAtTime(196,t);o.frequency.exponentialRampToValueAtTime(98,t+.16)
        const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=520;f.Q.value=4
        const g=ac.createGain();g.gain.setValueAtTime(.10*level+.004,t);g.gain.exponentialRampToValueAtTime(.0001,t+.42)
        o.connect(f);f.connect(g);g.connect(this.out);o.start(t);o.stop(t+.45)
      }else if(kind==='brake'){
        const s=ac.createBufferSource();s.buffer=this.noise
        const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=2400
        const g=ac.createGain();g.gain.setValueAtTime(.0001,t)
        g.gain.exponentialRampToValueAtTime(.075*level+.004,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.6)
        s.connect(f);f.connect(g);g.connect(this.out);s.start(t);s.stop(t+.65)
      }
    }catch{}
  }
  update(s,prefs){
    if(!this.ok||!s||prefs?.muted||prefs?.sfx===false)return
    if(this.ac.state!=='running')return
    const t=this.ac.currentTime,target=londonBed(s.d??0,{rain:s.rain??1,under:s.under??0})
    const k=.25
    const set=(node,v)=>{try{node.gain.setTargetAtTime(Math.max(0,v),t,k)}catch{}}
    set(this.beds.wash.g,target.wash)
    set(this.beds.hum.g,target.hum)
    set(this.beds.dock.g,target.dock)
    set(this.beds.pub.g,target.halfLight*.34)
    if(s.time>=this.next){
      const ev=londonEvent(s.time,s.d??0)
      if(ev){this.oneShot(ev.kind,ev.gain);this.next=ev.at+.2}else this.next=s.time+1
    }
  }
}
// One-call entry used by the wiring line. `audio` is the AudioDirector.
export function londonAudio(audio,s,camera){
  if(!audio||!audio.ac||!audio.world||audio.asleep)return null
  if(!audio.londonAudioNode)audio.londonAudioNode=new LondonAudio(audio.ac,audio.world)
  audio.londonAudioNode.update(s,audio.prefs)
  return audio.londonAudioNode
}
