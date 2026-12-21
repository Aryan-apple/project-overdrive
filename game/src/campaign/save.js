// SaveStore: one versioned local save in localStorage under project-overdrive-v1.
// Old STRADA keys are read once for settings and are never written or deleted.
export const SAVE_KEY='project-overdrive-v1'
export const OLD_PREFS_KEY='strada-passo-sera-1'
export const SAVE_VERSION=2 // v2 adds best mission results; v1 saves migrate on load

export function defaultSave(){
  return {
    version:SAVE_VERSION,
    chapter:0,
    mission:'PR-01',
    checkpoint:0,
    completed:[],
    ending:null,
    credits:0,
    assisted:{},
    cars:{owned:{ashcroft_gt:true},active:'ashcroft_gt',setups:{ashcroft_gt:{paint:3,wheels:1,body:0,engine:1}},presets:{}},
    unlocks:{},
    flags:{},
    choices:{},
    scenes:{},
    stats:{distance:0,racesWon:0,crashes:0,timePlayed:0},
    best:{}, // mission id -> {time, at} best unassisted finish
    settings:{subtitles:true,textScale:100,shake:100,units:'kmh',music:.38,sfx:.8},
    run:null, // active or finished mission run: {id,phase,state,checkpoint,attempts,result,updatedAt}
    updatedAt:0
  }
}
const num=(v,d,min=-Infinity,max=Infinity)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):d
const bool=(v,d)=>typeof v==='boolean'?v:d
const clampInt=(v,d,min,max)=>Number.isFinite(v)?Math.min(max,Math.max(min,Math.round(v))):d
function plainObject(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}

export function sanitize(raw){
  const d=defaultSave()
  if(!plainObject(raw))return d
  d.chapter=clampInt(raw.chapter,d.chapter,-1,3)
  if(typeof raw.mission==='string')d.mission=raw.mission
  d.checkpoint=clampInt(raw.checkpoint,0,0,3)
  if(Array.isArray(raw.completed))d.completed=raw.completed.filter(x=>typeof x==='string')
  if(raw.ending==='A'||raw.ending==='B')d.ending=raw.ending
  d.credits=num(raw.credits,0,0,1e9)
  if(plainObject(raw.assisted))for(const k of Object.keys(raw.assisted))if(raw.assisted[k]===true)d.assisted[k]=true
  if(plainObject(raw.unlocks))for(const k of Object.keys(raw.unlocks))if(raw.unlocks[k]===true)d.unlocks[k]=true
  if(plainObject(raw.flags))for(const k of Object.keys(raw.flags))if(raw.flags[k]===true)d.flags[k]=true
  if(plainObject(raw.choices))for(const k of Object.keys(raw.choices))if(Number.isInteger(raw.choices[k]))d.choices[k]=raw.choices[k]
  if(plainObject(raw.scenes))for(const k of Object.keys(raw.scenes))if(typeof raw.scenes[k]==='string')d.scenes[k]=raw.scenes[k]
  if(plainObject(raw.cars)){
    const c=raw.cars
    if(plainObject(c.owned))for(const k of Object.keys(c.owned))if(c.owned[k]===true)d.cars.owned[k]=true
    if(typeof c.active==='string')d.cars.active=c.active
    if(plainObject(c.setups))d.cars.setups={...d.cars.setups,...c.setups}
    if(plainObject(c.presets))d.cars.presets={...c.presets}
  }
  if(plainObject(raw.stats)){
    d.stats={
      distance:num(raw.stats.distance,0,0,1e9),racesWon:num(raw.stats.racesWon,0,0,1e6),
      crashes:num(raw.stats.crashes,0,0,1e6),timePlayed:num(raw.stats.timePlayed,0,0,1e9)
    }
  }
  if(plainObject(raw.best)){
    for(const k of Object.keys(raw.best)){
      const b=raw.best[k]
      if(plainObject(b)&&Number.isFinite(b.time)&&b.time>0){
        d.best[k]={time:num(b.time,0,0,1e9),at:num(b.at,0,0,1e15)}
      }
    }
  }
  if(plainObject(raw.settings)){
    const s=raw.settings
    d.settings={
      subtitles:bool(s.subtitles,true),textScale:clampInt(s.textScale,100,100,150),
      shake:num(s.shake,100,0,100),units:s.units==='mph'?'mph':'kmh',
      music:num(s.music,.38,0,1),sfx:num(s.sfx,.8,0,1)
    }
  }
  if(plainObject(raw.run)){
    const r=raw.run
    if(typeof r.id==='string'&&['briefing','active','result'].includes(r.phase)){
      d.run={
        id:r.id,phase:r.phase,state:typeof r.state==='string'?r.state:null,
        checkpoint:clampInt(r.checkpoint,0,0,3),attempts:clampInt(r.attempts,0,0,999),
        result:plainObject(r.result)?{
          passed:r.result.passed===true,time:num(r.result.time,null),reason:typeof r.result.reason==='string'?r.result.reason:null,
          place:Number.isFinite(r.result.place)?r.result.place:null,assisted:r.result.assisted===true
        }:null,
        updatedAt:num(r.updatedAt,0,0,1e15)
      }
    }
  }
  d.updatedAt=num(raw.updatedAt,0,0,1e15)
  return d
}

