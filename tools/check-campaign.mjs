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
      storyChapter:s.chapter,storyMission:s.mission,best:fw.saveData.best||{},
      menuPage:app.menu?.page||'',
      selectHidden:document.querySelector('#campaign .od-select').hidden,
      selectRows:[...document.querySelectorAll('#campaign .od-select .od-mrow')].map(r=>({
        id:r.querySelector('.od-mid')?.textContent,
        name:r.querySelector('.od-mname')?.childNodes[0]?.textContent,
        state:r.querySelector('.od-mstate')?.textContent,
        best:r.querySelector('.od-mbest')?.textContent,
        button:r.querySelector('button')?.textContent,
        disabled:!!r.querySelector('button')?.disabled
      })),
      selectChapters:[...document.querySelectorAll('#campaign .od-select .od-chapter h3')].map(h=>h.textContent),
      zCampaign:parseInt(getComputedStyle(document.querySelector('#campaign')).zIndex,10),
      zOverlay:parseInt(getComputedStyle(document.querySelector('#overlay')).zIndex,10),
      selectVisible:!document.querySelector('#campaign .od-select').hidden,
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
  check('fresh save written under new key only, version 2',c.save?.version===2&&c.save?.run===null&&JSON.stringify(c.save?.best)==='{}')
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

  // ---- M2-T2: mission select, PR-01 stand-in chain, unlock, reload ----
  await click('open-select')
  await page.waitForFunction(()=>app.campaign.phase==='select',null,{timeout:5000})
  await page.keyboard.press('F9') // hide debug panel for a clean mission select view
  await page.waitForFunction(()=>document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})
  c=await camp()
  check('mission select opens before STRADA menus',c.phase==='select'&&c.transition==='menu'&&c.selectVisible===true&&c.zCampaign>c.zOverlay,'z='+c.zCampaign+'>'+c.zOverlay)
  check('mission select has 4 canon chapters in order',c.selectChapters.length===4&&c.selectChapters[0].startsWith('Prologue')&&c.selectChapters[1].startsWith('London')&&c.selectChapters[2].startsWith('Paris')&&c.selectChapters[3].startsWith('Italy'),c.selectChapters.join(' | '))
  check('mission select lists 22 missions in canon order',c.selectRows.length===22&&c.selectRows[0].id==='PR-01'&&c.selectRows[1].id==='L-01'&&c.selectRows[20].id==='IT-06A'&&c.selectRows[21].id==='IT-06B',c.selectRows.slice(0,3).map(r=>r.id).join(','))
  check('PR-01 available with Start; L-01 locked; no best yet',c.selectRows[0].name==='The Last Stunt'&&c.selectRows[0].state==='available'&&c.selectRows[0].button==='Start'&&c.selectRows[0].disabled===false&&c.selectRows[0].best==='No best'&&c.selectRows[1].state==='locked'&&c.selectRows[1].button==='Locked'&&c.selectRows[1].disabled===true,JSON.stringify(c.selectRows[0]))
  await shot('10_mission_select_initial','Mission select before progress: PR-01 available, L-01..IT-06B locked')

  // Start PR-01 (time-trial stand-in).
  await page.locator('#campaign [data-campaign-action="start-mission:PR-01"]').click()
  await page.waitForFunction(()=>app.campaign.phase==='briefing'&&app.campaign.missions.missionId==='PR-01',null,{timeout:5000})
  c=await camp()
  check('PR-01 briefing opens from select and saves run.phase=briefing',c.phase==='briefing'&&c.cardTitle==='The Last Stunt'&&/Prologue/i.test(c.cardText)&&c.save?.run?.id==='PR-01'&&c.save?.run?.phase==='briefing',c.cardTitle)
  await shot('11_pr01_briefing','PR-01 The Last Stunt briefing (time-trial stand-in) from mission select')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='gameplay'&&app.state.mode==='trial'&&app.state.racing&&app.campaign.missions.missionId==='PR-01',null,{timeout:8000})
  c=await camp()
  check('PR-01 starts the existing time trial with no intro scene',c.phase==='gameplay'&&c.driveMode==='trial'&&c.racing===true&&c.campaignMission===true&&c.blocksSim===false)
  check('PR-01 active run saved',c.save?.run?.id==='PR-01'&&c.save?.run?.phase==='active'&&c.save?.run?.state==='ACTIVE')

  // Live fail: target time over (900 s) -> FAIL result with Retry.
  await page.evaluate(()=>{app.state.runTime=901})
  await page.waitForFunction(()=>app.campaign.phase==='result'&&app.campaign.missions.state==='FAILED',null,{timeout:5000})
  c=await camp()
  check('PR-01 live fail: FAIL card with reason and Retry button',c.cardTitle==='FAIL'&&c.result?.reason==='time_over'&&c.attempts===1&&/Retry/.test(c.cardText)&&c.blocksSim===true,JSON.stringify(c.result))
  await shot('12_pr01_fail_retry','PR-01 fail (time over): FAIL card with Retry and Abandon')

  // Retry keeps the mission active, then pass via Force finish.
  await click('retry')
  await page.waitForFunction(()=>app.campaign.phase==='gameplay'&&app.campaign.missions.state==='ACTIVE',null,{timeout:8000})
  c=await camp()
  check('Retry restarts PR-01 without briefing (attempts kept)',c.phase==='gameplay'&&c.attempts===1&&c.driveMode==='trial'&&c.racing===true)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>app.state.started&&app.state.kmh>15,null,{timeout:15000})
  await page.keyboard.up('w')
  c=await camp()
  check('PR-01 time trial drives after retry',c.timing>0.2&&c.kmh>=10,JSON.stringify({kmh:c.kmh,timing:c.timing}))
  await page.keyboard.press('F9') // show debug panel again for Force finish
  await page.waitForFunction(()=>!document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})
  await click('force-finish')
  await page.waitForFunction(()=>app.campaign.phase==='result'&&app.campaign.missions.state==='SUCCESS',null,{timeout:8000})
  c=await camp()
  check('PR-01 PASS card shows unlocked L-01 and best result',c.cardTitle==='PASS'&&/L-01 Closing Time/.test(c.cardText)&&/Best result saved/.test(c.cardText),c.cardText.slice(0,240))
  check('PR-01 unlock saved: prologue_done, L-01 current, chapter 1, best time',c.save?.flags?.prologue_done===true&&c.save?.mission==='L-01'&&c.save?.chapter===1&&c.save?.completed?.includes('PR-01')&&c.save?.best?.['PR-01']?.time>0,JSON.stringify({chapter:c.save?.chapter,mission:c.save?.mission,best:c.save?.best?.['PR-01']}))
  await shot('13_pr01_result_pass','PR-01 PASS: next mission L-01 unlocked, best result saved')
  await click('continue')
  await page.waitForFunction(()=>app.campaign.phase==='story',null,{timeout:5000})
  await page.keyboard.press('F9') // hide debug panel for the unlocked select screenshot
  await page.waitForFunction(()=>document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})

  // Open mission select with key L: PR-01 complete with best, L-01 available, rest locked.
  await page.keyboard.press('l')
  await page.waitForFunction(()=>app.campaign.phase==='select',null,{timeout:5000})
  c=await camp()
  const row=id=>c.selectRows.find(r=>r.id===id)
  check('after PR-01: row is complete with Replay and best time',row('PR-01').state==='complete'&&row('PR-01').button==='Replay'&&row('PR-01').disabled===false&&/^Best \d+\.\d\d s$/.test(row('PR-01').best),row('PR-01').best)
  check('after PR-01: London unlocks, L-01 available but not built, L-02 locked',c.selectChapters[1].startsWith('London')&&/0 \/ 8 complete/.test(c.selectChapters[1])&&row('L-01').state==='available'&&row('L-01').button==='Not built'&&row('L-01').disabled===true&&row('L-02').state==='locked',c.selectChapters[1])
  check('after PR-01: Paris and Italy still locked',c.selectChapters[2].includes('Locked')&&c.selectChapters[3].includes('Locked')&&row('PA-01').state==='locked'&&row('IT-06B').state==='locked',c.selectChapters[2]+' | '+c.selectChapters[3])
  await shot('14_mission_select_unlocked','Mission select after PR-01: complete with best, L-01 available, rest locked')

  // Esc closes mission select; STRADA pause menu still works in free play.
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>app.campaign.phase==='story'&&app.campaign.transitions.mode==='story',null,{timeout:5000})
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>app.menu.page==='pause',null,{timeout:5000})
  c=await camp()
  check('free play unchanged: Esc still opens the STRADA pause menu',c.menuPage==='pause'&&c.phase==='story')
  await shot('15_free_play_pause_unchanged','STRADA pause menu still opens in free play after closing campaign mission select')
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>app.menu.page==='',null,{timeout:5000})

  // Reload: progress fields survive; mission select shows the saved state.
  await page.reload({waitUntil:'domcontentloaded'})
  await ready()
  c=await camp()
  check('reload keeps progress: prologue_done, chapter 1, mission L-01, best PR-01',c.phase==='story'&&c.flags.includes('prologue_done')&&c.storyChapter===1&&c.storyMission==='L-01'&&c.best?.['PR-01']?.time>0,JSON.stringify({chapter:c.storyChapter,mission:c.storyMission,best:c.best?.['PR-01']}))
  check('reload save is version 2 with best map',c.save?.version===2&&c.save?.best?.['PR-01']?.time>0)
  await click('open-select')
  await page.waitForFunction(()=>app.campaign.phase==='select',null,{timeout:5000})
  await page.keyboard.press('F9')
  await page.waitForFunction(()=>document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})
  c=await camp()
  const row2=id=>c.selectRows.find(r=>r.id===id)
  check('reload mission select shows PR-01 complete with best and L-01 available',row2('PR-01').state==='complete'&&/^Best /.test(row2('PR-01').best)&&row2('L-01').state==='available'&&row2('L-02').state==='locked')
  await shot('16_reload_mission_select_persisted','After reload: mission select shows PR-01 complete with best, L-01 available')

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
