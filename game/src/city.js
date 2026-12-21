// London grey-box city: placeholder buildings and skyline drawn through the
// existing hard surface shader (no shader edits). Each 80 m chunk holds merged
// world-space meshes in four material families: masonry (walls), trim (roof,
// parapets, fascia, door, spire), glass (unlit panes, unlit shop glass) and
// glow (lit windows, lit shop glass, clock faces). Three LOD variants per
// chunk: LOD0 < 120 m (detailed windows on front and gables), LOD1 120-350 m
// (front windows only), LOD2 350-900 m (mass and roof, one family), plus one
// merged skyline mesh on layer 1 for the far towers (> 900 m).
//
// Pass rules (docs/pipeline/OVERDRIVE_LONDON_RENDERING.md):
//   main   pass 0: one LOD per chunk by camera distance, 120/350 swaps with
//                  hysteresis (114/340 return), LOD2 chunks drawn out to 900 m,
//                  skyline visible.
//   mirror pass 1: LOD1 only, within 267 m, no LOD0, no LOD2, no skyline.
//   probe  pass 2: LOD2 only (within 640 m ahead / 280 m back) + skyline.
//   shadow pass 3: LOD0 masonry and trim only.
// Everything here is placeholder: the block generator reads the district
// rules in src/maps/london.js and the real pack replaces it at sync time.
import * as T from 'three'
import {CHUNK,LENGTH,chunks as CHUNK_COUNT,chunkDelta,altitude,heading,roadPoint,random} from './route.js'
import {districts,gaps,landmarks,skyline,TONES,TRIM_TONES} from './maps/london.js'
import {packChunk,packSkyline,packBlocks,activePack} from './london-pack.js'
import {londonMaterial} from './london-surface.js'

const rgb=a=>[a[0]/255,a[1]/255,a[2]/255]
const ROOF=rgb(TRIM_TONES.roof), CREAM=rgb(TRIM_TONES.cream), SHOP=rgb(TRIM_TONES.shop)
const DOOR=rgb(TRIM_TONES.door), PARAPET=rgb(TRIM_TONES.parapet)
const GLASS=rgb(TRIM_TONES.glassDark), GLOW=rgb(TRIM_TONES.glassLit)
const GROUND=new T.Vector3(0,-1,0)

