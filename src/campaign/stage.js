// CampaignStage: placeholder stand-in stage for Milestone 2 cutscenes.
// NOT final art, NOT the Docklands layout and NOT the London map. It is a
// simple night street set with the Half Light feel (oxblood and cream front,
// warm windows, wet dark road) plus a film-stage lane with crates, a gantry,
// a pool of light and a red coupé placeholder. M2-T4 adds character figure
// roots on the sharp foreground layer (layer 1) and a small live stage window
// for drive-and-talk beside the running sim.
// A shot from the shot list drives the camera (position, look-at, focal
// length, depth-of-field blur) and the sequence manager drives the order.
// Two canvases: the blurred backdrop (layer 0) and the sharp foreground
// (layer 1: red coupé, taxi placeholder, rain, characters).
import * as T from 'three'
import {fovFromFocal,dofBlur} from './cinematics.js'

const rng=(seed=7)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}

export class CampaignStage{
  constructor(el){
    this.el=el
    this.backCanvas=el.querySelector('.od-stage-back')
    this.frontCanvas=el.querySelector('.od-stage-front')
    if(!this.backCanvas||!this.frontCanvas)throw Error('stage canvases missing')
    this.rb=new T.WebGLRenderer({canvas:this.backCanvas,antialias:false,alpha:false,powerPreference:'high-performance'})
    this.rf=new T.WebGLRenderer({canvas:this.frontCanvas,antialias:false,alpha:true,powerPreference:'high-performance'})
    this.rb.setClearColor(0x05080d,1)
    this.rf.setClearColor(0x000000,0)
    this.camera=new T.PerspectiveCamera(40,16/9,0.1,220)
    this.scene=new T.Scene()
    this.scene.fog=new T.FogExp2(0x070b12,0.022)
    this.time=0
    this.lastBlur=-1
    this.police=null
    this.taxi=null
    this.rain=null
    this.size={w:0,h:0}
    this.build()
  }
  mesh(geo,mat,{x=0,y=0,z=0,layer=0,parent=null}={}){
    const m=new T.Mesh(geo,mat)
    m.position.set(x,y,z)
    m.layers.set(layer)
    ;(parent||this.scene).add(m)
    return m
  }
  box(w,h,d,color,{x=0,y=0,z=0,layer=0,parent=null,rough=.65,metal=0,emissive=0}={}){
    const mat=emissive
      ?new T.MeshBasicMaterial({color})
      :new T.MeshStandardMaterial({color,roughness:rough,metalness:metal})
    return this.mesh(new T.BoxGeometry(w,h,d),mat,{x,y,z,layer,parent})
  }
  group(x=0,y=0,z=0,layer=0){
    const g=new T.Group()
    g.position.set(x,y,z)
    g.layers.set(layer)
    this.scene.add(g)
    return g
  }
  build(){
    const S=this.scene
    // Lights: enabled on both camera layers (backdrop 0, foreground 1).
    const hemi=new T.HemisphereLight(0x36465c,0x0a0d12,1.15)
    const moon=new T.DirectionalLight(0x9fb4d0,1.25)
    moon.position.set(-8,14,6)
    const warm1=new T.PointLight(0xffb066,26,18,2),warm2=new T.PointLight(0xffb066,26,18,2),lamp=new T.PointLight(0xffd49a,30,20,2)
    warm1.position.set(-6.4,3.3,-5.4);warm2.position.set(4.4,3.3,-5.4);lamp.position.set(-8.3,4.3,4)
    for(const l of [hemi,moon,warm1,warm2,lamp]){l.layers.enable(0);l.layers.enable(1);S.add(l)}

    // Road and pavement.
    this.box(70,0.1,15,0x0d1218,{y:-0.05,z:0,rough:.32,metal:.25})
    this.box(70,0.18,2.4,0x1a2028,{y:0.08,z:-6.6,rough:.8})
    for(let x=-18;x<=20;x+=4)this.box(1.8,0.02,0.14,0x8c855f,{x,y:0.012,z:0,emissive:true})

    // The Half Light: oxblood and cream frontage, warm windows, sign, door.
    this.box(15,7.6,3,0x3a2b26,{x:-1,y:3.8,z:-8.3,rough:.9})
    this.box(14.6,1.9,0.2,0x5c1519,{x:-1,y:1.25,z:-6.75,rough:.7})
    this.box(14.6,1.5,0.2,0xe3d4b5,{x:-1,y:2.95,z:-6.75,rough:.75})
    this.box(3.6,1.4,0.12,0xffbf6e,{x:-5.2,y:2.72,z:-6.62,emissive:true})
    this.box(3.6,1.4,0.12,0xffbf6e,{x:2.7,y:2.72,z:-6.62,emissive:true})
    this.box(1.3,2.3,0.14,0x12161b,{x:-0.7,y:1.15,z:-6.62})
    this.box(2.4,0.18,0.8,0x4b1015,{x:-0.7,y:2.55,z:-6.3})
    this.box(0.7,0.16,0.3,0xffd9a0,{x:-0.7,y:2.34,z:-6.48,emissive:true})
    this.box(1.1,0.6,0.1,0x1b2026,{x:-7.1,y:5.4,z:-6.86})
    for(const x of [-7.1,-3.6,0.2,3.8,7]){this.box(1.1,0.6,0.1,0x3a3026,{x:x+1.2,y:5.4,z:-6.86})}
    for(const x of [-6.6,-3.2,0.6,4.2]){
      this.box(0.16,0.2,0.16,0xffd49a,{x,y:3.5,z:-6.55,emissive:true})
    }
    // Sign board: THE HALF LIGHT, cream on oxblood.
    if(typeof document!=='undefined'){
      const c=document.createElement('canvas');c.width=1024;c.height=96
      const g=c.getContext('2d')
      if(g){
        g.fillStyle='#4b1015';g.fillRect(0,0,c.width,c.height)
        g.strokeStyle='#c9a15a';g.lineWidth=4;g.strokeRect(8,8,c.width-16,c.height-16)
        g.fillStyle='#f1e3c4';g.font='bold 58px Georgia,serif';g.textAlign='center';g.textBaseline='middle'
        g.fillText('THE HALF LIGHT',c.width/2,c.height/2+4)
        const tex=new T.CanvasTexture(c)
        const sign=new T.Mesh(new T.PlaneGeometry(10.4,0.95),new T.MeshBasicMaterial({map:tex}))
        sign.position.set(-1,4.35,-6.44);sign.layers.set(0);S.add(sign)
      }
    }
    this.box(10.8,1.05,0.16,0x2a0a0d,{x:-1,y:4.35,z:-6.56})

    // Warehouse stage lane: gantry, crates, pool of light.
    this.box(15,8.2,1.2,0x151b22,{x:14,y:4.1,z:-8.4,rough:.85})
    this.box(4.6,4.4,0.2,0x04060a,{x:8.6,y:2.2,z:-7.78,emissive:true})
    this.box(0.38,5.3,0.38,0x6e5c22,{x:7.2,y:2.65,z:-2.8,rough:.5,metal:.4})
    this.box(0.38,5.3,0.38,0x6e5c22,{x:7.2,y:2.65,z:1.8,rough:.5,metal:.4})
    this.box(0.38,0.38,5.4,0x8a7628,{x:7.2,y:5.2,z:-0.5,rough:.5,metal:.4})
    this.box(0.5,0.6,0.5,0x1b2026,{x:7.2,y:4.62,z:-0.5})
    this.box(0.05,1.1,0.05,0x8f9aa3,{x:7.2,y:3.8,z:-0.5})
    const crateCols=[0x5a4a34,0x6d5a3e,0x4d3f2c]
    let ci=0
    for(const z of [-2.2,1.5]){
      for(const x of [3.0,3.95,4.9,5.85,6.8]){
        this.box(0.88,0.88,0.88,crateCols[ci++%3],{x,y:0.44,z,rough:.85})
        if(ci%3===0)this.box(0.88,0.88,0.88,crateCols[ci++%3],{x,y:1.32,z,rough:.85})
      }
    }
    const pool=this.mesh(new T.CircleGeometry(1.7,28),new T.MeshBasicMaterial({color:0xffd28c,transparent:true,opacity:.32}),{x:7.2,y:0.022,z:0})
    pool.rotation.x=-Math.PI/2
    // Lighting stands on the apron.
    for(const [x,z] of [[3.4,3.2],[5.6,4.1],[9.4,3.4]]){
      this.box(0.08,2.2,0.08,0x20262d,{x,y:1.1,z})
      this.box(0.7,0.5,0.12,0xffe6bd,{x,y:2.3,z,emissive:true})
    }
    // Street lamp.
    this.box(0.12,4.6,0.12,0x1b222a,{x:-9.6,y:2.3,z:4.2})
    this.box(1.2,0.1,0.12,0x1b222a,{x:-9.05,y:4.55,z:4.2})
    this.box(0.62,0.16,0.3,0xffe0a8,{x:-8.5,y:4.42,z:4.2,emissive:true})
    // Distant silhouettes for depth.
    for(const [x,w,h] of [[-20,8,9],[-11,6,11],[2,7,10],[10,6,12],[20,9,8]]){
      this.box(w,h,4,0x0b1016,{x,y:h/2,z:-17})
    }
    // Police lights placeholder at the gate (outro).
    const police=this.group(-11.2,1.6,4.4,0)
    this.box(2.4,0.16,0.4,0x1a1f26,{parent:police})
    const red=this.box(1.0,0.36,0.4,0xff2f2f,{x:-0.6,parent:police,emissive:true})
    const blue=this.box(1.0,0.36,0.4,0x2f6bff,{x:0.6,parent:police,emissive:true})
    police.visible=false
    this.police={group:police,red,blue}

    // Foreground layer 1: red film coupé placeholder.
    const car=this.group(0,0,0,1)
    this.box(4.3,0.55,1.85,0xa82024,{y:0.62,parent:car,rough:.3,metal:.55})
    this.box(4.05,0.16,1.7,0x8f1b1f,{x:-0.02,y:0.94,parent:car,rough:.35,metal:.5})
    this.box(2.0,0.42,1.56,0x9c1e22,{x:-0.3,y:1.16,parent:car,rough:.32,metal:.5})
    this.box(1.72,0.28,1.6,0x0b1218,{x:-0.3,y:1.18,parent:car,rough:.15,metal:.2})
    this.box(0.9,0.05,1.5,0x8f1b1f,{x:1.35,y:0.93,parent:car,rough:.3,metal:.55})
    const wheel=()=>new T.CylinderGeometry(0.36,0.36,0.28,16)
    for(const x of [-1.38,1.38])for(const z of [-0.94,0.94]){
      const w=this.mesh(wheel(),new T.MeshStandardMaterial({color:0x08090b,roughness:.85}),{x,y:0.36,z,parent:car})
      w.rotation.x=Math.PI/2
    }
    for(const z of [-0.62,0.62]){
      this.box(0.09,0.18,0.36,0xfff1c8,{x:2.15,y:0.68,z,parent:car,emissive:true})
      this.box(0.09,0.16,0.38,0xff3b2e,{x:-2.15,y:0.72,z,parent:car,emissive:true})
    }
    // Taxi placeholder (outro): black cab shape with amber roof sign.
    const taxi=this.group(-5.7,0,2.2,1)
    this.box(4.4,0.82,1.82,0x101216,{y:0.66,parent:taxi,rough:.35,metal:.4})
    this.box(2.5,0.72,1.7,0x15181d,{x:-0.2,y:1.4,parent:taxi,rough:.35,metal:.4})
    this.box(0.56,0.17,0.22,0xffcf5a,{x:-0.2,y:1.84,parent:taxi,emissive:true})
    for(const x of [-1.4,1.4])for(const z of [-0.93,0.93]){
      const w=this.mesh(wheel(),new T.MeshStandardMaterial({color:0x08090b,roughness:.85}),{x,y:0.36,z,parent:taxi})
      w.rotation.x=Math.PI/2
    }
    for(const z of [-0.62,0.62])this.box(0.08,0.16,0.32,0xfff1c8,{x:2.21,y:0.68,z,parent:taxi,emissive:true})
    taxi.visible=false
    this.taxi=taxi

    // Rain: short streaks, layer 1 (characters are attached later on layer 1).
    const N=170
    const pos=new Float32Array(N*2*3)
    const r=rng(19)
    this.drops=[]
    for(let i=0;i<N;i++){
      const x=(r()-0.5)*26,z=(r()-0.5)*16+1,y=r()*9+0.3,speed=8+r()*7,len=0.35+r()*0.35
      this.drops.push({x,y,z,speed,len})
      pos[i*6]=x;pos[i*6+1]=y;pos[i*6+2]=z
      pos[i*6+3]=x-0.04;pos[i*6+4]=y-len;pos[i*6+5]=z
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xa9c0d4,transparent:true,opacity:.38}))
    rain.layers.set(1);rain.frustumCulled=false
    S.add(rain)
    this.rain={mesh:rain,pos,drops:this.drops}
  }
  // Attach/detach a character figure root (stand-in or glb) on layer 1.
  attachFigure(root){
    if(!root?.isObject3D)return false
    root.traverse(o=>{if(o.layers)o.layers.set(1)})
    if(root.parent!==this.scene)this.scene.add(root)
    return true
  }
  detachFigure(root){
    if(!root)return false
    if(root.parent===this.scene)this.scene.remove(root)
    return true
  }
  show(){this.el.hidden=false;this.el.classList?.remove('od-stage-live')}
  // Drive-and-talk: transparent small window over the running game.
  showLive(){this.el.hidden=false;this.el.classList?.add('od-stage-live')}
  hide(){this.el.hidden=true;this.el.classList?.remove('od-stage-live')}
  resize(){
    const w=this.el.clientWidth||this.backCanvas.clientWidth,h=this.el.clientHeight||this.backCanvas.clientHeight
    if(!w||!h)return false
    if(w===this.size.w&&h===this.size.h)return true
    this.size={w,h}
    this.rb.setPixelRatio(1);this.rf.setPixelRatio(1)
    this.rb.setSize(w,h,false);this.rf.setSize(w,h,false)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    return true
  }
  // Apply a shot view (see CinematicManager.shot()) and draw one frame.
  // live: drive-and-talk window; draws the transparent foreground only.
  update(shot,dt=0,{live=false}={}){
    if(!shot)return
    if(!this.resize())return
    this.time+=Math.max(0,dt)
    const cam=this.camera
    cam.fov=fovFromFocal(shot.focalLength)
    cam.position.set(shot.position[0],shot.position[1],shot.position[2])
    cam.lookAt(shot.lookAt[0],shot.lookAt[1],shot.lookAt[2])
    cam.updateProjectionMatrix()
    const blur=live?0:dofBlur(shot.dof,shot.progress||0)
    if(blur!==this.lastBlur){
      this.lastBlur=blur
      this.backCanvas.style.filter=blur>0?'blur('+blur+'px)':'none'
    }
    const props=shot.props||[]
    this.taxi.visible=props.includes('taxi')
    this.police.group.visible=props.includes('police')
    if(this.police.group.visible){
      const on=Math.floor(this.time*5)%2===0
      this.police.red.visible=on
      this.police.blue.visible=!on
    }
    // Rain falls.
    const {pos,drops}=this.rain
    for(let i=0;i<drops;i++){
      const d=drops[i]
      d.y-=d.speed*Math.max(0,dt)
      if(d.y<0.2)d.y=9+((i*37)%50)*0.02
      pos[i*6+1]=d.y;pos[i*6+4]=d.y-d.len
    }
    this.rain.mesh.geometry.attributes.position.needsUpdate=true
    if(live){
      cam.layers.set(1)
      this.rf.render(this.scene,cam)
      return
    }
    cam.layers.set(0)
    this.rb.render(this.scene,cam)
    cam.layers.set(1)
    this.rf.render(this.scene,cam)
  }
  destroy(){
    try{this.rb.dispose();this.rf.dispose()}catch{}
    try{this.scene.clear()}catch{}
  }
}

export function createStage(el){
  if(!el||typeof document==='undefined'||typeof window==='undefined')return null
  try{return new CampaignStage(el)}catch{return null}
}
