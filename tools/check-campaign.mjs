// M2-T1 browser check: real STRADA time trial wrapped by the campaign spine.
// Usage: node tools/check-campaign.mjs   (dev server on 127.0.0.1:5180)
// Writes screenshots + report.json to E:/PROJECT_OVERDRIVE_WEB/screenshots/campaign
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here=path.dirname(fileURLToPath(import.meta.url))
const game=path.resolve(here,'..')
const web=path.resolve(game,'..')
const out=process.env.SHOTS||path.join(web,'screenshots','campaign')
const chrome=process.env.CHROME||path.join(web,'tools','chrome','chrome-win64','chrome.exe')
const base=process.env.URL||'http://127.0.0.1:5180/'
const url=base+'?diagnostics=1&debug=1'
const SAVE='project-overdrive-v1'
const OLD='strada-passo-sera-1'
await mkdir(out,{recursive:true})
const report={started:new Date().toISOString(),url,checks:[],errors:[],warnings:[],shots:[],notes:[]}
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a)
const check=(name,ok,detail='')=>{report.checks.push({name,ok:!!ok,detail:String(detail??'')});log(ok?'PASS':'FAIL',name,detail!==''?detail:'');if(!ok)report.errors.push('check: '+name+' '+detail)}
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--enable-gpu','--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
let guard
try{
  guard=setTimeout(()=>{report.errors.push('time budget exceeded');void browser.close()},180000)
  const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1})
  page.on('console',m=>{
    const t=m.text()
    if(m.type()==='error')report.errors.push('console: '+t.slice(0,800))
    else if(m.type()==='warning')report.warnings.push(t.slice(0,300))
  })
  page.on('pageerror',e=>{report.errors.push('pageerror: '+String(e).slice(0,800));log('PAGEERROR',String(e).slice(0,200))})
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')report.errors.push('requestfailed: '+r.url()+' '+(r.failure()?.errorText||''))})
  const shot=async(id,title)=>{
    await page.waitForTimeout(180)
    await page.screenshot({path:path.join(out,id+'.png')})
    report.shots.push({id,title})
    log('shot',id)
  }
  const ready=async()=>{
    await page.waitForFunction(()=>window.ready&&window.app?.campaign?.started,null,{polling:150,timeout:160000})
    await page.waitForTimeout(350)
  }
  const camp=()=>page.evaluate(()=>{
    const fw=app.campaign,m=fw.missions,s=fw.story,st=app.state
    return{
      phase:fw.phase,transition:fw.transitions.mode,missionState:m.state,missionId:m.missionId,
      attempts:m.attempts,result:m.result?{...m.result}:null,
      driveMode:st.mode,racing:!!st.racing,started:!!st.started,finished:!!st.finished,
      timing:+st.timing.toFixed(2),kmh:Math.round(st.kmh),d:Math.round(st.d),
      campaignMission:!!app.campaignMission,blocksSim:fw.blocksSim(),
      flags:Object.keys(s.flags).filter(k=>s.flags[k]),completed:[...s.completed],
      cardHidden:document.querySelector('#campaign .od-card').hidden,
      cardTitle:document.querySelector('#campaign .od-card .od-title')?.textContent||'',
      cardText:document.querySelector('#campaign .od-card')?.textContent||'',
      debugHidden:document.querySelector('#campaign .od-debug').hidden,
      debugText:document.querySelector('#campaign .od-debug')?.textContent||'',
      save:JSON.parse(localStorage.getItem('project-overdrive-v1')||'null'),
      old:localStorage.getItem('strada-passo-sera-1')
    }
  })
  const click=async(action)=>{
    await page.waitForFunction(a=>{const b=document.querySelector('#campaign [data-campaign-action="'+a+'"]');return b&&!b.hidden&&!b.disabled},action,{timeout:8000})
    await page.locator('#campaign [data-campaign-action="'+action+'"]').first().click()
  }

  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
  // Clean new save, keep a canary in the old STRADA key.
  await page.evaluate(keys=>{for(const k of keys)localStorage.removeItem(k)},[SAVE])
  const canary=JSON.stringify({music:.25,sfx:.6,imperial:false,canary:'keep-me'})
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[OLD,canary])
  await page.reload({waitUntil:'domcontentloaded'})
  const t0=Date.now()
  await ready()
  report.loadMs=Date.now()-t0
  let c=await camp()
  check('boot: story phase, mission IDLE, free play running',c.phase==='story'&&c.missionState==='IDLE'&&c.blocksSim===false&&c.campaignMission===false,JSON.stringify({phase:c.phase,state:c.missionState}))
  check('debug overlay is open and visible',c.debugHidden===false&&/M2 FRAMEWORK DEBUG/.test(c.debugText))
  const oldBoot=c.old
  let oldJson=null
  try{oldJson=JSON.parse(oldBoot)}catch{}
  check('fresh save written under new key only, version 1',c.save?.version===1&&c.save?.run===null)
  check('old STRADA prefs key is kept and readable',!!oldJson&&oldJson.music===.25&&oldJson.sfx===.6,'music='+oldJson?.music+' sfx='+oldJson?.sfx)
  const oldAfterBoot=c.old
  await shot('01_debug_overlay_idle','Debug overlay (F9) on load: story phase, mission IDLE, save state')

  // Start TEST-01 from the debug overlay.
  await click('start-test')
  await page.waitForFunction(()=>app.campaign.phase==='briefing',null,{timeout:5000})
  c=await camp()
  check('test mission briefing opens (BRIEFING)',c.phase==='briefing'&&c.missionState==='BRIEFING'&&c.cardTitle==='Test Run',c.cardTitle)
  check('briefing saved as run.phase=briefing',c.save?.run?.phase==='briefing'&&c.save?.run?.id==='TEST-01',JSON.stringify(c.save?.run))
  await shot('02_test_briefing','TEST-01 briefing card (not canon) plus debug overlay')

  // Enter -> intro cinematic (paused sim, letterbox, subtitle).
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='cinematic',null,{timeout:5000})
  c=await camp()
  check('intro cinematic runs with sim blocked',c.phase==='cinematic'&&c.transition==='cinematic-lock'&&c.blocksSim===true)
  await shot('03_test_intro_cinematic','TEST-01 intro card: letterbox, speaker, skip button, paused sim')

  // Enter through the two lines -> time trial gameplay.
  await page.keyboard.press('Enter')
  await page.waitForTimeout(120)
  c=await camp()
  check('second line speaker is ELIAS',/ELIAS/.test(await page.locator('#campaign .od-speaker').textContent()),'')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='gameplay'&&app.state.mode==='trial'&&app.state.racing,null,{timeout:8000})
  c=await camp()
  check('gameplay: existing STRADA time trial started by campaign',c.phase==='gameplay'&&c.driveMode==='trial'&&c.racing===true&&c.campaignMission===true&&c.blocksSim===false,JSON.stringify({mode:c.driveMode,racing:c.racing}))
  check('run saved as active',c.save?.run?.phase==='active'&&c.save?.run?.id==='TEST-01')
  check('intro scene flags set (seen + done)',c.flags.includes('scene.TEST_INTRO_01.seen')&&c.flags.includes('scene.TEST_INTRO_01.done'),c.flags.join(','))
  await shot('04_test_gameplay_start','TEST-01 gameplay: STRADA time trial running, HUD visible, debug overlay')

  // Drive for real: hold W, confirm the time trial timer runs.
  await page.keyboard.down('w')
  await page.waitForFunction(()=>app.state.started&&app.state.kmh>20&&app.state.timing>0.2,null,{timeout:15000})
  await page.waitForTimeout(1600)
  await page.keyboard.up('w')
  c=await camp()
  report.drive={kmh:c.kmh,timing:c.timing,d:c.d,started:c.started}
  check('car drives and time trial timer runs',c.started===true&&c.kmh>20&&c.timing>0.5&&c.racing===true,JSON.stringify(report.drive))
  await shot('05_test_gameplay_driving','TEST-01 driving under player throttle; time trial timer running')

  // Force finish (debug, test-only) -> PASS result, save.
  await click('force-finish')
  await page.waitForFunction(()=>app.campaign.phase==='result'&&app.campaign.missions.state==='SUCCESS',null,{timeout:8000})
  c=await camp()
  check('result screen PASS with time',c.cardTitle==='PASS'&&c.blocksSim===true&&c.transition==='result'&&c.result?.passed===true&&c.result?.time>0,JSON.stringify(c.result))
  check('save has test.done flag, completed TEST-01, run result',c.save?.flags?.['test.done']===true&&c.save?.completed?.includes('TEST-01')&&c.save?.run?.phase==='result'&&c.save?.run?.result?.passed===true)
  check('old STRADA key not rewritten during campaign mission',c.old===oldAfterBoot,'oldKeySame='+(c.old===oldAfterBoot))
  await shot('06_test_result_pass','TEST-01 result card PASS, saved, debug overlay')

  // Reload proves the result state came back from the save.
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  c=await camp()
  check('reload resumes at result from save',c.phase==='result'&&c.missionState==='SUCCESS'&&c.missionId==='TEST-01'&&c.cardTitle==='PASS'&&c.cardHidden===false,JSON.stringify({phase:c.phase,state:c.missionState}))
  check('reload kept test.done, completed list and result time',c.flags.includes('test.done')&&c.completed.includes('TEST-01')&&c.result?.time>0)
  await shot('07_reload_resumed_result','After page reload: result screen restored from project-overdrive-v1')

  // Continue -> story, run cleared, flag kept; reload again proves persistence.
  await click('continue')
  await page.waitForFunction(()=>app.campaign.phase==='story',null,{timeout:5000})
  c=await camp()
  check('continue returns to story and clears run',c.phase==='story'&&c.missionState==='IDLE'&&c.save?.run===null&&c.campaignMission===false)
  check('test.done persists after continue',c.save?.flags?.['test.done']===true&&c.completed.includes('TEST-01'))
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  c=await camp()
  check('reload after continue: story idle, test.done kept in save and shown in debug',c.phase==='story'&&c.save?.flags?.['test.done']===true&&/test\.done/.test(c.debugText),'flags='+c.flags.join(','))
  await shot('08_reload_story_flag_persisted','After reload: story idle, debug overlay shows test.done saved')

  // Active-mission reload: start again, reach gameplay, reload -> resumes time trial.
  await click('start-test')
  await page.waitForFunction(()=>app.campaign.phase==='briefing',null,{timeout:5000})
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='cinematic',null,{timeout:5000})
  await click('skip-intro')
  await page.waitForFunction(()=>app.campaign.phase==='gameplay'&&app.state.mode==='trial'&&app.state.racing,null,{timeout:8000})
  c=await camp()
  check('skip-intro starts gameplay directly',c.phase==='gameplay'&&c.racing===true)
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  c=await camp()
  check('reload during active mission resumes STRADA time trial at checkpoint',c.phase==='gameplay'&&c.missionState==='ACTIVE'&&c.driveMode==='trial'&&c.racing===true&&c.campaignMission===true,JSON.stringify({phase:c.phase,state:c.missionState,mode:c.driveMode,racing:c.racing}))
  await shot('09_reload_resumed_active','After reload mid-mission: gameplay resumed (time trial active)')
  await click('abandon')
  await page.waitForFunction(()=>app.campaign.phase==='story',null,{timeout:5000})
  c=await camp()
  check('abandon returns to story and clears run',c.phase==='story'&&c.missionState==='IDLE'&&c.save?.run===null)

  // Old STRADA key still untouched at the end.
  check('old STRADA key unchanged for the whole run',c.old===oldAfterBoot,'oldKeySame='+(c.old===oldAfterBoot))
  report.oldBoot=oldBoot
  report.final=await camp()
}catch(error){
  report.errors.push('script: '+String(error?.message||error).slice(0,600))
  log('ERROR',String(error?.message||error).slice(0,400))
}finally{
  clearTimeout(guard)
  await browser.close()
  report.ended=new Date().toISOString()
  report.passed=report.checks.filter(c=>c.ok).length
  report.failed=report.checks.filter(c=>!c.ok).length
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))
  log('DONE checks',report.passed,'passed',report.failed,'failed errors',report.errors.length,'shots',report.shots.length)
  if(report.errors.length)log('errors',JSON.stringify(report.errors.slice(0,10)))
  if(report.failed>0||report.errors.length)process.exitCode=1
}