// Real chunk geometry from the LDN1 pack: one merged geometry per material
// family per LOD, already in world space (same four families as the grey-box).
function atlasCell(r,g,b,manifest,family){
  const mats=Object.values(manifest?.materials||{}).filter(m=>m.family===family&&m.colour&&
    (family==='masonry'?Number.isFinite(m.cell):Number.isFinite(m.trimCell)))
  let best=family==='masonry'?0:family==='trim'?3:family==='glass'?7:8,score=Infinity
  for(const m of mats){
    const c=m.colour,d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2
    if(d<score){score=d;best=family==='masonry'?m.cell:m.trimCell}
  }
  return best
}
function addAtlasCells(g,manifest,family){
  const tone=g.getAttribute('tone')?.array
  if(!tone)return g
  const cells=new Float32Array(tone.length/3)
  for(let i=0;i<cells.length;i++)cells[i]=atlasCell(tone[i*3]*255,tone[i*3+1]*255,tone[i*3+2]*255,manifest,family)
  g.setAttribute('atlasCell',new T.BufferAttribute(cells,1))
  return g
}
function packedGeometry(meshes,manifest,family){
  let vc=0,ic=0
  for(const m of meshes){vc+=m.vertexCount;ic+=m.indexCount}
  const pos=new Float32Array(vc*3),nor=new Int8Array(vc*3),uv=new Float32Array(vc*2),tone=new Uint8Array(vc*3)
  const idx=vc>65535?new Uint32Array(ic):new Uint16Array(ic)
  let vo=0,io=0
  for(const m of meshes){
    pos.set(m.positions,vo*3);nor.set(m.normals,vo*3);uv.set(m.uvs,vo*2);tone.set(m.tones,vo*3)
    for(let k=0;k<m.indexCount;k++)idx[io++]=m.indices[k]+vo
    vo+=m.vertexCount
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3,true))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('tone',new T.BufferAttribute(tone,3,true))
  addAtlasCells(g,manifest,family)
  g.setIndex(new T.BufferAttribute(idx,1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

class Batch {
  constructor(){this.pos=[];this.nor=[];this.uv=[];this.tone=[];this.idx=[];this.count=0}
  vert(p,n,u,v,t){
    this.pos.push(p[0],p[1],p[2])
    this.nor.push(n[0],n[1],n[2])
    this.uv.push(u,v)
    this.tone.push(t[0],t[1],t[2])
    return this.count++
  }
  quad(a,b,c,d,n,u,v,t){
    const i=this.vert(a,n,u,v,t)
    this.vert(b,n,u,v,t);this.vert(c,n,u,v,t);this.vert(d,n,u,v,t)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  tri(a,b,c,n,u,v,t){
    const i=this.vert(a,n,u,v,t)
    this.vert(b,n,u,v,t);this.vert(c,n,u,v,t)
    this.idx.push(i,i+1,i+2)
  }
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,3))
    g.setIndex(this.idx)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}

// ---- Placeholder block plan from the track districts ----
function districtAt(d){
  for(const x of districts)if(d>=x.from&&d<x.to)return x
  return districts[0]
}
function gapAt(d0,d1,side){
  for(const [a,b,s] of gaps)if((s===0||s===side)&&d0<b&&d1>a)return [a,b]
  return null
}
// Placeholder block list for one chunk. Deterministic: seed = chunk index.
// When the real London pack is active (src/london-pack.js) and holds records
// for this chunk, those replace the generated placeholder blocks.
export function chunkBlocks(i){
  const real=packBlocks(i)
  if(real)return real
  const c0=i*CHUNK, c1=Math.min(c0+CHUNK,LENGTH)
  const rng=random(0x51ed270b^i*0x9e3779b1)
  const out=[]
  for(const side of [-1,1]){
    let d=c0
    let guard=0
    while(d<c1-4.2&&guard++<40){
      const dist=districtAt(Math.min(d+5,c1-.01))
      let w=dist.minWidth+rng()*(dist.maxWidth-dist.minWidth)
      w=Math.min(w,c1-d)
      if(w<4.6)break
      const gap=gapAt(d,d+w,side)
      if(gap){d=gap[1]+.3+rng()*.8;continue}
      const storeys=Math.round(dist.minStoreys+rng()*(dist.maxStoreys-dist.minStoreys))
      let extra=0
      if(dist.tall&&rng()<dist.tall)extra=10+rng()*22
      const groundH=3.4, floorH=3.0, parapet=.5
      const H=groundH+storeys*floorH+parapet+extra
      const front=9.0+(rng()<.35?0:.5+rng()*1.1)
      const depth=dist.depth*(0.85+rng()*0.3)
      const tone=dist.tones[Math.floor(rng()*dist.tones.length)]
      const shop=rng()<dist.shop
      out.push({
        d0:d,d1:d+w,side,front,depth,w,H,storeys,groundH,floorH,parapet,tone,shop,
        seed:(i*7919+out.length*131+(side>0?1:0))>>>0,
      })
      d+=w+(rng()<.22?1.8+rng()*2.2:.15)
    }
  }
  return out
}

// ---- Geometry helpers (all world space, flat base per block) ----
function blockFrame(dc,side,l0,l1,baseY){
  const a=heading(dc)
  const ax=Math.sin(a),az=-Math.cos(a)       // +d unit
  const lx=Math.cos(a),lz=Math.sin(a)        // +l unit
  const c=roadPoint(dc,side*(l0+l1)/2,0)
  const vx=lx*side,vz=lz*side                // outward from the road
  return {
    side,baseY,depth:l1-l0,vx,vz,ux:ax,uz:az,
    pt(u,v,y){return [c.x+ax*u+lx*side*v,baseY+y,c.z+az*u+lz*side*v]},
  }
}
function walls(b,F,w,H,tone,spec=.07){
  const u=w/2,v=F.depth/2,P=F.pt
  b.quad(P(-u,-v,0),P(u,-v,0),P(u,-v,H),P(-u,-v,H),[-F.vx,0,-F.vz],spec,0,tone)
  b.quad(P(u,v,0),P(-u,v,0),P(-u,v,H),P(u,v,H),[F.vx,0,F.vz],spec,0,tone)
  b.quad(P(-u,v,0),P(-u,-v,0),P(-u,-v,H),P(-u,v,H),[-F.ux,0,-F.uz],spec,0,tone)
  b.quad(P(u,-v,0),P(u,v,0),P(u,v,H),P(u,-v,H),[F.ux,0,F.uz],spec,0,tone)
}
function roof(b,F,w,y,tone,spec=.09){
  const u=w/2,v=F.depth/2,P=F.pt
  b.quad(P(-u,-v,y),P(u,-v,y),P(u,v,y),P(-u,v,y),[0,1,0],spec,0,tone)
}
// Quad on a wall face. vOff < 0 moves the quad toward the road.
function frontQuad(b,F,vOff,u0,u1,y0,y1,tone,u,v,w){
  const vv=-F.depth/2+vOff
  b.quad(F.pt(u0,vv,y0),F.pt(u1,vv,y0),F.pt(u1,vv,y1),F.pt(u0,vv,y1),[-F.vx,0,-F.vz],u,v,tone)
}
function backQuad(b,F,vOff,u0,u1,y0,y1,tone,u,v){
  const vv=F.depth/2+vOff
  b.quad(F.pt(u1,vv,y0),F.pt(u0,vv,y0),F.pt(u0,vv,y1),F.pt(u1,vv,y1),[F.vx,0,F.vz],u,v,tone)
}
function sideQuad(b,F,sgn,uOff,v0,v1,y0,y1,tone,u,v){
  const uu=sgn*(F.w/2+uOff)
  b.quad(F.pt(uu,v0,y0),F.pt(uu,v1,y0),F.pt(uu,v1,y1),F.pt(uu,v0,y1),[sgn*F.ux,0,sgn*F.uz],u,v,tone)
}
function pyramid(b,F,w,y0,h,tone,spec=.08){
  const u=w/2,v=F.depth/2,P=F.pt
  const apex=P(0,0,y0+h)
  const c=[P(-u,-v,y0),P(u,-v,y0),P(u,v,y0),P(-u,v,y0)]
  const n=(a,m)=>{const e1=[m[0]-a[0],m[1]-a[1],m[2]-a[2]],e2=[apex[0]-a[0],apex[1]-a[1],apex[2]-a[2]]
    const x=e1[1]*e2[2]-e1[2]*e2[1],y=e1[2]*e2[0]-e1[0]*e2[2],z=e1[0]*e2[1]-e1[1]*e2[0]
    const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]}
  b.tri(c[0],c[1],apex,n(c[0],c[1]),spec,0,tone)
  b.tri(c[1],c[2],apex,n(c[1],c[2]),spec,0,tone)
  b.tri(c[2],c[3],apex,n(c[2],c[3]),spec,0,tone)
  b.tri(c[3],c[0],apex,n(c[3],c[0]),spec,0,tone)
}

