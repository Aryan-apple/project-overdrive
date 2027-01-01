// London street-life prop kit v011 (assets/london/v011_streetlife, original
// Blender 5.3 models): iconic red K6-style phone booths with warm glowing
// interiors, Victorian red pillar post boxes, pavement cafe bistro tables with
// chairs & striped umbrellas, leafy iron-and-stone planters with blooms,
// cast-iron London bollards with brass collars, and red bus stops with warm
// backlit timetable shelters.
// One merged vertex-colour draw per chunk LOD (same lighting + wet pool sheen
// as london-props.js, plus per-vertex aEmit for warm night-time accents).
// London path only; Passo Sera never loads this.
import * as T from 'three'
import {common} from './light.js'
import {lampCode} from './london-surface.js'
import {heading,roadPoint,altitude,random} from './route.js'
import {kerbDrops,gaps,riverPatches} from './maps/london.js'
import {activeBuildings,activeDetails} from './london-buildings.js'

let active=null
export function activeStreetlife(){return active}
export function setActiveStreetlife(kit){
  if(!kit||!kit.pieces)return null
  active={kit}
  return active
}

export async function loadLondonStreetlife(base){
  const res=await fetch(base+'streetlife-kit.json')
  if(!res.ok)throw new Error('streetlife kit HTTP '+res.status)
  const kit=await res.json()
  return setActiveStreetlife(kit)
}

const slVertex=`
attribute vec3 color;
attribute float aGloss;
attribute float aEmit;
varying vec3 P,N,vCol;
varying float vGloss,vEmit;
void main(){
  P=position;N=normal;vCol=color;vGloss=aGloss;vEmit=aEmit;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`
const slDecl=`
uniform float lampsOn;
varying vec3 P,N,vCol;
varying float vGloss,vEmit;
`
const slFragment=`
void main(){
  vec3 n=normalize(N),view=normalize(eyePos-P);
  if(dot(n,view)<0.)n=-n;
  vec3 local=pools(n);
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  vec3 c=vCol*(ambientLight(n,P)+(nl+.14)*sh*keyLight+bounce*.06);
  c+=vCol*local*mix(1.30,1.02,vGloss);
  float fres=pow(1.-sat(dot(n,view)),3.);
  vec3 sunSpec=keyLight*(pow(max(0.,dot(normalize(view+sun),n)),mix(44.,140.,vGloss))*sh*mix(.3,1.45,vGloss));
  c+=local*fres*(.12+.55*vGloss)+sunSpec;
  // Warm interior glow (phone booth, cafe lantern, backlit bus timetable).
  // Near zero at overcast midday so day reads as glass and paint, not night glow.
  c+=vCol*vEmit*(.52+.68*lampsOn)*(1.-.975*smoothstep(1.5,1.9,londonMode));
  gl_FragColor=vec4(aerial(c,P),1.);
}`

export function streetlifeMaterials(u){
  const m=new T.ShaderMaterial({
    vertexShader:common+slVertex,
    fragmentShader:common+slDecl+lampCode+slFragment,
    uniforms:{...u},
    side:T.DoubleSide,
  })
  m.name='London v011 street life'
  m.userData.own=false
  return m
}

class Acc{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.gloss=[];this.emit=[];this.idx=[];this.count=0}
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('aGloss',new T.Float32BufferAttribute(this.gloss,1))
    g.setAttribute('aEmit',new T.Float32BufferAttribute(this.emit,1))
    g.setIndex(this.count>65535?new T.Uint32BufferAttribute(this.idx,1):new T.Uint16BufferAttribute(this.idx,1))
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

// World frame at station st on side (-1 left, +1 right), lateral offset lat:
// ex runs along the frontage, ez points toward the road (+Z local).
function pavementFrame(st,side,lat){
  const a=heading(st)
  const ex=[-side*Math.sin(a),0,side*Math.cos(a)]
  const ez=[-side*Math.cos(a),0,-side*Math.sin(a)]
  const o=roadPoint(st,side*lat,0)
  return {o,ex,ez,y:altitude(st)+0.12-0.02}
}

function blocked(st,side){
  // Keep tunnel, river bridge gap, and kerb drops clear.
  if(st>=2038&&st<=2152)return true
  for(const p of riverPatches)if(p.gap&&st>=p.gap.d0-4&&st<=p.gap.d1+4)return true
  for(const [a,b,s] of kerbDrops)if((s===0||s===side)&&st>=a-3&&st<=b+3)return true
  for(const [a,b,s] of gaps){
    if(a===640&&b===770)continue // park strip can keep street furniture
    if((s===0||s===side)&&st>=a-2&&st<=b+2)return true
  }
  return false
}