// Migration list. Each entry maps an older version to the next one.
// Version 0 = an unversioned object with flags/settings fields.
export const defaultMigrations=[
  {from:0,to:1,migrate(raw){
    const out={...raw,version:1}
    if(!plainObject(out.flags)&&Array.isArray(raw.completed))out.flags={}
    return out
  }},
  // M2-T1 saves are version 1. v2 only adds the best-results map; every old
  // field keeps its meaning, so migration is additive.
  {from:1,to:2,migrate(raw){
    return {...raw,version:2,best:plainObject(raw.best)?raw.best:{}}
  }}
]

export function migrate(raw,migrations=defaultMigrations,target=SAVE_VERSION){
  if(!plainObject(raw))return defaultSave()
  let data={...raw}
  if(!Number.isInteger(data.version))data.version=0
  let guard=0
  while(data.version<target&&guard++<32){
    const step=migrations.find(m=>m.from===data.version)
    if(!step)break
    data=step.migrate(data)
    data.version=step.to
  }
  return data
}

export class SaveStore{
  constructor({key=SAVE_KEY,oldKey=OLD_PREFS_KEY,storage=null,migrations=defaultMigrations}={}){
    this.key=key
    this.oldKey=oldKey
    this.storage=storage||safeStorage()
    this.migrations=migrations
    this.lastError=null
    this.lastWrite=null
    this.loadedRaw=false
  }
  load(){
    this.lastError=null
    this.loadedRaw=false
    let text=null
    try{text=this.storage.getItem(this.key)}catch(e){this.lastError='read: '+e.message;return defaultSave()}
    if(!text){return defaultSave()}
    this.loadedRaw=true
    let raw
    try{raw=JSON.parse(text)}catch(e){this.lastError='parse: '+e.message;return defaultSave()}
    try{
      const migrated=migrate(raw,this.migrations)
      return sanitize(migrated)
    }catch(e){this.lastError='migrate: '+e.message;return defaultSave()}
  }
  write(data){
    const out=sanitize({...data,version:SAVE_VERSION,updatedAt:Date.now()})
    try{
      this.storage.setItem(this.key,JSON.stringify(out))
      this.lastError=null
      this.lastWrite={ok:true,at:out.updatedAt}
      return {ok:true,data:out}
    }catch(e){
      this.lastError='write: '+e.message
      this.lastWrite={ok:false,error:this.lastError,at:Date.now()}
      return {ok:false,error:this.lastError,data:out}
    }
  }
  remove(){
    try{this.storage.removeItem(this.key);return true}catch(e){this.lastError='remove: '+e.message;return false}
  }
  // Read-only look at the old STRADA prefs. Never writes the old key.
  readOldPrefs(){
    try{
      const text=this.storage.getItem(this.oldKey)
      if(!text)return null
      const data=JSON.parse(text)
      return plainObject(data)?data:null
    }catch{return null}
  }
  seedSettings(settings){
    const old=this.readOldPrefs()
    if(!old)return settings
    const out={...settings}
    if(typeof old.muted==='boolean'&&old.muted)out.music=0
    if(Number.isFinite(old.music))out.music=Math.min(1,Math.max(0,old.music))
    if(Number.isFinite(old.sfx))out.sfx=Math.min(1,Math.max(0,old.sfx))
    if(typeof old.imperial==='boolean')out.units=old.imperial?'mph':'kmh'
    if(typeof old.fps==='boolean')out.fps=old.fps
    return out
  }
  exportText(data){return JSON.stringify(sanitize({...data,version:SAVE_VERSION}),null,2)}
  importText(text){
    try{
      const raw=JSON.parse(text)
      return {ok:true,data:sanitize(migrate(raw,this.migrations))}
    }catch(e){return {ok:false,error:'import: '+e.message}}
  }
}

function safeStorage(){
  try{
    if(typeof localStorage!=='undefined')return localStorage
  }catch{}
  const mem=new Map()
  return {getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)}
}
