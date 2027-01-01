// The owner's Photo mode captures. Keep two decoded frames, never a pile of
// full-screen textures. The game starts the instant WebGL is ready.
import {asset} from './asset.js'
import {CITY} from './maps/index.js'
export const plates=[
  [2,'Island fortress','Lago di Sera',.47],
  [8,'Pines over the lake','Passo delle Aquile',.73],
  [5,'Wet lakeside road','Passo delle Aquile',.50],
  [1,'Island lighthouse','Passo delle Aquile',.42],
  [3,'Steel truss bridge','Passo delle Aquile',.56],
  [6,'Forest bend','Passo delle Aquile',.50],
  [7,'Lake overlook','Passo delle Aquile',.54],
  [4,'Bridge at dusk','Passo delle Aquile',.57],
  [9,'Trees above the water','Passo delle Aquile',.51]
]
const londonPlates=[
  [2,'Half Light','London loop',.47],
  [8,'Westminster','London loop',.73],
  [5,'South Bank','London loop',.50],
  [1,'Tower Bridge and the City','London loop',.42],
  [3,'Docklands','London loop',.56],
  [6,'Camden return','London loop',.50],
  [7,'Half Light','London loop',.54],
  [4,'Westminster','London loop',.57],
  [9,'London loop','3,300 m',.51]
]
const gallery=CITY?londonPlates:plates
export const readyText=CITY?'Ready in London':'Ready at Lago di Sera'
const key=CITY?'project-overdrive-london-plates':'strada-passo-sera-plates'
export function showPlates(loader){
  const frames=loader.querySelectorAll('.plate')
  const note=loader.querySelector('.photoNote')
  if(frames.length!==2||!note)return ()=>{}
  const car=loader.querySelector('#plateName'),place=loader.querySelector('#platePlace')
  const caption=entry=>{
    if(!entry)return
    car.textContent=entry[1];place.textContent=entry[2]
  }
  // Show the map's own text before the first frame advances.
  caption(gallery[0])
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let front=0,timer,closed=false,index=0
  // On quick repeat visits pick up the gallery where it left off.
  try{index=Number(localStorage.getItem(key))||0}catch{}
  if(!Number.isInteger(index)||index<0||index>=gallery.length)index=0
  const queue=ms=>{if(!closed)timer=setTimeout(advance,ms)}
  function remember(){try{localStorage.setItem(key,String((index+1)%gallery.length))}catch{}}
  async function advance(){
    if(closed||loader.hidden||loader.classList.contains('done'))return
    if(document.hidden){queue(980);return}
    const frame=frames[1-front]
    const [id,name,region,crop]=gallery[index]
    frame.fetchPriority='low'
    frame.src=asset('./plates/'+id+'.webp')
    frame.style.objectPosition=(100*crop)+'% 50%'
    try{await frame.decode()}catch{
      // Slow networks can skip a plate without ever delaying the road.
      index=(index+1)%gallery.length
      queue(1610);return
    }
    if(closed)return
    remember()
    frame.classList.add('visible')
    frames[front].classList.remove('visible')
    front=1-front
    if(!reduced)note.animate?.([{opacity:0},{opacity:1}],{duration:540,easing:'ease-out'})
    caption([id,name,region,crop])
    index=(index+1)%gallery.length
    queue(reduced?6300:4380)
  }
  if(index===0){
    remember()
    index=1
    frames[0].addEventListener('error',()=>{clearTimeout(timer);queue(0)},{once:true})
    queue(frames[0].complete&&!frames[0].naturalWidth?0:3880)
  }else queue(0)
  return ()=>{
    closed=true;clearTimeout(timer)
    // The title fades over the first complete frame. Free decoded memory
    // after the dissolve, preserving the inline error message if needed.
    setTimeout(()=>{for(const frame of frames)frame.removeAttribute('src')},580)
  }
}