function addBlock(lod,b){
  const rng=random(b.seed)
  const w=b.w,u=w/2,H=b.H
  const baseY=altitude((b.d0+b.d1)/2)+.12-.32
  const F=blockFrame((b.d0+b.d1)/2,b.side,b.front,b.front+b.depth,baseY)
  F.w=w
  const facade=rgb(TONES[b.tone])
  const {groundH,floorH,storeys,shop}=b
  const bays=Math.max(1,Math.round(w/2.25)),pitch=w/bays,paneW=Math.min(1.25,pitch*.54)
  // Front windows, ground floor then upper floors. LOD0 and LOD1 draw the
  // same sequence so the lit pattern matches across the 120 m swap.
  const frontPanes=(L,detail)=>{
    if(shop){
      for(let j=0;j<bays;j++){
        const u0=-u+j*pitch+.26,u1=-u+(j+1)*pitch-.26
        const lit=rng()<.55
        if(lit){const k=.8+rng()*.5;frontQuad(L.glow,F,-.05,u0,u1,.5,2.9,GLOW,0,1.55*k)}
        else frontQuad(L.glass,F,-.05,u0,u1,.5,2.9,GLASS,.85,0)
      }
      if(detail){
        frontQuad(L.trim,F,-.07,-u,u,0,.32,SHOP,0,0)
        frontQuad(L.trim,F,-.07,-u,u,2.95,groundH-.12,CREAM,0,0)
        frontQuad(L.trim,F,-.08,-u,u,groundH-.22,groundH-.05,SHOP,0,0)
      }
    }else{
      for(let j=0;j<bays;j++){
        const c=-u+(j+.5)*pitch
        const lit=rng()<.30
        if(lit){const k=.78+rng()*.55;frontQuad(L.glow,F,-.05,c-paneW/2,c+paneW/2,1.05,2.65,GLOW,0,1.7*k)}
        else frontQuad(L.glass,F,-.05,c-paneW/2,c+paneW/2,1.05,2.65,GLASS,.9,0)
      }
    }
    for(let k=1;k<=storeys;k++){
      const y0=groundH+(k-1)*floorH+.95,y1=y0+1.55
      for(let j=0;j<bays;j++){
        const c=-u+(j+.5)*pitch
        const lit=rng()<.30
        if(lit){const g=.78+rng()*.55;frontQuad(L.glow,F,-.05,c-paneW/2,c+paneW/2,y0,y1,GLOW,0,1.7*g)}
        else frontQuad(L.glass,F,-.05,c-paneW/2,c+paneW/2,y0,y1,GLASS,.9,0)
      }
    }
  }
  // LOD0: full walls, roof, cornice, gable windows.
  {
    const L=lod[0]
    walls(L.masonry,F,w,H,facade)
    frontPanes(L,true)
    roof(L.trim,F,w,H,ROOF)
    frontQuad(L.trim,F,-.05,-u,u,H-.5,H,PARAPET,0,0)
    frontQuad(L.trim,F,-.085,-u,u,groundH-.1,groundH+.1,PARAPET,0,0)
    // Gables: one window per upper floor bay, offset the RNG after the front.
    const gb=Math.max(1,Math.floor(F.depth/2.7)), gp=F.depth/gb
    for(const sgn of [-1,1])for(let k=1;k<=storeys;k++){
      const y0=groundH+(k-1)*floorH+.95,y1=y0+1.45
      for(let j=0;j<gb;j++){
        const v0=-F.depth/2+j*gp+.42,v1=-F.depth/2+(j+1)*gp-.42
        const lit=rng()<.30
        if(lit){const g=.78+rng()*.5;sideQuad(L.glow,F,sgn,.05,v0,v1,y0,y1,GLOW,0,1.6*g)}
        else sideQuad(L.glass,F,sgn,.05,v0,v1,y0,y1,GLASS,.9,0)
      }
    }
  }
  // LOD1: walls, roof, front windows only.
  {
    const L=lod[1]
    walls(L.masonry,F,w,H,facade)
    frontPanes(L,false)
    roof(L.trim,F,w,H,ROOF)
    frontQuad(L.trim,F,-.05,-u,u,H-.5,H,PARAPET,0,0)
  }
  // LOD2: mass and roof in one family.
  {
    const L=lod[2]
    walls(L.masonry,F,w,H,facade,.05)
    roof(L.masonry,F,w,H,ROOF,.06)
  }
}

