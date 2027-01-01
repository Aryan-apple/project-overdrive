// Project Overdrive main menu tests: title screen, map switch, original STRADA
// back button, keyboard navigation, and pause -> main menu transition.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {parseHTML} from 'linkedom'
import {lineup} from '../src/motor.js'
import {Drive} from '../src/drive.js'
import {LightRig} from '../src/light.js'
import {Glance} from '../src/glance.js'
import {Renderer} from '../src/renderer.js'
import {WorkTimer} from '../src/driving-resolution.js'
import {TextureLoader,Texture} from 'three'

const {window,document}=parseHTML(await readFile(new URL('../index.html',import.meta.url),'utf8'))
const saved=new Map(), listeners=new Map()
const empty=()=>{}
class Pen{
  setTransform=empty;save=empty;restore=empty;clip=empty
  beginPath=empty;closePath=empty;arc=empty;moveTo=empty;lineTo=empty
  clearRect=empty;fillRect=empty;rotate=empty;translate=empty;scale=empty
  fill=empty;stroke=empty;setLineDash=empty;fillText=empty
  createLinearGradient(){return {addColorStop:empty}}
}
Object.assign(globalThis,{
  window,document,devicePixelRatio:1,location:{search:'',href:'http://127.0.0.1:5173/'},
  Path2D:Pen,matchMedia:()=>({matches:false}),
  localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k),removeItem:k=>saved.delete(k)},
  addEventListener:(type,fn)=>listeners.set(type,fn),requestAnimationFrame:()=>{}
})
window.HTMLElement.prototype.scrollIntoView=()=>{}
window.HTMLCanvasElement.prototype.getContext=()=>new Pen()
TextureLoader.prototype.loadAsync=async()=>new Texture()
const {Strada}=await import('../src/main.js')
const {ORIGINAL_URL,mapUrl}=await import('../src/menu.js')
const {brand}=await import('../src/icons.js')

function fakeApp(){
  saved.clear()
  const opened=[]
  const u=new LightRig({}).u
  const a=new Strada()
  a.ready=true
  a.openUrl=url=>opened.push(url)
  a.game={
    canvas:{clientWidth:1920,clientHeight:1080},rig:new LightRig({}),look:new Glance(),data:{},
    cockpit:{repair:empty},resize:empty,crashes:{reset:empty,impact:empty},trails:{reset:empty},
    leaves:{reset:empty},nature:{density:1},draw:empty,refine:empty,
    setFidelity:Renderer.prototype.setFidelity,u,sunCache:{},
    landscape:{configure:empty},cubeTarget:{setSize:empty},
    async changeCar(){},car:{setPaint:empty,setDesign:empty}
  }
  a.workTimer=new WorkTimer({getExtension:()=>null})
  a.applyPrefs()
  return {app:a,opened}
}

test('Index and brand mark drop the old STRADA SVG wordmark and ship Inter OFL fonts',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8')
  assert.match(html,/<title>Project Overdrive<\/title>/)
  assert.doesNotMatch(html,/aria-label="Strada"/)
  assert.match(html,/OVERDRIVE/)
  assert.doesNotMatch(brand,/aria-label="Strada"/)
  assert.match(brand,/OVERDRIVE/)
  assert.ok(existsSync(new URL('../public/fonts/Inter-Regular.woff2',import.meta.url)))
  assert.ok(existsSync(new URL('../public/fonts/Inter-SemiBold.woff2',import.meta.url)))
  const lic=await readFile(new URL('../public/fonts/INTER-LICENSE.txt',import.meta.url),'utf8')
  assert.match(lic,/SIL OPEN FONT LICENSE Version 1\.1/)
})

test('mapUrl sets ?map=london for London and clears it for Passo Sera',()=>{
  assert.equal(mapUrl('london','http://127.0.0.1:5173/'),'/?map=london')
  assert.equal(mapUrl('london','http://127.0.0.1:5173/?foo=1'),'/?foo=1&map=london')
  assert.equal(mapUrl('passo','http://127.0.0.1:5173/?map=london'),'/')
  assert.equal(mapUrl('passo','http://127.0.0.1:5173/?map=london&foo=1'),'/?foo=1')
  assert.equal(ORIGINAL_URL,'https://github.com/Leonxlnx/Strada')
})

test('Title menu renders map choice, primary Drive, Original STRADA button and supports keyboard navigation',async()=>{
  const {app,opened}=fakeApp()
  const m=app.menu
  m.show('title')
  assert.equal(m.page,'title')
  assert.equal(m.root.className,'title')
  assert.equal(document.getElementById('hud').hidden,true)
  assert.ok(m.root.querySelector('[data-action="map-passo"]'))
  assert.ok(m.root.querySelector('[data-action="map-london"]'))
  assert.equal(m.root.querySelector('[data-action="map-passo"]').getAttribute('aria-pressed'),'true')
  assert.equal(m.root.querySelector('[data-action="map-london"]').getAttribute('aria-pressed'),'false')
  assert.ok(m.root.querySelector('[data-action="resume"].odPrimary'))
  const orig=m.root.querySelector('[data-action="original-strada"]')
  assert.ok(orig)
  assert.match(orig.textContent,/Original STRADA/)
  assert.ok(m.orbit.shift>0)

  // Selecting active map is a no-op; switching to London navigates to ?map=london.
  await m.act('map-passo')
  assert.deepEqual(opened,[])
  m.key('ArrowRight')
  assert.deepEqual(opened,['/?map=london'])

  // Original STRADA button opens the upstream STRADA repository.
  await m.act('original-strada')
  assert.equal(opened.at(-1),'https://github.com/Leonxlnx/Strada')

  // Arrow navigation and Enter on Garage opens Garage; Escape goes back to title.
  const idx=m.items.findIndex(b=>b.dataset.action==='garage')
  assert.ok(idx>0)
  for(let i=0;i<idx;i++)m.key('ArrowDown')
  assert.equal(m.index,idx)
  m.key('Enter')
  assert.equal(m.page,'garage')
  m.key('Escape')
  assert.equal(m.page,'title')

  // Escape on title closes the menu to drive and shows HUD.
  m.key('Escape')
  assert.equal(m.page,'')
  assert.equal(document.getElementById('hud').hidden,false)

  // Pause menu keeps Resume (0) and Change car (1), and adds Main menu at the end.
  m.show('pause')
  assert.equal(m.items[0].dataset.action,'resume')
  assert.equal(m.items[1].dataset.action,'garage')
  const mainItem=m.root.querySelector('[data-action="title"]')
  assert.ok(mainItem)
  await m.act('title')
  assert.equal(m.page,'title')
})

test('Credits and licences screen keeps the music credit lines and links the notices file',async()=>{
  const {app}=fakeApp()
  const m=app.menu
  m.show('title')
  assert.ok(m.root.querySelector('.odNav [data-action="licences"]'))
  m.show('licences')
  const text=m.root.textContent
  assert.match(text,/Credits & licences/)
  assert.match(text,/"Hypnothis" Kevin MacLeod \(incompetech\.com\)/)
  assert.match(text,/"Water Prelude" Kevin MacLeod \(incompetech\.com\)/)
  assert.match(text,/Creative Commons: By Attribution 4\.0 License/)
  assert.match(text,/creativecommons\.org\/licenses\/by\/4\.0/)
  assert.ok(m.root.querySelector('a[href="./THIRD_PARTY_NOTICES.md"]'))
  assert.equal(m.root.querySelector('.odLicences')!==null,true)
  m.key('Escape')
  assert.equal(m.page,'')
})
