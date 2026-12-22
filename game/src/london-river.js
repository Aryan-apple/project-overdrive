// London river patches (v015 Tower Bridge fit). Built from the map data
// riverPatches in src/maps/london.js; no hardcoded meshes and no new shader.
// Per patch: one flat water plane using the existing ground surface material
// (city.groundMat, londonMaterial family 4) and one merged stone mesh for the
// low quay walls (city.mats.masonry, v001 stone atlas cell). The road corridor
// (|l| <= 9 m) keeps its pavements and the road passes through the bridge
// portal as before; road.js cuts only the yard ground outside the corridor for
// the water rows. Passo Sera never loads this module (CityWorld is London).
import * as T from 'three'
import {roadPoint,heading,groundPoint,chunkDelta} from './route.js'
import {riverPatches} from './maps/london.js'

// Dark rain-water tone for the ground surface material (family 4 multiplies
// paint by its damp paving pattern and adds the lamp pools/specular).
export const RIVER_TONE=[0.20,0.29,0.40]
// v001 masonry atlas cell 3 = stone; tone is the shader paint multiplier.
export const QUAY_CELL=3
export const QUAY_TONE=[0.72,0.69,0.62]
const QUAY_SPEC=0.16
const WATER_STEP=4
const r3=x=>Math.round(x*1000)/1000

function P(d,l,y){
  const v=roadPoint(d,l,0)
  v.y=y
  return v
}
function segments(a,b,step){
  const out=[]
  let x=a
  while(x<b-1e-6){const y=Math.min(b,x+step);out.push([x,y]);x=y}
  return out
}

// Flat stone quads with world-space metric facade UVs for the masonry shader.
class Stone{
  constructor(){
    this.pos=[];this.nrm=[];this.uv=[];this.tone=[];this.cell=[];this.data=[];this.fUV=[];this.tile=[];this.idx=[];this.count=0
  }
  quad(A,B,C,D,hint){
    const n=new T.Vector3().subVectors(B,A).cross(new T.Vector3().subVectors(C,A))
    if(n.lengthSq()<1e-12)n.crossVectors(new T.Vector3().subVectors(C,A),new T.Vector3().subVectors(D,A))
    if(n.dot(hint)<0){const t=B;B=D;D=t;n.negate()}
    n.normalize()
    const e1=new T.Vector3().subVectors(B,A);e1.y=0
    if(e1.lengthSq()<1e-8)e1.set(1,0,0)
    e1.normalize()
    const e2=new T.Vector3().crossVectors(n,e1).normalize()
    for(const V of [A,B,C,D]){
      this.pos.push(V.x,V.y,V.z);this.nrm.push(n.x,n.y,n.z)
      this.uv.push(QUAY_SPEC,0)
      this.tone.push(QUAY_TONE[0],QUAY_TONE[1],QUAY_TONE[2])
      this.cell.push(QUAY_CELL);this.data.push(0);this.tile.push(-1)
      const dx=V.x-A.x,dy=V.y-A.y,dz=V.z-A.z
      this.fUV.push(dx*e1.x+dz*e1.z,dx*e2.x+dy*e2.y+dz*e2.z)
    }
    const i=this.count
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
    this.count+=4
  }
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nrm,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,3))
    g.setAttribute('atlasCell',new T.Float32BufferAttribute(this.cell,1))
    g.setAttribute('dataCell',new T.Float32BufferAttribute(this.data,1))
    g.setAttribute('facadeUV',new T.Float32BufferAttribute(this.fUV,2))
    g.setAttribute('tileCell',new T.Float32BufferAttribute(this.tile,1))
    g.setIndex(this.idx)
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