function addLandmark(lod,lm){
  const side=lm.l>=0?1:-1
  const baseY=altitude(lm.d)+.12-.4
  const F=blockFrame(lm.d,side,Math.abs(lm.l)-lm.depth/2,Math.abs(lm.l)+lm.depth/2,baseY)
  F.w=lm.w
  const w=lm.w,u=w/2,H=lm.h
  const stone=rgb(TONES[4]), roofTone=rgb(TONES[6])
  for(const k of [0,1]){
    const L=lod[k]
    walls(L.masonry,F,w,H-.1,stone,.08)
    // Clock stage bands and spire.
    frontQuad(L.trim,F,-.07,-u,u,H-12,H-11.4,PARAPET,0,0)
    frontQuad(L.trim,F,-.07,-u,u,H-11.4,H-10.9,PARAPET,0,0)
    pyramid(L.trim,F,w*.98,H,lm.spire,roofTone,.12)
    // Clock faces on four sides.
    const cy=H-8.2
    frontQuad(L.glow,F,-.06,-2,2,cy-2,cy+2,GLOW,0,1.5)
    backQuad(L.glow,F,.06,-2,2,cy-2,cy+2,GLOW,0,1.5)
    sideQuad(L.glow,F,-1,.06,-2,2,cy-2,cy+2,GLOW,0,1.5)
    sideQuad(L.glow,F,1,.06,-2,2,cy-2,cy+2,GLOW,0,1.5)
  }
  // LOD2: shaft, upper stage and spire in one family.
  walls(lod[2].masonry,F,w,H-.1,stone,.06)
  pyramid(lod[2].masonry,F,w*.98,H,lm.spire,roofTone,.06)
}