function planChunk(blocks,chunk,kit){
  const out=[]
  const start=chunk*80,end=Math.min(start+80,3300)
  const add=(piece,st,side,lat,scale=1,yaw=0)=>{
    if(!kit.pieces[piece]||blocked(st,side))return
    const f=pavementFrame(st,side,lat)
    out.push({piece,f,scale,yaw})
  }
  // Never spawn inside the City tunnel chunks.
  if(chunk===26)return out

  // 1) Context-aware placements outside real v009 storefronts & entrances.
  const ab=activeBuildings()
  const v9=activeDetails()
  const kb=ab?.byChunk?.[chunk]||[]
  const dRows=v9?.byChunk?.[chunk]||[]
  const byId=new Map(kb.map(b=>[b.id,b]))
  for(const row of dRows){
    const b=byId.get(row.blockId)
    if(!b)continue
    const side=b.side||1
    const dc=(b.d0+b.d1)/2
    const st=dc+(side>0?-row.bayCentreX:row.bayCentreX)
    const v=row.variant||''
    const frontLat=Math.max(6.8,(b.front||9.6)-1.65)
    if(/counter_cafe|bakery_awning/.test(v)){
      add('cafe_set',st,side,frontLat,1.0,((Math.round(st*7)%5)-2)*0.06)
    }else if(/florist|bookshop/.test(v)){
      add('street_planter',st-1.15,side,(b.front||9.6)-0.95,0.96,0)
      if(/bookshop/.test(v))add('street_planter',st+1.15,side,(b.front||9.6)-0.95,0.92,0)
    }else if(/entrance_porch_stone|entrance_terrace_camden/.test(v)){
      add('street_planter',st+0.95,side,(b.front||9.6)-0.85,0.88,0)
    }
  }

  // 2) Legacy terrace fronts (chunks 0-14): warm London life right from the start!
  if(chunk<=14){
    const rng=random((0x11c0f3+chunk*977)>>>0)
    for(const b of blocks){
      if(!Number.isFinite(b.d0)||!Number.isFinite(b.d1)||b.kind!=='terrace')continue
      const side=b.side||1,w=b.d1-b.d0
      if(w<6)continue
      const dc=(b.d0+b.d1)/2
      const frontLat=Math.max(6.7,(b.front||9.6)-1.75)
      const r=rng()
      if(r<0.38){
        add('cafe_set',dc,side,frontLat,1.0,(rng()-0.5)*0.12)
      }else if(r<0.74){
        add('street_planter',dc-1.6,side,(b.front||9.6)-0.95,0.95,0)
        add('street_planter',dc+1.6,side,(b.front||9.6)-0.95,0.92,0)
      }
    }
  }

  // 3) Iconic red K6 phone booths (bright warm focal points every ~2-3 chunks).
  if(chunk%2===0&&chunk!==26&&chunk!==41){
    const side=chunk%4===0?1:-1
    const st=start+24+(chunk%3)*12
    add('phone_booth',st,side,7.35,1.02,0)
  }

  // 4) Iconic Victorian red pillar post boxes (offset from phone booths).
  if(chunk%3===1&&chunk!==26&&chunk!==41){
    const side=chunk%2===0?1:-1
    const st=start+48
    add('post_box',st,side,6.15,1.02,0)
  }

  // 5) Classic London bus stops with glowing backlit timetable shelters.
  if((chunk===2||chunk===7||chunk===13||chunk===17||chunk===22||chunk===29||chunk===36||chunk===39)&&start+56<end){
    const side=chunk%2===0?1:-1
    add('bus_stop',start+54,side,7.95,1.0,0)
  }

  // 6) Rhythmic cast-iron London bollards with brass collars along the kerb edge.
  if(chunk!==26&&chunk!==41){
    for(const side of [-1,1]){
      for(let d=start+10;d<end-6;d+=14){
        add('london_bollard',d,side,5.28,1.0,0)
      }
    }
  }

  return out
}

function append(acc,mesh,f,scale,yaw){
  const pos=mesh.pos,nrm=mesh.nrm,col=mesh.col,gloss=mesh.gloss??0.2,emit=mesh.emit??0
  const base=acc.count
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const ex=f.ex,ez=f.ez,o=f.o,y0=f.y
  for(let i=0;i<pos.length;i+=3){
    const px=pos[i]*scale,py=pos[i+1]*scale,pz=pos[i+2]*scale
    const rx=px*cs+pz*sn,rz=-px*sn+pz*cs
    const nx0=nrm[i],ny0=nrm[i+1],nz0=nrm[i+2]
    const rnx=nx0*cs+nz0*sn,rnz=-nx0*sn+nz0*cs
    const wx=o.x+ex[0]*rx+ez[0]*rz
    const wy=y0+py
    const wz=o.z+ex[2]*rx+ez[2]*rz
    const wnX=ex[0]*rnx+ez[0]*rnz,wnY=ny0,wnZ=ex[2]*rnx+ez[2]*rnz
    const len=Math.hypot(wnX,wnY,wnZ)||1
    acc.pos.push(wx,wy,wz)
    acc.nor.push(wnX/len,wnY/len,wnZ/len)
    acc.col.push(col[0],col[1],col[2])
    acc.gloss.push(gloss)
    acc.emit.push(emit)
    acc.count++
  }
  for(const id of mesh.idx)acc.idx.push(base+id)
}

export function buildChunkStreetlife(blocks,chunk){
  if(!active?.kit)return [null,null]
  const kit=active.kit
  const plan=planChunk(blocks,chunk,kit)
  if(!plan.length)return [null,null]
  const lods=[0,1].map(lod=>{
    const acc=new Acc()
    for(const item of plan){
      const L=kit.pieces[item.piece]?.lods?.[lod]
      if(!L)continue
      for(const m of L.meshes)append(acc,m,item.f,item.scale,item.yaw)
    }
    return acc.geometry()
  })
  return lods
}