function waterGeometry(w){
  const rows=[]
  for(let d=w.d0;d<w.d1-1e-6;d+=WATER_STEP)rows.push(d)
  rows.push(w.d1)
  const cols=[-w.lateral,-w.lateral/2,0,w.lateral/2,w.lateral]
  const nc=cols.length
  const pos=[],nrm=[],uv=[],tone=[],cell=[],data=[],fUV=[],tile=[],idx=[]
  for(const d of rows)for(const l of cols){
    const v=P(d,l,w.level)
    pos.push(v.x,v.y,v.z);nrm.push(0,1,0);uv.push(0,0)
    tone.push(RIVER_TONE[0],RIVER_TONE[1],RIVER_TONE[2])
    cell.push(0);data.push(0);fUV.push(0,0);tile.push(-1)
  }
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<nc-1;j++){
    const a=i*nc+j,b=a+1,c=a+nc,d=c+1
    idx.push(a,b,c,b,d,c)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  g.setAttribute('atlasCell',new T.Float32BufferAttribute(cell,1))
  g.setAttribute('dataCell',new T.Float32BufferAttribute(data,1))
  g.setAttribute('facadeUV',new T.Float32BufferAttribute(fUV,2))
  g.setAttribute('tileCell',new T.Float32BufferAttribute(tile,1))
  g.setIndex(idx)
  g.computeBoundingBox();g.computeBoundingSphere()
  return {geometry:g,tris:idx.length/3}
}

function quayGeometry(p){
  const w=p.water,q=p.quay||{}
  const edge=Number.isFinite(q.edge)?q.edge:9.0
  const width=Number.isFinite(q.width)?q.width:0.5
  const parapet=Number.isFinite(q.parapet)?q.parapet:0.35
  const bank=Number.isFinite(q.bank)?q.bank:0.3
  const bed=w.bed
  const up=new T.Vector3(0,1,0)
  const S=new Stone()
  // Causeway walls along the road across the river (|l| edge..edge+width):
  // inner face from the pavement up to the low parapet, coping top, outer
  // face down into the water.
  for(const s of [-1,1])for(const [dA,dB] of segments(w.d0,w.d1,WATER_STEP)){
    const la=s*edge,lb=s*(edge+width)
    const gA=groundPoint(dA,la).y,gB=groundPoint(dB,la).y
    const tA=gA+parapet,tB=gB+parapet
    const dm=(dA+dB)/2,a=heading(dm)
    const L=new T.Vector3(Math.cos(a),0,Math.sin(a))
    S.quad(P(dA,la,gA),P(dB,la,gB),P(dB,la,tB),P(dA,la,tA),L.clone().multiplyScalar(-s))
    S.quad(P(dA,la,tA),P(dB,la,tB),P(dB,lb,tB),P(dA,lb,tA),up)
    S.quad(P(dA,lb,bed),P(dB,lb,bed),P(dB,lb,tB),P(dA,lb,tA),L.clone().multiplyScalar(s))
  }
  // Bank walls at the two ends of the water (d0 near, d1 far), each with the
  // water face, coping top and a short land-side face above the ground.
  const lats=[...new Set([edge+width,12,20,40,w.lateral].map(l=>Math.min(l,w.lateral)).filter(l=>l>=edge+width-1e-6))].sort((a,b)=>a-b)
  for(const s of [-1,1])for(const [dW,dLand] of [[w.d0,w.d0-width],[w.d1,w.d1+width]]){
    const waterSign=dW===w.d0?1:-1
    const a=heading(dW),D=new T.Vector3(Math.sin(a),0,-Math.cos(a))
    const top=groundPoint(dW,s*(edge+width+1)).y+bank
    const g=top-bank
    for(let k=0;k<lats.length-1;k++){
      const lA=s*lats[k],lB=s*lats[k+1]
      S.quad(P(dW,lA,bed),P(dW,lB,bed),P(dW,lB,top),P(dW,lA,top),D.clone().multiplyScalar(waterSign))
      S.quad(P(dW,lA,top),P(dW,lB,top),P(dLand,lB,top),P(dLand,lA,top),up)
      S.quad(P(dLand,lA,g),P(dLand,lB,g),P(dLand,lB,top),P(dLand,lA,top),D.clone().multiplyScalar(-waterSign))
    }
  }
  // Lateral walls at |l| = lateral: close the basin against the apron.
  for(const s of [-1,1]){
    const lW=s*w.lateral,lBack=s*(w.lateral+width)
    for(const [dA,dB] of segments(w.d0,w.d1,WATER_STEP)){
      const dm=(dA+dB)/2,a=heading(dm)
      const L=new T.Vector3(Math.cos(a),0,Math.sin(a))
      const gA=groundPoint(dA,lW).y,gB=groundPoint(dB,lW).y
      const tA=gA+bank,tB=gB+bank
      S.quad(P(dA,lW,bed),P(dB,lW,bed),P(dB,lW,tB),P(dA,lW,tA),L.clone().multiplyScalar(-s))
      S.quad(P(dA,lW,tA),P(dB,lW,tB),P(dB,lBack,tB),P(dA,lBack,tA),up)
      S.quad(P(dA,lBack,gA),P(dB,lBack,gB),P(dB,lBack,tB),P(dA,lBack,tA),L.clone().multiplyScalar(s))
    }
  }
  return {geometry:S.geometry(),tris:S.idx.length/3}
}

