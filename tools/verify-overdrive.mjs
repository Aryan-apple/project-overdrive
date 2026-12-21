// Project Overdrive web run check: opens the game from localhost in Chrome,
// drives the real UI (menu, race, free drive, route, garage, photo), takes
// screenshots and records console errors, failed requests and timings.
// Usage: node tools/verify-overdrive.mjs
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here=path.dirname(fileURLToPath(import.meta.url))
const game=path.resolve(here,'..')
const web=path.resolve(game,'..')
const out=process.env.SHOTS||path.join(web,'screenshots')
const chrome=process.env.CHROME||path.join(web,'tools','chrome','chrome-win64','chrome.exe')
const url=process.env.URL||'http://127.0.0.1:5173/?diagnostics=1'
await mkdir(out,{recursive:true})
const report={started:new Date().toISOString(),url,chrome,errors:[],warnings:[],failedRequests:[],external:[],shots:[],notes:[]}
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a)
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--enable-gpu','--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
let guard
try{
  guard=setTimeout(()=>{report.errors.push('Time budget exceeded');void browser.close()},260000)
  const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1})
  page.on('console',m=>{
    const t=m.text()
    if(m.type()==='error')report.errors.push('console: '+t.slice(0,1000))
    else if(m.type()==='warning')report.warnings.push(t.slice(0,400))
    else if(/error|fail|missing|not found|404/i.test(t))report.notes.push(t.slice(0,400))
  })
  page.on('pageerror',e=>{report.errors.push('pageerror: '+String(e).slice(0,1000));log('PAGEERROR',String(e).slice(0,200))})
  page.on('requestfailed',r=>report.failedRequests.push(r.method()+' '+r.url()+' '+(r.failure()?.errorText||'')))
  page.on('response',r=>{if(r.status()>=400)report.failedRequests.push(r.status()+' '+r.url())})
  page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(url).origin)report.external.push(r.url())})
  const settle=async()=>{await page.waitForFunction(()=>!app.dirty&&(!app.still||app.samples>=8),null,{timeout:20000}).catch(()=>{});await page.waitForTimeout(120)}
  const shot=async(id,title)=>{await settle();await page.screenshot({path:path.join(out,id+'.png')});report.shots.push({id,title});log('shot',id)}
  const click=async(action)=>{await page.waitForFunction(a=>{const el=document.querySelector('#overlay [data-action="'+a+'"]');return !!el&&!el.disabled},action,{timeout:8000});await page.locator('#overlay [data-action="'+action+'"]').first().click()}
  const pageIs=async(p)=>page.waitForFunction(x=>app.menu.page===x,p,{timeout:8000})
  const state=()=>page.evaluate(()=>{const s=app.state,g=app.game;return{car:g.car.data.id,d:Math.round(s.d),kmh:Math.round(s.kmh),gear:s.gear,racing:!!s.racing,competing:!!s.competing,started:!!s.started,autopilot:!!s.autopilot,place:s.race?.place,total:s.race?.total,camera:g.camIndex,scale:g.scale,calls:g.r.info.render.calls,triangles:g.r.info.render.triangles,size:[g.r.domElement.width,g.r.domElement.height],webgl:g.r.getContext().getParameter(g.r.getContext().VERSION)}})

  const t0=Date.now()
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
  await page.waitForFunction(()=>window.ready||document.querySelector('#load.error'),null,{polling:200,timeout:160000})
  if(!await page.evaluate(()=>!!window.ready))throw Error('Load failed: '+await page.locator('#loadMessage').textContent())
  report.loadMs=Date.now()-t0
  Object.assign(report,await page.evaluate(()=>{
    const gl=game.r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
    return{gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',webgl:gl.getParameter(gl.VERSION),userAgent:navigator.userAgent,hardware:navigator.hardwareConcurrency,resources:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)).length,transport:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)).map(r=>r.transferSize).reduce((a,b)=>a+b,0)}
  }))
  report.start=await state()
  log('ready in',report.loadMs,'ms gpu',report.gpu)
  await shot('01_start_lago_di_sera','Start screen after load, parked at Lago di Sera')
  report.start=await state()

  // Pause menu
  await page.keyboard.press('Escape');await pageIs('pause');await shot('02_menu_pause','Pause menu')
  await click('settings');await pageIs('settings');await shot('03_menu_settings','Settings page')
  await click('back');await pageIs('pause')

  // Road race: 6 cars
  await click('race');await pageIs('race');await shot('04_menu_road_race','Road race start page')
  await click('raceNow');await page.waitForFunction(()=>app.menu.page===''&&state.competing,{timeout:8000})
  await page.keyboard.down('w')
  await page.waitForFunction(()=>state.started&&state.kmh>25,null,{timeout:15000}).catch(()=>report.errors.push('Race did not start on throttle'))
  await page.waitForTimeout(4200)
  report.race=await state()
  await shot('05_race_running','Road race in progress, player throttle held')
  report.race=await state()
  log('race',JSON.stringify(report.race))
  await page.keyboard.up('w')

  // Race pause / standings, then leave race
  await page.keyboard.press('Escape');await pageIs('pause');await shot('06_race_pause','Pause menu during road race')
  await click('standings');await pageIs('standings');await shot('07_race_standings','Race standings')
  await click('back');await pageIs('pause')
  await click('endRace');await pageIs('endRace');await click('endRaceNow')
  await page.waitForFunction(()=>app.menu.page===''&&!state.competing,null,{timeout:8000})
  await page.waitForTimeout(800)

  // Free drive: cruise + frame timing
  await page.evaluate(()=>{window.__periods=[];const o=game.draw;game.draw=function(...a){if(!app.still)window.__periods.push([performance.now(),state.d]);return o.apply(this,a)}})
  await page.keyboard.press('v')
  await page.waitForFunction(()=>state.autopilot&&state.kmh>10,null,{timeout:8000})
  await page.waitForTimeout(3200)
  await shot('08_free_drive_cruise','Free drive on cruise control')
  await page.waitForTimeout(2200)
  report.drive=await page.evaluate(()=>{
    const l=window.__periods,m=l.filter(r=>r[0]>l[0][0]+900),f=m.slice(1).map((v,i)=>v[0]-m[i][0]).sort((a,b)=>a-b)
    return{fps:m.length?+(f.length*1000/(m[m.length-1][0]-m[0][0])).toFixed(1):0,frames:f.length,medianMs:+f[Math.floor(f.length*.5)]?.toFixed(2),p95Ms:+f[Math.floor(f.length*.95)]?.toFixed(2),stalls:f.filter(t=>t>150).length,kmh:Math.round(state.kmh),meters:Math.round(state.d),hud:!app.hud.root.hidden,scale:game.scale}}
  )
  report.driveState=await state()
  log('drive',JSON.stringify(report.drive))
  await page.keyboard.press('Escape');await pageIs('pause')
  await click('resume');await page.waitForFunction(()=>app.menu.page==='',{timeout:8000})

  // Route: all remaining sections via the route menu
  const routeShots=[['09_bosco_verde',1,'Bosco Verde: old forest start'],['10_san_luca',2,'San Luca: villages and harbour start'],['11_val_di_rocca',3,'Val di Rocca: upper valley start'],['12_passo_delle_aquile',4,'Passo delle Aquile: mountain pass start'],['13_costa_d_oro',5,'Costa d\'Oro: sunset coast start']]
  for(const [id,i,title] of routeShots){
    await page.keyboard.press('Escape');await pageIs('pause')
    await click('route');await pageIs('route')
    if(i===1)await shot('14_menu_route','Route map page')
    await click('sector-'+i);await pageIs('travel');await click('travelNow')
    await page.waitForFunction(()=>app.menu.page==='',{timeout:8000})
    await page.waitForTimeout(1400);await shot(id,title)
  }

  // Photo mode (free camera around the parked car)
  await page.keyboard.press('Escape');await pageIs('pause')
  await click('photo');await pageIs('photo');await page.waitForTimeout(700);await shot('15_photo_mode','Photo mode around the car')
  await click('back');await pageIs('pause')

  // Garage: all three cars
  await click('garage');await pageIs('garage');await page.waitForTimeout(500);await shot('16_garage_verona_corsa_6s','Garage: Verona Corsa 6S')
  await click('car-1');await page.waitForFunction(()=>state.carId===1&&!app.menu.busy,null,{timeout:15000});await page.waitForTimeout(600);await shot('17_garage_verona_falco_r','Garage: Verona Falco R')
  await click('car-2');await page.waitForFunction(()=>state.carId===2&&!app.menu.busy,null,{timeout:15000});await page.waitForTimeout(600);await shot('18_garage_verona_strale_82','Garage: Verona Strale 82')
  report.cars=await page.evaluate(()=>({current:app.state.carId,name:app.game.car.data.name,all:app.game.lineup?undefined:undefined}))
  report.audio=await page.evaluate(()=>({context:app.audio.ctx?.state||app.audio.context?.state||'unknown',muted:app.prefs.muted}))
  await page.keyboard.press('Escape');await pageIs('pause')
  await click('resume');await page.waitForFunction(()=>app.menu.page==='',{timeout:8000})
}catch(error){
  report.errors.push('script: '+String(error?.message||error).slice(0,600))
  log('ERROR',String(error?.message||error).slice(0,300))
}finally{
  clearTimeout(guard)
  await browser.close()
  report.ended=new Date().toISOString()
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))
  log('DONE shots',report.shots.length,'errors',report.errors.length,'warnings',report.warnings.length,'failed',report.failedRequests.length)
  log('errors',JSON.stringify(report.errors.slice(0,10)))
  log('failed',JSON.stringify(report.failedRequests.slice(0,10)))
}
