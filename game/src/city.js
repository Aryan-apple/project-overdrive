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
import {londonMaterial,londonHeroMaterial,londonHeroGlowMaterial} from './london-surface.js'
import {activeShops,shopMaterials,buildChunkShops,buildLondonHalos} from './london-shops.js'
import {activeProps,propMaterials,buildChunkProps,buildHalfLightHero} from './london-props.js'
import {activeBuildings,applyKitCity} from './london-buildings.js'
import {activeLandmarks,applyLandmarkCity} from './london-landmarks.js'
import {buildLondonRiver} from './london-river.js'
import {districtFixtures,districtLightMaterial,buildDistrictLightChunk} from './london-districts.js'
import {activeStreetlife,streetlifeMaterials,buildChunkStreetlife} from './london-streetlife.js'
import {activeInteriors} from './london-interiors.js'

const rgb=a=>[a[0]/255,a[1]/255,a[2]/255]
const ROOF=rgb(TRIM_TONES.roof), CREAM=rgb(TRIM_TONES.cream), SHOP=rgb(TRIM_TONES.shop)
const DOOR=rgb(TRIM_TONES.door), PARAPET=rgb(TRIM_TONES.parapet)
const GLASS=rgb(TRIM_TONES.glassDark), GLOW=rgb(TRIM_TONES.glassLit)
const SIGN_WARM=rgb([255,230,184]),SIGN_RED=rgb([255,48,44])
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
function placementFrames(blocks=[]){
  return blocks.filter(b=>Number.isFinite(b.d0)&&Number.isFinite(b.d1)&&Number.isFinite(b.front)&&Number.isFinite(b.depth))
    .map(b=>{
      const dc=(b.d0+b.d1)/2,a=heading(dc),side=b.side||1
      const c=roadPoint(dc,side*(b.front+b.depth/2))
      return {x:c.x,z:c.z,ux:Math.sin(a),uz:-Math.cos(a),lx:Math.cos(a)*side,lz:Math.sin(a)*side,
        halfW:(b.d1-b.d0)/2,halfD:b.depth/2,tone:Number.isFinite(b.tone)?b.tone:0,baseY:altitude(dc)+.12}
    })
}
function dataCellAt(x,z,frames){
  let best=Infinity,tone=0
  for(const f of frames){
    const dx=x-f.x,dz=z-f.z
    const along=Math.abs(dx*f.ux+dz*f.uz),out=Math.abs(dx*f.lx+dz*f.lz)
    const ax=Math.max(0,along-f.halfW-.6),az=Math.max(0,out-f.halfD-.8)
    const score=ax*ax+az*az
    if(score<best){best=score;tone=f.tone}
  }
  return tone
}
// Facade-aligned coordinates (metres along the wall, height above pavement)
// for every vertex. Atlas projection and the lit-window pattern use this
// instead of a diagonal world projection, so bricks stay level and each pane
// resolves to a whole lit or dark room.
function facadeAt(x,y,z,frames){
  let best=Infinity,u=0,v=0
  for(const f of frames){
    const dx=x-f.x,dz=z-f.z,along=dx*f.ux+dz*f.uz,out=dx*f.lx+dz*f.lz,h=y-f.baseY
    const overU=Math.max(0,Math.abs(along)-f.halfW),overV=Math.max(0,Math.abs(out)-f.halfD)
    let d=Math.abs(out+f.halfD)+overU
    if(d<best){best=d;u=along;v=h}
    d=Math.abs(out-f.halfD)+overU
    if(d<best){best=d;u=along;v=h}
    d=Math.abs(along-f.halfW)+overV
    if(d<best){best=d;u=out+f.halfD;v=h}
    d=Math.abs(along+f.halfW)+overV
    if(d<best){best=d;u=out+f.halfD;v=h}
  }
  return [u,v]
}
function ensureFacade(g,frames){
  if(g.getAttribute('facadeUV'))return g
  const pos=g.getAttribute('position'),uv=new Float32Array(pos.count*2)
  for(let i=0;i<pos.count;i++){
    const p=facadeAt(pos.getX(i),pos.getY(i),pos.getZ(i),frames)
    uv[i*2]=p[0];uv[i*2+1]=p[1]
  }
  g.setAttribute('facadeUV',new T.BufferAttribute(uv,2))
  return g
}
function addAtlasCells(g,manifest,family,frames=[]){
  if(g)ensureFacade(g,frames)
  const tone=g.getAttribute('tone')
  if(!tone)return g
  const cells=new Float32Array(tone.count)
  // Packed LDN1 tones are normalised Uint8 attributes. Placeholder tones are
  // floats in the 0..1 range; treat both as sRGB byte values exactly once.
  const scale=tone.normalized?1:255
  for(let i=0;i<cells.length;i++)cells[i]=atlasCell(tone.array[i*3]*scale,tone.array[i*3+1]*scale,tone.array[i*3+2]*scale,manifest,family)
  g.setAttribute('atlasCell',new T.BufferAttribute(cells,1))
  if(!g.getAttribute('dataCell')){
    const pos=g.getAttribute('position'),data=new Float32Array(pos.count)
    if(family==='glass'||family==='glow')for(let i=0;i<pos.count;i++)data[i]=dataCellAt(pos.getX(i),pos.getZ(i),frames)
    g.setAttribute('dataCell',new T.BufferAttribute(data,1))
  }
  return g
}
function packedGeometry(meshes,manifest,family,frames=[]){
  let vc=0,ic=0
  for(const m of meshes){vc+=m.vertexCount;ic+=m.indexCount}
  const pos=new Float32Array(vc*3),nor=new Int8Array(vc*3),uv=new Float32Array(vc*2),tone=new Uint8Array(vc*3),dataCell=new Float32Array(vc)
  const idx=vc>65535?new Uint32Array(ic):new Uint16Array(ic)
  let vo=0,io=0
  for(const m of meshes){
    pos.set(m.positions,vo*3);nor.set(m.normals,vo*3);uv.set(m.uvs,vo*2);tone.set(m.tones,vo*3)
    if(family==='glass'||family==='glow')for(let k=0;k<m.vertexCount;k++)dataCell[vo+k]=dataCellAt(m.positions[k*3],m.positions[k*3+2],frames)
    for(let k=0;k<m.indexCount;k++)idx[io++]=m.indices[k]+vo
    vo+=m.vertexCount
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3,true))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('tone',new T.BufferAttribute(tone,3,true))
  g.setAttribute('dataCell',new T.BufferAttribute(dataCell,1))
  addAtlasCells(g,manifest,family,frames)
  g.setIndex(new T.BufferAttribute(idx,1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

class Batch {
  constructor(dataCell=null){this.pos=[];this.nor=[];this.uv=[];this.tone=[];this.idx=[];this.count=0;this.dataCellValue=dataCell;this.dataCell=[]}
  vert(p,n,u,v,t){
    this.pos.push(p[0],p[1],p[2])
    this.nor.push(n[0],n[1],n[2])
    this.uv.push(u,v)
    this.tone.push(t[0],t[1],t[2])
    this.dataCell.push(this.dataCellValue??0)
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
    if(this.dataCellValue!==null)g.setAttribute('dataCell',new T.Float32BufferAttribute(this.dataCell,1))
    g.setIndex(this.idx)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}

function mergeCityGeometry(a,b){
  if(!a)return b
  if(!b)return a
  const out=new T.BufferGeometry()
  const names=['position','normal','uv','tone','atlasCell','dataCell']
  const byteValue=(attr,i)=>{
    const v=attr.array[i]
    if(!attr.normalized)return v
    if(attr.array instanceof Int8Array)return Math.max(v/127,-1)
    if(attr.array instanceof Uint8Array)return v/255
    if(attr.array instanceof Int16Array)return Math.max(v/32767,-1)
    if(attr.array instanceof Uint16Array)return v/65535
    return v
  }
  for(const name of names){
    const aa=a.getAttribute(name),bb=b.getAttribute(name)
    if(!aa||!bb)continue
    const size=aa.itemSize,count=(aa.count+bb.count)*size,kind=aa.array.constructor
    // Keep the packed LDN1 storage (Int8 normal, Uint8 tone) when the
    // placeholder shop quads merge into a real chunk mesh.
    const packed=kind===Int8Array||kind===Uint8Array||kind===Int16Array||kind===Uint16Array
    const values=kind===Float32Array?new Float32Array(count):packed?new kind(count):new Float32Array(count)
    const encode=v=>kind===Int8Array?Math.round(Math.max(-1,Math.min(1,v))*127):
      kind===Uint8Array?Math.round(Math.max(0,Math.min(1,v))*255):
      kind===Int16Array?Math.round(Math.max(-1,Math.min(1,v))*32767):
      kind===Uint16Array?Math.round(Math.max(0,Math.min(1,v))*65535):v
    let k=0
    for(const attr of [aa,bb])for(let i=0;i<attr.count*size;i++)values[k++]=packed?encode(byteValue(attr,i)):byteValue(attr,i)
    out.setAttribute(name,new T.BufferAttribute(values,size,packed&&aa.normalized))
  }
  const ia=a.index?.array||new Uint32Array(),ib=b.index?.array||new Uint32Array()
  const index=new Uint32Array(ia.length+ib.length)
  index.set(ia,0)
  const offset=a.getAttribute('position').count
  for(let i=0;i<ib.length;i++)index[ia.length+i]=ib[i]+offset
  out.setIndex(new T.BufferAttribute(index,1))
  out.computeBoundingBox();out.computeBoundingSphere()
  return out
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
      const signRoll=rng()
      L.glow.dataCellValue=signRoll<.12?-2:-1
      frontQuad(L.glow,F,-.12,-u*.78,u*.78,groundH-.53,groundH-.23,signRoll>=.12&&signRoll<.28?SIGN_RED:SIGN_WARM,0,1.8)
      L.glow.dataCellValue=-1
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
    if(activeShops()){
      this.shopMats=shopMaterials(u)
      const halos=new T.Mesh(buildLondonHalos(pack?.manifest,districtFixtures()),this.shopMats.halo)
      halos.name='London lamp halos'
      halos.userData.own=true
      halos.renderOrder=6
      halos.frustumCulled=false
      this.halos=halos
      this.root.add(halos)
    }
    // v004 street props: one merged vertex-colour draw per chunk LOD.
    if(activeProps())this.propMats=propMaterials(u)
    // v011 street life (Blender 5.3 phone booths, post boxes, cafe seating, planters, bollards, bus stops).
    if(activeStreetlife())this.slMats=streetlifeMaterials(u)
    // v007 district night lighting: one additive draw per chunk LOD.
    if(activeBuildings())this.frontMat=districtLightMaterial(u)
    // Half Light hero facade: original v001 front mesh with the authored hero
    // colour, normal and roughness maps. Kept apart from the four LDN1 groups.
    const heroBlock=chunkBlocks(0).find(b=>b.kind==='half_light')
    const heroIdx=heroBlock?pack?.manifest?.assets?.findIndex(a=>a.id===heroBlock.asset):-1
    if(heroBlock&&pack?.kit&&pack?.textures?.half_light_color&&heroIdx>=0){
      const hg=buildHalfLightHero(pack.kit,heroBlock,heroIdx)
      if(hg){
        this.hero=[
          new T.Mesh(hg.masonry,londonHeroMaterial(u,pack.textures)),
          new T.Mesh(hg.glow,londonHeroGlowMaterial(u)),
        ]
        for(const [k,m] of this.hero.entries()){
          m.name='London Half Light hero '+(k?'glow':'masonry')
          m.userData.own=true
          m.userData.family='hero'
          m.visible=false
          this.root.add(m)
        }
      }
    }
    this.chunks=[]
    this.triangles=0
    this.drawables=0
    if(this.hero)for(const m of this.hero){this.triangles+=m.geometry.index.count/3;this.drawables++}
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
    // v007 building kit: swap grey-box chunks 15-41 for the real kit families.
    if(activeBuildings())this.kit=applyKitCity(this)
    // v009b shop interiors: reported through the kit summary (0 extra materials).
    if(activeInteriors()&&this.kit)this.interiors={rooms:this.kit.roomRows,draws:this.kit.interiorDraws}
    // River patches under Tower Bridge, built from the map riverPatches data.
    this.river=buildLondonRiver(this)
    // v006 landmark v2 set: Elizabeth Tower and Tower Bridge (own materials).
    if(activeLandmarks())this.landmarks=applyLandmarkCity(this,u)
    this.root.updateMatrixWorld(true)
    this.root.traverse(o=>{if(o.isMesh){o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false}})
  }
  buildChunk(i){
    const start=i*CHUNK,end=Math.min(start+CHUNK,LENGTH)
    const mk=()=>[{masonry:new Batch(),trim:new Batch(),glass:new Batch(),glow:new Batch(-1)},
                  {masonry:new Batch(),trim:new Batch(),glass:new Batch(),glow:new Batch(-1)},
                  {masonry:new Batch()}]
    const groups=[[], [], []]
    const box=new T.Box3()
    const real=packChunk(i)
    const blocks=chunkBlocks(i),frames=placementFrames(blocks)
    if(real){
      // Real assets: merged LDN1 chunk mesh per LOD per family.
      for(let k=0;k<3;k++)for(const fam of real[k]||[]){
        if(!fam.meshes.length)continue
        const g=packedGeometry(fam.meshes,activePack()?.manifest,fam.family,frames)
        if(!g)continue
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
    for(const b of blocks)addBlock(lod,b)
    for(const lm of landmarks)if(Math.floor(lm.d/CHUNK)===i)addLandmark(lod,lm)
    for(let k=0;k<3;k++)for(const family in lod[k]){
      const g=addAtlasCells(lod[k][family].geometry(),activePack()?.manifest,family,frames)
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
    // v005 shop glow kit: real terrace bays and the Half Light pub front,
    // kept out of groups[] so the four LDN1 family draws stay unchanged.
    const extras=[[],[]]
    if(this.shopMats&&activeShops()){
      const lods=buildChunkShops(blocks,i)
      for(let k=0;k<2;k++)for(const [channel,g] of Object.entries(lods[k])){
        const mesh=new T.Mesh(g,this.shopMats[channel])
        mesh.name='London '+i+' LOD'+k+' shop '+channel
        mesh.userData.own=true
        mesh.userData.family='shop_'+channel
        mesh.visible=false
        if(channel==='spill')mesh.renderOrder=5
        this.root.add(mesh)
        extras[k].push(mesh)
        if(k===0)box.union(g.boundingBox)
        this.triangles+=g.index.count/3
        this.drawables++
      }
    }
    // v004 kit props (cars, sills, cornices, chimneys, fence, park strip).
    const props=[[],[]]
    if(this.propMats&&activeProps()){
      const lods=buildChunkProps(blocks,i)
      for(let k=0;k<2;k++){
        const g=lods[k];if(!g)continue
        const mesh=new T.Mesh(g,this.propMats)
        mesh.name='London '+i+' LOD'+k+' props'
        mesh.userData.own=true
        mesh.userData.family='props'
        mesh.visible=false
        this.root.add(mesh)
        props[k].push(mesh)
        if(k===0)box.union(g.boundingBox)
        this.triangles+=g.index.count/3
        this.drawables++
      }
    }
    // v011 street life (Blender 5.3 phone booths, post boxes, cafe sets, planters, bollards, bus stops).
    const streetlife=[[],[]]
    if(this.slMats&&activeStreetlife()){
      const lods=buildChunkStreetlife(blocks,i)
      for(let k=0;k<2;k++){
        const g=lods[k];if(!g)continue
        const mesh=new T.Mesh(g,this.slMats)
        mesh.name='London '+i+' LOD'+k+' streetlife'
        mesh.userData.own=true
        mesh.userData.family='streetlife'
        mesh.visible=false
        this.root.add(mesh)
        streetlife[k].push(mesh)
        if(k===0)box.union(g.boundingBox)
        this.triangles+=g.index.count/3
        this.drawables++
      }
    }
    // v007 district lighting (wall washes, ground glazing, vertical slits).
    const night=[[],[]]
    if(this.frontMat&&activeBuildings()){
      const lods=buildDistrictLightChunk(i)
      for(let k=0;k<2;k++){
        const g=lods[k];if(!g)continue
        const mesh=new T.Mesh(g,this.frontMat)
        mesh.name='London '+i+' LOD'+k+' district light'
        mesh.userData.own=true
        mesh.userData.family='district_light'
        mesh.visible=false
        mesh.renderOrder=4
        this.root.add(mesh)
        night[k].push(mesh)
        if(k===0)box.union(g.boundingBox)
        this.triangles+=g.index.count/3
        this.drawables++
      }
    }
    if(box.isEmpty())box.setFromCenterAndSize(roadPoint((start+end)/2,0).setY(altitude((start+end)/2)+10),new T.Vector3(120,40,CHUNK))
    return {i,start,end,box,band:2,groups,extras,props,streetlife,night}
  }
  // Called by the renderer after the valley chunk visibility loop. `d` is the
  // camera station, `back`/`ahead` are the active pass window in metres.
  visible(pass,camera,d,back,ahead){
    const p=camera.position
    let heroMode=-1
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
      for(let k=0;k<2;k++)for(const mesh of rec.extras?.[k]||[]){
        // Mirrors use LOD1. Beyond 350 m the one-draw LOD1 shop set still
        // carries the lit ground floor (main pass only; not probe/shadow).
        let v=mode===k
        if(k===1&&mode===2)v=mesh.userData.family==='shop_opaque'&&pass===0
        mesh.visible=v
      }
      // Street props: LOD0 near, LOD1 ahead to 260 m; never in probe/shadow and
      // kept out of the mirror pass (small shapes, saves draws in the reflection).
      for(let k=0;k<2;k++)for(const mesh of rec.props?.[k]||[]){
        let v=mode===k&&pass!==1
        if(k===1&&off>150)v=false
        mesh.visible=v
      }
      // v011 street life: same LOD0/LOD1 visibility window as props.
      for(let k=0;k<2;k++)for(const mesh of rec.streetlife?.[k]||[]){
        let v=mode===k&&pass!==1
        if(k===1&&off>180)v=false
        mesh.visible=v
      }
      // v009b shop interiors: room LOD0 <= 18 m, room LOD1 18-45 m, dropped
      // past 45 m with the v009 overlay and the clipped v007 wall restored.
      const rooms=rec.interior
      if(rooms){
        const near=mode===0||mode===1
        let d2=Infinity
        if(pass===0&&near)for(const q of rooms.points){
          const dx=p.x-q.x,dy=p.y-q.y,dz=p.z-q.z
          const s=dx*dx+dy*dy+dz*dz
          if(s<d2)d2=s
        }
        const cull=rooms.cull
        const skin=pass===0&&near?(d2<=cull.lod0MaxMetres*cull.lod0MaxMetres?0:d2<=cull.cullMetres*cull.cullMetres?1:-1):-1
        // The merged family meshes carry base, room LOD0/LOD1 and the restore
        // overlay; switch the active index list instead of drawing extra meshes.
        // The mirror uses room LOD1 only through the restore state inside the
        // existing four family draws (zero extra restore draws per chunk).
        const state=pass===0&&near?(skin===0?'room0':skin===1?'room1':'restore'):(pass===1&&near?'restore':'base')
        rooms.setState?.(0,state)
        rooms.setState?.(1,state)
      }
      // District night lighting: main pass only, LOD0 near / LOD1 ahead.
      for(let k=0;k<2;k++)for(const mesh of rec.night?.[k]||[])mesh.visible=mode===k&&pass===0
      if(rec.i===0)heroMode=mode
    }
    // Half Light hero: LOD0 in main, LOD1 masonry window in mirrors, hidden in probe/shadow.
    if(this.hero)for(const [k,m] of this.hero.entries())m.visible=(pass===0&&heroMode===0)||(pass===1&&heroMode===1&&k===0)
    if(this.river)this.river.visible(pass,d,back,ahead)
    if(this.landmarks)this.landmarks.visible(pass,camera,d,back,ahead)
    if(this.halos)this.halos.visible=pass===0||pass===1
    this.sky.visible=pass===0||pass===2
  }
}