// One merged skyline mesh for the far cluster (layer 1: main camera and
// probe only, never the road mirror and never the shadow pass).
function skylineMesh(materials){
  const b=new Batch()
  const tones=[rgb(TONES[6]),rgb(TONES[5]),rgb(TONES[4]),rgb(TONES[3]),rgb(TONES[0])]
  skyline.forEach((t,k)=>{
    const side=t.l>=0?1:-1
    const baseY=altitude(t.d)-2
    const F=blockFrame(t.d,side,Math.abs(t.l)-t.depth/2,Math.abs(t.l)+t.depth/2,baseY)
    F.w=t.w
    const rng=random(0x7a11^k*977)
    const glassTower=rng()<.45
    const tone=glassTower?[.22,.26,.30]:tones[k%tones.length]
    walls(b,F,t.w,t.h,tone,glassTower?.52:.07)
    roof(b,F,t.w,t.h,glassTower?[.16,.19,.22]:rgb(TRIM_TONES.roof),.07)
    // Setback crown on the tallest towers.
    if(t.h>=56){
      const F2=blockFrame(t.d,side,Math.abs(t.l)-t.depth/2*.62,Math.abs(t.l)+t.depth/2*.62,baseY+t.h)
      F2.w=t.w*.62
      walls(b,F2,F2.w,5+((k*7)%6),tone,glassTower?.52:.07)
      roof(b,F2,F2.w,5+((k*7)%6),rgb(TRIM_TONES.roof),.07)
    }
  })
  return b.geometry()
}

// LOD band step with hysteresis. Enter LOD1 at 120 m, LOD0 return at 113.5 m;
// enter LOD2 at 350 m, LOD1 return at 340 m.
export function nextBand(b,dist){
  if(b===0)return dist>120?1:0
  if(b===1)return dist<113.5?0:dist>350?2:1
  // A jump straight to LOD0 avoids a two-frame lag when a chunk enters close.
  return dist<113.5?0:dist<340?1:2
}

