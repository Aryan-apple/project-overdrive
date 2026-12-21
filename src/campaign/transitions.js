// TransitionsManager: the only owner of when story logic freezes the simulation.
// Modes: story | cinematic-lock | cinematic-live | mission | menu | result.
export const MODES=['story','cinematic-lock','cinematic-live','mission','menu','result']

export class TransitionsManager{
  constructor({onChange=null}={}){
    this.mode='story'
    this.history=[]
    this.onChange=onChange
  }
  enter(mode,reason=''){
    if(!MODES.includes(mode))throw Error('Unknown transition mode: '+mode)
    const from=this.mode
    this.mode=mode
    this.history.push({from,to:mode,reason,at:Date.now()})
    if(this.history.length>80)this.history.shift()
    if(this.onChange&&from!==mode)this.onChange(mode,from,reason)
    return mode
  }
  // True: main.js skips the fixed-step sim. The rAF loop still draws.
  blocksSim(){return this.mode==='cinematic-lock'||this.mode==='menu'||this.mode==='result'}
  // True: driving keys and steering reach the car (unless a card is open).
  allowsDriving(){return this.mode==='story'||this.mode==='mission'||this.mode==='cinematic-live'}
  allowsInput(){return this.mode!=='story'}
  log(){return this.history.map(h=>h.from+' -> '+h.to+(h.reason?' ('+h.reason+')':''))}
}