function buildPatch(city,p){
  const w=p.water
  if(!w||!(w.d1>w.d0)||!(w.lateral>0))return null
  const group=new T.Group()
  group.name='London river '+p.id
  const wg=waterGeometry(w)
  const water=new T.Mesh(wg.geometry,city.groundMat)
  water.name='London river water'
  water.userData={own:true,family:'river_water',river:p.id}
  water.renderOrder=8
  group.add(water)
  const qg=quayGeometry(p)
  const quay=new T.Mesh(qg.geometry,city.mats.masonry)
  quay.name='London river quay'
  quay.userData={own:true,family:'river_quay',river:p.id}
  group.add(quay)
  const triangleCount=wg.tris+qg.tris
  return {
    group,
    entry:{id:p.id,group,water,quay,d0:w.d0,d1:w.d1,draws:2,tris:{water:wg.tris,stone:qg.tris},waterM2:r3((w.d1-w.d0)*2*w.lateral)},
    triangleCount,
  }
}

export class LondonRiver{
  constructor(city,patches=riverPatches){
    this.city=city
    this.group=new T.Group()
    this.group.name='London river patches'
    city.root.add(this.group)
    this.entries=[]
    this.summary={patches:0,draws:0,tris:{water:0,stone:0},waterM2:0}
    for(const p of patches){
      const built=buildPatch(city,p)
      if(!built)continue
      this.group.add(built.group)
      this.entries.push(built.entry)
      this.summary.patches++
      this.summary.draws+=built.entry.draws
      this.summary.tris.water+=built.entry.tris.water
      this.summary.tris.stone+=built.entry.tris.stone
      this.summary.waterM2=r3(this.summary.waterM2+built.entry.waterM2)
      city.triangles+=built.triangleCount
      city.drawables+=built.entry.draws
    }
  }
  // Same pass windows as the city chunks: main LOD2-style reach (900 m cap),
  // mirror within 267 m, probe 640 ahead / 280 back; no shadow pass.
  visible(pass,d,back,ahead){
    for(const e of this.entries){
      const off=chunkDelta(d,e.d0),span=e.d1-e.d0
      let v=false
      if(pass===0)v=off<Math.min(ahead,900)+.5&&off+span>-back-.5
      else if(pass===1)v=off<267&&off+span>-267
      else if(pass===2)v=off<640&&off+span>-280
      e.group.visible=v
    }
  }
}

// Build from map data into a CityWorld-like object. Returns the controller
// (stored at city.river) or null when materials are missing.
export function buildLondonRiver(city,patches=riverPatches){
  if(!city||!city.root||!city.groundMat||!city.mats?.masonry||!patches?.length)return null
  if(city.river)return city.river
  const ctrl=new LondonRiver(city,patches)
  if(!ctrl.entries.length)return null
  city.river=ctrl
  return ctrl
}
