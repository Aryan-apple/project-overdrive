import test from 'node:test'
import assert from 'node:assert/strict'
import {SaveStore,defaultSave,sanitize,migrate,SAVE_KEY,OLD_PREFS_KEY,SAVE_VERSION} from '../src/campaign/save.js'

function mockStorage(initial={}){
  const data=new Map(Object.entries(initial))
  const writes=[]
  return {
    data,writes,
    getItem(k){return data.has(k)?data.get(k):null},
    setItem(k,v){writes.push(k);data.set(k,String(v))},
    removeItem(k){writes.push(k);data.delete(k)}
  }
}

test('default save has the current version and the canon shape',()=>{
  const d=defaultSave()
  assert.equal(d.version,SAVE_VERSION)
  assert.equal(SAVE_VERSION,2)
  assert.deepEqual(d.best,{})
  assert.equal(d.chapter,0)
  assert.equal(d.mission,'PR-01')
  assert.equal(d.cars.owned.ashcroft_gt,true)
  assert.equal(d.settings.subtitles,true)
  assert.equal(d.run,null)
  assert.deepEqual(d.completed,[])
  assert.equal(d.ending,null)
})

test('fresh store loads defaults when the new key is absent',()=>{
  const st=mockStorage()
  const s=new SaveStore({storage:st})
  const d=s.load()
  assert.equal(d.version,SAVE_VERSION)
  assert.equal(s.loadedRaw,false)
  assert.equal(s.lastError,null)
  assert.equal(st.writes.length,0,'load never writes')
})

test('write then load round-trip keeps progress and stamps updatedAt',()=>{
  const st=mockStorage()
  const s=new SaveStore({storage:st})
  const data={...defaultSave(),chapter:1,mission:'L-02',flags:{prologue_done:true},completed:['PR-01','L-01'],choices:{'x@1':0},run:{id:'TEST-01',phase:'active',state:'ACTIVE',checkpoint:1,attempts:0,result:null}}
  const res=s.write(data)
  assert.equal(res.ok,true)
  assert.equal(st.writes[0],SAVE_KEY)
  const loaded=new SaveStore({storage:st}).load()
  assert.equal(loaded.chapter,1)
  assert.equal(loaded.mission,'L-02')
  assert.equal(loaded.flags.prologue_done,true)
  assert.deepEqual(loaded.completed,['PR-01','L-01'])
  assert.equal(loaded.choices['x@1'],0)
  assert.equal(loaded.run.id,'TEST-01')
  assert.equal(loaded.run.checkpoint,1)
  assert.ok(loaded.updatedAt>0)
})

test('sanitize drops unknown fields and fills missing fields with defaults',()=>{
  const d=sanitize({version:1,unknown:'x',chapter:2,mission:'PA-01',flags:{a:true,nope:'yes'},settings:{subtitles:false,textScale:999,units:'mph',junk:1},extra:{a:1}})
  assert.equal('unknown' in d,false)
  assert.equal('extra' in d,false)
  assert.equal(d.chapter,2)
  assert.equal(d.mission,'PA-01')
  assert.deepEqual(d.flags,{a:true})
  assert.equal(d.settings.subtitles,false)
  assert.equal(d.settings.textScale,150)
  assert.equal(d.settings.units,'mph')
  assert.equal('junk' in d.settings,false)
  assert.equal(d.credits,0)
  assert.equal(d.stats.racesWon,0)
  assert.deepEqual(d.completed,[])
})

test('corrupt JSON loads defaults and reports an error',()=>{
  const st=mockStorage({[SAVE_KEY]:'{not json'})
  const s=new SaveStore({storage:st})
  const d=s.load()
  assert.equal(d.version,SAVE_VERSION)
  assert.match(s.lastError,/parse/)
})

test('version 0 migrates through the migration list to the current version',()=>{
  const out=migrate({flags:{prologue_done:true},settings:{subtitles:false},chapter:1})
  assert.equal(out.version,SAVE_VERSION)
  assert.deepEqual(out.best,{})
  assert.equal(sanitize(out).flags.prologue_done,true)
  const chain=migrate({version:0,chapter:1},[
    {from:0,to:1,migrate:r=>({...r,version:1,flags:{prologue_done:true}})},
    {from:1,to:2,migrate:r=>({...r,version:2,mission:'L-01'})}
  ],2)
  assert.equal(chain.version,2)
  assert.equal(chain.mission,'L-01')
  assert.equal(chain.flags.prologue_done,true)
})

test('failed storage write keeps data and reports lastError',()=>{
  const bad={getItem:()=>null,setItem:()=>{throw Error('quota')},removeItem:()=>{throw Error('nope')}}
  const s=new SaveStore({storage:bad})
  const res=s.write(defaultSave())
  assert.equal(res.ok,false)
  assert.match(res.error,/quota/)
  assert.match(s.lastError,/write/)
  assert.equal(s.lastWrite.ok,false)
})

test('old STRADA key is only read, never written or deleted; settings seed from it',()=>{
  const st=mockStorage({[OLD_PREFS_KEY]:JSON.stringify({muted:false,music:.2,sfx:.5,imperial:false,fps:true})})
  const s=new SaveStore({storage:st})
  const d=s.load()
  const seeded=s.seedSettings(d.settings)
  assert.equal(seeded.music,.2)
  assert.equal(seeded.sfx,.5)
  assert.equal(seeded.units,'kmh')
  assert.equal(seeded.fps,true)
  assert.deepEqual(st.writes,[],'no write to the old key')
  s.write(d)
  assert.deepEqual(st.writes,[SAVE_KEY])
  s.remove()
  assert.equal(st.writes.every(k=>k===SAVE_KEY),true)
  assert.equal(st.data.get(OLD_PREFS_KEY),JSON.stringify({muted:false,music:.2,sfx:.5,imperial:false,fps:true}),'old key unchanged')
  assert.equal(s.readOldPrefs().music,.2)
})

test('export and import text round-trip; bad import fails cleanly',()=>{
  const s=new SaveStore({storage:mockStorage()})
  const text=s.exportText({...defaultSave(),flags:{test:{done:true},prologue_done:true}})
  const back=s.importText(text)
  assert.equal(back.ok,true)
  assert.equal(back.data.flags.prologue_done,true)
  const bad=s.importText('oops')
  assert.equal(bad.ok,false)
  assert.match(bad.error,/import/)
})

test('missing old prefs returns null and leaves settings alone',()=>{
  const s=new SaveStore({storage:mockStorage()})
  const d=defaultSave()
  assert.equal(s.readOldPrefs(),null)
  assert.deepEqual(s.seedSettings(d.settings),d.settings)
})