export class CityWorld {
  constructor(u,materials,scene){
    this.root=new T.Group()
    this.root.name='London grey-box city'
    scene.add(this.root)
    const pack=activePack(),base=materials.hard
    const fallback=new T.DataTexture(new Uint8Array([128,128,128,0]),1,1,T.RGBAFormat)
    fallback.needsUpdate=true
    const atlases={masonry:pack?.textures?.masonry_atlas||fallback,data:pack?.textures?.data_atlas||fallback,trim:pack?.textures?.trim_atlas||fallback}
    this.mats={}
    for(const [index,family] of ['masonry','trim','glass','glow'].entries())this.mats[family]=londonMaterial(u,index,atlases)
    this.groundMat=londonMaterial(u,4,atlases)
    this.skyMat=this.mats.masonry
    this.chunks=[]
    this.triangles=0
    this.drawables=0
    for(let i=0;i<CHUNK_COUNT;i++)this.chunks.push(this.buildChunk(i))
    const realSky=packSkyline()
    const sg=realSky?packedGeometry(realSky,pack?.manifest,'masonry'):addAtlasCells(skylineMesh(this.mats),pack?.manifest,'masonry')
    this.sky=new T.Mesh(sg,this.skyMat)
    this.sky.name='London real skyline'
    if(!realSky)this.sky.name='City skyline'
    this.sky.layers.set(1)
    this.sky.userData.own=true
    this.sky.userData.family='skyline'
    this.root.add(this.sky)
    this.skylineTriangles=sg.index.count/3
    this.root.updateMatrixWorld(true)
    this.root.traverse(o=>{if(o.isMesh){o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false}})
  }
  buildChunk(i){
    const start=i*CHUNK,end=Math.min(start+CHUNK,LENGTH)
    const mk=()=>[{masonry:new Batch(),trim:new Batch(),glass:new Batch(),glow:new Batch()},
                  {masonry:new Batch(),trim:new Batch(),glass:new Batch(),glow:new Batch()},
                  {masonry:new Batch()}]
    const groups=[[], [], []]
    const box=new T.Box3()
    const real=packChunk(i)
    if(real){
      // Real assets: merged LDN1 chunk mesh per LOD per family.
      for(let k=0;k<3;k++)for(const fam of real[k]||[]){
        if(!fam.meshes.length)continue
        const g=packedGeometry(fam.meshes,activePack()?.manifest,fam.family)
        const mesh=new T.Mesh(g,this.mats[fam.family])
        mesh.name='London '+i+' LOD'+k+' '+fam.family
        mesh.userData.own=true
        mesh.userData.family=fam.family
        mesh.visible=false
        this.root.add(mesh)
        groups[k].push(mesh)
        if(k===0)box.union(g.boundingBox)
        this.triangles+=g.index.count/3
        this.drawables++
      }
    }else{
    const lod=mk()
    for(const b of chunkBlocks(i))addBlock(lod,b)
    for(const lm of landmarks)if(Math.floor(lm.d/CHUNK)===i)addLandmark(lod,lm)
    for(let k=0;k<3;k++)for(const family in lod[k]){
      const g=addAtlasCells(lod[k][family].geometry(),activePack()?.manifest,family)
      if(!g)continue
      const mesh=new T.Mesh(g,this.mats[family])
      mesh.name='City '+i+' LOD'+k+' '+family
      mesh.userData.own=true
      mesh.userData.family=family
      mesh.visible=false
      this.root.add(mesh)
      groups[k].push(mesh)
      if(k===0)box.union(g.boundingBox)
      this.triangles+=g.index.count/3
      this.drawables++
    }
    }
    if(box.isEmpty())box.setFromCenterAndSize(roadPoint((start+end)/2,0).setY(altitude((start+end)/2)+10),new T.Vector3(120,40,CHUNK))
    return {i,start,end,box,band:2,groups}
  }
  // Called by the renderer after the valley chunk visibility loop. `d` is the
  // camera station, `back`/`ahead` are the active pass window in metres.
  visible(pass,camera,d,back,ahead){
    const p=camera.position
    for(const rec of this.chunks){
      const off=chunkDelta(d,rec.i*CHUNK)      // chunk start minus camera station
      const span=rec.end-rec.start
      let mode=-1                              // -1 hidden, 0/1/2 LOD, 3 shadow subset
      if(pass===0){
        // LOD2 covers 350-900 m; beyond 900 m the skyline layer takes over.
        if(off<Math.min(ahead,900)+.5&&off+span> -back-.5){
          rec.band=nextBand(rec.band,rec.box.distanceToPoint(p))
          mode=rec.band
        }
      }else if(pass===1){
        if(off<267&&off+span> -267)mode=1
      }else if(pass===2){
        if(off<640&&off+span> -280)mode=2
      }else if(pass===3){
        if(off<ahead&&off+span> -back)mode=3
      }
      for(let k=0;k<3;k++)for(const mesh of rec.groups[k]){
        let v=false
        if(mode===3)v=k===0&&(mesh.userData.family==='masonry'||mesh.userData.family==='trim')
        else if(mode===k)v=true
        mesh.visible=v
      }
    }
    this.sky.visible=pass===0||pass===2
  }
}
