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
  guard=setTimeout(()=>{report.errors.push('time budget exceeded');void browser.close()},240000)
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
      selectScroll:Math.round(document.querySelector('#campaign .od-select').scrollTop),
      selectScrollMax:Math.round(document.querySelector('#campaign .od-select').scrollHeight-document.querySelector('#campaign .od-select').clientHeight),
      italyVisible:(()=>{const el=[...document.querySelectorAll('#campaign .od-select .od-mrow')].find(r=>r.querySelector('.od-mid')?.textContent==='IT-06B');if(!el)return false;const a=el.getBoundingClientRect(),b=document.querySelector('#campaign .od-select').getBoundingClientRect();return a.top>=b.top&&a.bottom<=b.bottom})(),
      cine:fw.cinematics.state==='playing'?{id:fw.cinematics.id,shot:fw.cinematics.shot(),speaker:fw.cinematics.view()?.speaker??null,text:fw.cinematics.view()?.text||'',visible:fw.cinematics.view()?.visibleText||'',reveal:fw.cinematics.view()?.reveal||null}:null,
      dialogueState:fw.dialogue.state,
      talk:fw.dialogue.state!=='closed'?{id:fw.dialogue.scene?.id||null,speaker:fw.dialogue.current()?.speaker??null,text:fw.dialogue.current()?.text||'',visible:fw.dialogue.current()?.visibleText||'',auto:fw.dialogue.autoAdvance}:null,
      subHidden:document.querySelector('#campaign .od-sub').hidden,
      subSpeaker:document.querySelector('#campaign .od-sub .od-speaker')?.textContent||'',
      subText:document.querySelector('#campaign .od-sub .od-text')?.textContent||'',
      subAction:document.querySelector('#campaign .od-sub .od-action')?.textContent||'',
      stageHidden:document.querySelector('#campaign .od-stage').hidden,
      stageLive:document.querySelector('#campaign .od-stage').classList.contains('od-stage-live'),
      stageFigures:fw.stage?.scene?fw.stage.scene.children.filter(o=>o.userData?.characterId).map(o=>({id:o.userData.characterId,source:o.userData.source,visible:o.visible,layer:o.layers?.mask||0})):[],
      castSlots:(fw.characters?.slotsList?.()||[]).map(s=>({role:s.role,id:s.characterId,shared:s.sharedFrom||null,source:s.source,anim:s.anim,clips:[...(s.clips||[])],pos:[...s.position],facing:s.facing,visible:s.visible,tris:s.tris,drawCalls:s.drawCalls})),
      stageBack:(()=>{const c=document.querySelector('#campaign .od-stage-back');return c?{w:c.width,h:c.height,filter:c.style.filter}:null})(),
      stageFront:(()=>{const c=document.querySelector('#campaign .od-stage-front');return c?{w:c.width,h:c.height}:null})(),
      barH:Math.round(document.querySelector('#campaign .od-bar.top').getBoundingClientRect().height),
      taxiVisible:!!fw.stage?.taxi?.visible,
      policeVisible:!!fw.stage?.police?.group?.visible,
      skipLog:fw.story.reasonLog.filter(r=>/\.skipped$/.test(r.flag)).map(r=>r.flag),
      save:JSON.parse(localStorage.getItem('project-overdrive-v1')||'null'),
      old:localStorage.getItem('strada-passo-sera-1')
    }
  })
  const click=async(action)=>{
    await page.waitForFunction(a=>{const b=document.querySelector('#campaign [data-campaign-action="'+a+'"]');return b&&!b.hidden&&!b.disabled},action,{timeout:8000})
    await page.locator('#campaign [data-campaign-action="'+action+'"]').first().click()
  }
  const slotOf=(c,role)=>c.castSlots.find(s=>s.role===role)||null
  const figOf=(c,id)=>c.stageFigures.find(f=>f.id===id)||null
  // If a STRADA menu (for example the title menu) is open, close it with Esc
  // before opening the campaign mission select.
  const closeStradaMenu=async()=>{
    const open=await page.evaluate(()=>app.menu?.page||'')
    if(!open)return false
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>!app.menu?.page,null,{timeout:4000}).catch(()=>{})
    return true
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
  await closeStradaMenu()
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
  // Keyboard scroll of the mission list: End reaches the Italy rows, Home returns.
  await page.keyboard.press('End')
  await page.waitForTimeout(200)
  c=await camp()
  check('mission select keyboard scroll: End reaches Italy rows and IT-06B is visible',c.selectScroll>0&&c.selectScrollMax>0&&c.italyVisible===true,JSON.stringify({top:c.selectScroll,max:c.selectScrollMax,visible:c.italyVisible}))
  await shot('10b_mission_select_italy_keyboard','Mission select after keyboard End: Italy rows and IT-06B visible')
  await page.keyboard.press('Home')
  await page.waitForTimeout(150)
  c=await camp()
  check('mission select keyboard scroll: Home returns to the top',c.selectScroll===0&&c.italyVisible===false)
  await page.keyboard.press('PageDown')
  await page.waitForTimeout(150)
  c=await camp()
  check('mission select keyboard scroll: PageDown moves the list',c.selectScroll>0,JSON.stringify({top:c.selectScroll}))
  await page.keyboard.press('Home')
  await page.waitForTimeout(100)

  // Start PR-01 (time-trial stand-in).
  await page.locator('#campaign [data-campaign-action="start-mission:PR-01"]').click()
  await page.waitForFunction(()=>app.campaign.phase==='briefing'&&app.campaign.missions.missionId==='PR-01',null,{timeout:5000})
  c=await camp()
  check('PR-01 briefing opens from select and saves run.phase=briefing',c.phase==='briefing'&&c.cardTitle==='The Last Stunt'&&/Prologue/i.test(c.cardText)&&c.save?.run?.id==='PR-01'&&c.save?.run?.phase==='briefing',c.cardTitle)
  await shot('11_pr01_briefing','PR-01 The Last Stunt briefing (time-trial stand-in) from mission select')

  // ---- M2-T3: PR-01 canon intro cutscene (shots + canon lines) ----
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='cinematic'&&app.campaign.cinematics.id==='PR01_INTRO_01',null,{timeout:5000})
  await page.waitForFunction(()=>{const s=app.campaign.characters.slot('player');return s?.source==='glb'&&['Idle_Loop','Walk_Loop','Idle_Talking_Loop'].every(n=>s.clips?.includes(n))},null,{timeout:30000})
  await page.waitForFunction(()=>app.campaign.cinematics.shot()?.index===0&&app.campaign.cinematics.view()?.reveal?.complete===true,null,{timeout:7000})
  await page.waitForTimeout(250)
  c=await camp()
  check('intro cutscene: locked sim, letterbox, stage shot 1, canon line ISABELLA',c.phase==='cinematic'&&c.transition==='cinematic-lock'&&c.blocksSim===true&&c.missionState==='BRIEFING'&&c.save?.run?.phase==='briefing'&&c.cine?.shot?.id==='intro-01-wide'&&c.cine.shot.focalLength===28&&c.cine.shot.letterbox===true&&c.cine.shot.dof?.blurPx===0&&c.barH>20&&c.stageHidden===false&&c.stageBack?.w>0&&c.stageFront?.w>0&&c.subSpeaker==='ISABELLA'&&c.subText==='I am driving the shot myself.',JSON.stringify({shot:c.cine?.shot?.id,bar:c.barH,stage:c.stageBack,sub:c.subSpeaker,text:c.subText}))
  check('intro shot 1: Elias GLB replaces stand-in in the same player mark with campaign clips',slotOf(c,'player')?.id==='elias'&&slotOf(c,'player')?.source==='glb'&&slotOf(c,'player')?.clips?.includes('Idle_Loop')&&slotOf(c,'player')?.clips?.includes('Walk_Loop')&&slotOf(c,'player')?.clips?.includes('Idle_Talking_Loop')&&slotOf(c,'player')?.tris>=60000&&slotOf(c,'player')?.tris<=66000&&slotOf(c,'player')?.drawCalls<=10&&slotOf(c,'player')?.pos[0]===-2.1&&slotOf(c,'player')?.facing===1.45&&slotOf(c,'passenger')?.source==='stand-in'&&c.stageFigures.length===2&&c.stageFigures.every(f=>f.visible&&f.layer===2)&&c.blocksSim===true&&c.missionState==='BRIEFING',JSON.stringify({slots:c.castSlots,figs:c.stageFigures}))
  check('Elias swap includes all five source clips and the three campaign clip names',slotOf(c,'player')?.clips?.length===5&&['Idle_Loop','Walk_Loop','Idle_Talking_Loop','Interact','PickUp_Table'].every(n=>slotOf(c,'player')?.clips?.includes(n)),JSON.stringify(slotOf(c,'player')?.clips))
  await shot('11a_pr01_intro_shot1','PR-01 intro cutscene shot 1: Half Light stage, real Elias GLB and Isabella, letterbox')

  // Shot 2 plays in order on its own after shot 1 duration; near focus blurs backdrop.
  await page.waitForFunction(()=>app.campaign.cinematics.shot()?.index===1&&app.campaign.cinematics.view()?.reveal?.complete===true,null,{timeout:12000})
  await page.waitForTimeout(250)
  c=await camp()
  check('intro shot 2 plays in order on its own: ELIAS line, near focus blurs the backdrop',c.phase==='cinematic'&&c.cine?.shot?.id==='intro-02-coupe'&&c.cine.shot.focalLength===45&&c.cine.shot.dof?.blurPx>0&&/blur\(/.test(c.stageBack?.filter||'')&&c.subSpeaker==='ELIAS'&&c.subText==='No. The gantry falls right behind the car.',JSON.stringify({shot:c.cine?.shot?.id,filter:c.stageBack?.filter,sub:c.subSpeaker,text:c.subText}))
  check('intro shot 2: speaker follows the line to Elias; both figures hold their marks while sim stays paused',slotOf(c,'speaker')?.id==='elias'&&slotOf(c,'speaker')?.shared==='player'&&slotOf(c,'speaker')?.anim==='Idle_Talking_Loop'&&slotOf(c,'passenger')?.anim==='Idle_Loop'&&c.stageFigures.length===2&&c.blocksSim===true&&c.missionState==='BRIEFING',JSON.stringify(c.castSlots))
  await shot('11b_pr01_intro_shot2','PR-01 intro shot 2: coupe medium shot with figures, near focus, ELIAS line')
  await shot('19a_pr01_intro_real_elias','PR-01 intro figures: real Elias GLB and Isabella beside the red coupé')

  // Enter advances lines 3 and 4; shots follow the line index.
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.cinematics.shot()?.index===2,null,{timeout:4000})
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.cinematics.shot()?.index===3,null,{timeout:4000})
  await page.waitForTimeout(300)
  c=await camp()
  check('intro lines 3 and 4 advance with Enter; shot 4 is the stage reveal',c.phase==='cinematic'&&c.cine?.shot?.id==='intro-04-stage'&&c.cine.shot.focalLength===35&&c.cine.shot.props.includes('stage')&&c.cine.speaker==='ELIAS'&&c.cine.text==='Through the warehouse, between the crates, stop in the light.',JSON.stringify({shot:c.cine?.shot?.id,sub:c.cine?.speaker}))
  await shot('11c_pr01_intro_last_shot','PR-01 intro last shot: stage reveal with gantry and crates')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='gameplay'&&app.state.mode==='trial'&&app.state.racing&&app.campaign.missions.missionId==='PR-01',null,{timeout:8000})
  c=await camp()
  check('intro ends -> race starts (existing time trial), sim no longer blocked',c.phase==='gameplay'&&c.driveMode==='trial'&&c.racing===true&&c.campaignMission===true&&c.blocksSim===false,JSON.stringify({phase:c.phase,transition:c.transition,racing:c.racing}))
  check('PR-01 active run saved',c.save?.run?.id==='PR-01'&&c.save?.run?.phase==='active'&&c.save?.run?.state==='ACTIVE')
  check('drive-and-talk live window: Isabella stand-in in frame over the running game',c.transition==='cinematic-live'&&c.stageHidden===false&&c.stageLive===true&&c.stageFigures.length===1&&figOf(c,'isabella')?.visible===true&&figOf(c,'isabella')?.layer===2&&slotOf(c,'player')?.id==='isabella'&&slotOf(c,'player')?.source==='stand-in'&&!slotOf(c,'speaker')&&slotOf(c,'player')?.anim==='Idle_Loop'&&c.blocksSim===false&&c.racing===true,JSON.stringify({live:c.stageLive,figs:c.stageFigures,slots:c.castSlots}))
  check('intro scene flags: seen + done, not skipped',c.flags.includes('scene.PR01_INTRO_01.seen')&&c.flags.includes('scene.PR01_INTRO_01.done')&&!c.flags.includes('scene.PR01_INTRO_01.skipped'))

  // ---- M2-T3: drive-and-talk beside the running sim ----
  check('drive-and-talk starts beside the race: cinematic-live, not paused, autoAdvance',c.transition==='cinematic-live'&&c.blocksSim===false&&c.talk?.id==='PR01_DRIVE_01'&&c.talk.auto===true&&c.talk.text==='Through the warehouse. Between the crates.'&&c.subHidden===false&&c.subSpeaker==='ELIAS'&&c.racing===true,JSON.stringify({transition:c.transition,talk:c.talk,sub:c.subSpeaker}))
  const talkT=c.timing
  await page.keyboard.down('w') // start the trial timer: the sim must run beside the talk
  await page.waitForFunction(t=>app.state.started&&app.state.timing>t+0.4&&app.campaign.dialogue.state!=='closed',talkT,{timeout:9000})
  await page.keyboard.up('w')
  await page.waitForTimeout(120)
  c=await camp()
  check('drive-and-talk: race timer runs while the subtitle is on screen',c.timing>talkT&&c.blocksSim===false&&c.subHidden===false&&c.racing===true&&c.transition==='cinematic-live',JSON.stringify({before:talkT,after:c.timing}))
  await shot('11d_pr01_drive_talk','PR-01 drive-and-talk: canon coach subtitle beside the running time trial')
  await shot('18b_pr01_drive_talk_figures','PR-01 drive-and-talk figures: live stage window with Isabella stand-in in frame')
  await page.waitForFunction(()=>app.campaign.dialogue.current()?.speaker==='ISABELLA'&&app.campaign.dialogue.current()?.reveal?.complete===true,null,{timeout:10000})
  c=await camp()
  check('drive-and-talk auto-advances to line 2 without pausing the sim',c.phase==='gameplay'&&c.transition==='cinematic-live'&&c.blocksSim===false&&c.talk?.speaker==='ISABELLA'&&c.subText==='I see the pool of light.'&&c.racing===true,c.subText)
  check('drive-and-talk line 2: driver figure moves to the talking loop while the race runs',slotOf(c,'speaker')?.id==='isabella'&&slotOf(c,'speaker')?.shared==='player'&&slotOf(c,'player')?.anim==='Idle_Talking_Loop'&&c.stageLive===true&&c.stageFigures.length===1&&c.blocksSim===false,JSON.stringify(c.castSlots))
  await page.keyboard.press('Enter')
  await page.waitForTimeout(120)
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.transitions.mode==='mission'&&app.campaign.dialogue.state==='closed',null,{timeout:5000})
  c=await camp()
  check('drive-and-talk ends back in mission mode; sim never paused',c.phase==='gameplay'&&c.transition==='mission'&&c.blocksSim===false&&c.stageHidden===true&&c.flags.includes('scene.PR01_DRIVE_01.done'),c.transition)
  check('drive-and-talk end: live window closes and character figures are removed',c.stageHidden===true&&c.stageLive===false&&c.stageFigures.length===0&&c.castSlots.length===0,JSON.stringify({figs:c.stageFigures,slots:c.castSlots}))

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
  check('Retry restarts PR-01 without briefing or intro (attempts kept)',c.phase==='gameplay'&&c.attempts===1&&c.driveMode==='trial'&&c.racing===true&&c.transition==='mission'&&c.dialogueState==='closed')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>app.state.started&&app.state.kmh>15,null,{timeout:15000})
  await page.keyboard.up('w')
  c=await camp()
  check('PR-01 time trial drives after retry',c.timing>0.2&&c.kmh>=10,JSON.stringify({kmh:c.kmh,timing:c.timing}))
  await page.keyboard.press('F9') // show debug panel again for Force finish
  await page.waitForFunction(()=>!document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})
  await click('force-finish')
  await page.keyboard.press('F9') // hide debug panel for clean outro screenshots
  await page.waitForFunction(()=>document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})

  // ---- M2-T3: PR-01 canon outro cutscene before the PASS card ----
  await page.waitForFunction(()=>app.campaign.phase==='cinematic'&&app.campaign.cinematics.id==='PR01_OUTRO_01'&&app.campaign.missions.state==='SUCCESS',null,{timeout:8000})
  await page.waitForFunction(()=>app.campaign.cinematics.view()?.reveal?.complete===true,null,{timeout:7000})
  await page.waitForTimeout(250)
  c=await camp()
  check('outro cutscene plays first: sim locked, stage shot 1, ISABELLA line, pass already saved',c.phase==='cinematic'&&c.transition==='cinematic-lock'&&c.blocksSim===true&&c.missionState==='SUCCESS'&&c.cine?.shot?.id==='outro-01-bay'&&c.barH>20&&c.stageHidden===false&&c.subSpeaker==='ISABELLA'&&c.subText==='The camera in the car is still recording. I have the memory card.'&&c.save?.best?.['PR-01']?.time>0&&c.save?.run?.phase==='result',JSON.stringify({shot:c.cine?.shot?.id,sub:c.subSpeaker}))
  check('outro shot 1: locked cutscene brings back real Elias and Isabella; Isabella speaks',c.phase==='cinematic'&&c.blocksSim===true&&c.stageHidden===false&&c.stageLive===false&&c.stageFigures.length===2&&slotOf(c,'player')?.id==='elias'&&slotOf(c,'player')?.source==='glb'&&slotOf(c,'player')?.tris>=60000&&slotOf(c,'player')?.clips?.includes('Idle_Loop')&&slotOf(c,'passenger')?.id==='isabella'&&slotOf(c,'speaker')?.id==='isabella'&&slotOf(c,'passenger')?.anim==='Idle_Talking_Loop'&&slotOf(c,'player')?.anim==='Idle_Loop',JSON.stringify(c.castSlots))
  await shot('19b_pr01_outro_real_elias','PR-01 outro hidden bay: real Elias GLB and Isabella, first dialogue line')
  // Enter through 4 spoken lines -> action-only taxi line (shot 5, taxi prop visible).
  for(let i=0;i<4;i++){await page.keyboard.press('Enter');await page.waitForTimeout(90)}
  await page.waitForTimeout(300)
  c=await camp()
  check('outro action line (taxi): no speaker name, action text shown, taxi prop on shot 5',c.phase==='cinematic'&&c.cine?.shot?.id==='outro-05-taxi'&&c.cine.shot.props.includes('taxi')&&c.taxiVisible===true&&c.subSpeaker===''&&/taxi/i.test(c.subAction)&&c.subText==='',JSON.stringify({shot:c.cine?.shot?.id,speaker:c.subSpeaker,action:c.subAction,taxi:c.taxiVisible}))
  check('outro taxi line: Isabella figure moves to the taxi while Elias stays',slotOf(c,'passenger')?.pos?.[0]===-4.9&&slotOf(c,'passenger')?.visible===true&&slotOf(c,'player')?.pos?.[0]===-1.6&&slotOf(c,'player')?.visible===true&&c.stageFigures.length===2,JSON.stringify(c.castSlots))
  await shot('13b_pr01_outro_taxi','PR-01 outro shot 5: action line, Isabella figure by the taxi, ELIAS stays')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.cinematics.shot()?.index===5,null,{timeout:4000})
  await page.waitForTimeout(350)
  c=await camp()
  check('outro last shot: police lights and long-coat action line, no character shown',c.phase==='cinematic'&&c.cine?.shot?.id==='outro-06-gate'&&c.cine.shot.props.includes('police')&&c.policeVisible===true&&c.subSpeaker===''&&/long coat/.test(c.subAction),JSON.stringify({shot:c.cine?.shot?.id,action:c.subAction,police:c.policeVisible}))
  check('outro gate line: Isabella hidden in the taxi, Elias stays on stage',slotOf(c,'passenger')?.visible===false&&slotOf(c,'player')?.visible===true&&figOf(c,'isabella')?.visible===false&&figOf(c,'elias')?.visible===true,JSON.stringify({slots:c.castSlots,figs:c.stageFigures}))
  await shot('13c_pr01_outro_police','PR-01 outro last shot: police lights at the gate, Elias stays, long-coat action line')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='result'&&app.campaign.missions.state==='SUCCESS',null,{timeout:8000})
  c=await camp()
  check('outro ends -> PASS card with unlocked L-01 and best result',c.cardTitle==='PASS'&&/L-01 Closing Time/.test(c.cardText)&&/Best result saved/.test(c.cardText)&&c.transition==='result'&&c.stageHidden===true,c.cardText.slice(0,240))
  check('after outro result: stage hidden and character figures cleared',c.stageHidden===true&&c.stageFigures.length===0&&c.castSlots.length===0,JSON.stringify({figs:c.stageFigures,slots:c.castSlots}))
  check('outro flags: seen + done, not skipped; prologue_done saved',c.flags.includes('scene.PR01_OUTRO_01.seen')&&c.flags.includes('scene.PR01_OUTRO_01.done')&&!c.flags.includes('scene.PR01_OUTRO_01.skipped')&&c.save?.flags?.prologue_done===true)
  check('PR-01 unlock saved: prologue_done, L-01 current, chapter 1, best time',c.save?.flags?.prologue_done===true&&c.save?.mission==='L-01'&&c.save?.chapter===1&&c.save?.completed?.includes('PR-01')&&c.save?.best?.['PR-01']?.time>0,JSON.stringify({chapter:c.save?.chapter,mission:c.save?.mission,best:c.save?.best?.['PR-01']}))
  await shot('13_pr01_result_pass','PR-01 PASS after the outro: next mission L-01 unlocked, best result saved')
  await click('continue')
  await page.waitForFunction(()=>app.campaign.phase==='story',null,{timeout:5000})
  // Debug panel is still hidden from the outro screenshot step.
  c=await camp()
  check('debug panel stays hidden through outro, result and continue',c.debugHidden===true)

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
  await closeStradaMenu()
  await click('open-select')
  await page.waitForFunction(()=>app.campaign.phase==='select',null,{timeout:5000})
  await page.keyboard.press('F9')
  await page.waitForFunction(()=>document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})
  c=await camp()
  const row2=id=>c.selectRows.find(r=>r.id===id)
  check('reload mission select shows PR-01 complete with best and L-01 available',row2('PR-01').state==='complete'&&/^Best /.test(row2('PR-01').best)&&row2('L-01').state==='available'&&row2('L-02').state==='locked')
  await shot('16_reload_mission_select_persisted','After reload: mission select shows PR-01 complete with best, L-01 available')

  // ---- M2-T3: replay PR-01 and skip the intro and outro; skip flags set once each ----
  await page.locator('#campaign [data-campaign-action="start-mission:PR-01"]').click()
  await page.waitForFunction(()=>app.campaign.phase==='briefing'&&app.campaign.missions.missionId==='PR-01',null,{timeout:5000})
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>app.campaign.phase==='cinematic'&&app.campaign.cinematics.id==='PR01_INTRO_01',null,{timeout:5000})
  await click('skip-intro')
  await page.waitForFunction(()=>app.campaign.phase==='gameplay'&&app.state.mode==='trial'&&app.state.racing,null,{timeout:8000})
  c=await camp()
  check('skip intro: race starts at once, skip flag set once, done flag kept, talk not replayed',c.phase==='gameplay'&&c.racing===true&&c.blocksSim===false&&c.transition==='mission'&&c.dialogueState==='closed'&&c.flags.includes('scene.PR01_INTRO_01.skipped')&&c.flags.includes('scene.PR01_INTRO_01.done')&&c.skipLog.filter(f=>f==='scene.PR01_INTRO_01.skipped').length===1&&c.save?.flags?.['scene.PR01_INTRO_01.skipped']===true&&c.stageHidden===true,JSON.stringify({skipLog:c.skipLog,transition:c.transition}))
  await page.keyboard.press('F9')
  await page.waitForFunction(()=>!document.querySelector('#campaign .od-debug').hidden,null,{timeout:3000})
  await click('force-finish')
  await page.waitForFunction(()=>app.campaign.phase==='cinematic'&&app.campaign.cinematics.id==='PR01_OUTRO_01',null,{timeout:8000})
  await click('skip-intro')
  await page.waitForFunction(()=>app.campaign.phase==='result'&&app.campaign.missions.state==='SUCCESS',null,{timeout:8000})
  c=await camp()
  check('skip outro: PASS card at once, outro skip flag set once, intro skip flag still once',c.phase==='result'&&c.cardTitle==='PASS'&&c.flags.includes('scene.PR01_OUTRO_01.skipped')&&c.flags.includes('scene.PR01_OUTRO_01.done')&&c.skipLog.filter(f=>f==='scene.PR01_OUTRO_01.skipped').length===1&&c.skipLog.filter(f=>f==='scene.PR01_INTRO_01.skipped').length===1&&c.save?.flags?.['scene.PR01_OUTRO_01.skipped']===true&&c.stageHidden===true,JSON.stringify({skipLog:c.skipLog}))
  await shot('17_replay_skip_outro_result','Replay: outro skipped once, PASS card shown immediately')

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
