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

// District rollout 2027-01: the same v011 kit pieces and the same per-chunk
// merged mesh path, redistributed by canon district. Ranges follow the built
// v007 placement districts (with the canon five sector joins): North 0-550,
// Westminster 550-1100, South Bank 1100-1650, City 1650-2150, Docklands
// 2150-2630 and the return yard 2830-2900, Canary Wharf 2630-2830, Camden
// return 2900-3300. Mayfair is a restrained row-level language at the City
// edge only (mansion/stucco blocks), never a new district set or sign.
export const STREETLIFE_PROFILES={
  north:{
    label:'North London / The Half Light',range:[0,550],
    cafe:true,floristPlanters:1,bookshopPlanters:2,entrancePlanters:1,extraShop:null,
    phoneChunks:[0,2,4,6],postChunks:[1,4],busChunks:[2],bollardSpacing:14,
    legacy:{cafe:.38,planter:.36},lamp:'warm sodium, dense mixed street life',
  },
  westminster:{
    label:'Westminster',range:[550,1100],
    cafe:false,floristPlanters:0,bookshopPlanters:0,entrancePlanters:0,extraShop:null,
    phoneChunks:[],postChunks:[7,10,13],busChunks:[7,10,13],bollardSpacing:20,
    legacy:{cafe:.05,planter:.63},lamp:'warm cream stone, lower civic density',
  },
  'south-bank':{
    label:'South Bank',range:[1100,1650],
    cafe:true,floristPlanters:1,bookshopPlanters:2,entrancePlanters:1,
    extraShop:/shop_wide_double_window|shop_wide_awning_shelf/,
    phoneChunks:[18],postChunks:[16,18],busChunks:[17],bollardSpacing:12,
    legacy:{cafe:.48,planter:.40},lamp:'warm riverside, densest cafe and planter mix',
  },
  mayfair:{
    label:'Mayfair edge (restrained City-edge stone and stucco)',range:null,
    cafe:false,floristPlanters:1,bookshopPlanters:1,entrancePlanters:1,extraShop:null,
    phoneChunks:[],postChunks:[],busChunks:[],bollardSpacing:9.5,
    legacy:null,lamp:'cream formal, quiet expensive frontage',
  },
  city:{
    label:'City of London',range:[1650,2150],
    cafe:false,floristPlanters:0,bookshopPlanters:1,entrancePlanters:0,extraShop:null,
    phoneChunks:[],postChunks:[22],busChunks:[22],bollardSpacing:9.5,
    legacy:null,lamp:'cool LED, tight minimal kerb line',
  },
  docks:{
    label:'Docklands film set, yards and dock basin',range:[[2150,2630],[2830,2900]],
    cafe:false,floristPlanters:0,bookshopPlanters:0,entrancePlanters:0,extraShop:null,
    phoneChunks:[],postChunks:[30],busChunks:[29],bollardSpacing:26,
    legacy:null,lamp:'dim warm industrial, sparse working street',
  },
  canary:{
    label:'Canary Wharf',range:[2630,2830],
    cafe:false,floristPlanters:0,bookshopPlanters:0,entrancePlanters:0,extraShop:null,
    phoneChunks:[],postChunks:[],busChunks:[33],bollardSpacing:15,
    legacy:null,lamp:'cool white corporate, regular plaza rhythm',
  },
  camden:{
    label:'Camden return',range:[2900,3300],
    cafe:true,floristPlanters:1,bookshopPlanters:2,entrancePlanters:1,
    extraShop:/shop_wide_double_window|shop_narrow_lit_door/,
    phoneChunks:[36,38],postChunks:[37,40],busChunks:[36,39],bollardSpacing:12.5,
    legacy:{cafe:.42,planter:.40},lamp:'warm residential, dense shop-front greenery',
  },
}

export function streetDistrictAt(st){
  if(!Number.isFinite(st))return 'north'
  const d=((st%3300)+3300)%3300
  if(d<550)return 'north'
  if(d<1100)return 'westminster'
  if(d<1650)return 'south-bank'
  if(d<2150)return 'city'
  if(d<2630)return 'docks'
  if(d<2830)return 'canary'
  if(d<2900)return 'docks'
  return 'camden'
}

export function streetlifeRowDistrict(row,block){
  const d=row?.district||''
  const a=block?.asset||row?.blockAsset||''
  if(d==='city'&&/^(mansion_block|stucco_bay)/.test(a))return 'mayfair'
  if(d==='south-bank')return 'south-bank'
  if(d==='city')return 'city'
  if(d==='canary')return 'canary'
  if(d==='docklands-film'||d==='docklands-yard')return 'docks'
  if(d==='camden-return')return 'camden'
  return streetDistrictAt(((row?.chunk??0)*80)+40)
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
  const add=(piece,st,side,lat,scale=1,yaw=0,district)=>{
    if(!kit.pieces[piece]||blocked(st,side))return
    const f=pavementFrame(st,side,lat)
    out.push({piece,f,scale,yaw,district:district||streetDistrictAt(st),st,side})
  }
  // Never spawn inside the City tunnel or across the loop seam.
  if(chunk===26||chunk===41)return out

  // 1) Context-aware placements outside real v009 storefronts & entrances.
  // The same matches as before, filtered by each canon district's profile so
  // pavement cafes are a South Bank / Camden / North read, not a City one.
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
    const district=streetlifeRowDistrict(row,b)
    const prof=STREETLIFE_PROFILES[district]||STREETLIFE_PROFILES.north
    const frontLat=Math.max(6.8,(b.front||9.6)-1.65)
    if(/counter_cafe|bakery_awning/.test(v)){
      if(prof.cafe)add('cafe_set',st,side,frontLat,1.0,((Math.round(st*7)%5)-2)*0.06,district)
    }else if(/florist/.test(v)){
      if(prof.floristPlanters>0)add('street_planter',st-1.15,side,(b.front||9.6)-0.95,0.96,0,district)
    }else if(/bookshop/.test(v)){
      if(prof.bookshopPlanters>0){
        add('street_planter',st-1.15,side,(b.front||9.6)-0.95,0.96,0,district)
        if(prof.bookshopPlanters>1)add('street_planter',st+1.15,side,(b.front||9.6)-0.95,0.92,0,district)
      }
    }else if(/entrance_porch_stone|entrance_terrace_camden/.test(v)){
      if(prof.entrancePlanters>0)add('street_planter',st+0.95,side,(b.front||9.6)-0.85,0.88,0,district)
    }else if(prof.extraShop&&prof.extraShop.test(v)){
      add('street_planter',st-1.05,side,(b.front||9.6)-0.95,0.90,0,district)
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
      const district=streetDistrictAt(dc)
      const leg=STREETLIFE_PROFILES[district]?.legacy
      if(!leg)continue
      const frontLat=Math.max(6.7,(b.front||9.6)-1.75)
      const r=rng()
      if(r<leg.cafe){
        add('cafe_set',dc,side,frontLat,1.0,(rng()-0.5)*0.12,district)
      }else if(r<leg.cafe+leg.planter){
        add('street_planter',dc-1.6,side,(b.front||9.6)-0.95,0.95,0,district)
        add('street_planter',dc+1.6,side,(b.front||9.6)-0.95,0.92,0,district)
      }
    }
  }

  // 3) Westminster park edge: greenery, no cafe clutter on the park strip.
  if(chunk===8||chunk===9){
    for(const d of [664,704,744]){
      if(d>=start&&d<end)add('street_planter',d,-1,6.8,0.95,0,'westminster')
    }
  }

  // 4) Canary Wharf: one clean formal planter per lobby block front.
  for(const b of kb){
    if(b.district!=='canary'||!/^canary_wharf/.test(b.asset||''))continue
    if(!Number.isFinite(b.d0)||!Number.isFinite(b.d1))continue
    const side=b.side||1,w=b.d1-b.d0,dc=(b.d0+b.d1)/2
    if(w<5)continue
    const off=(Math.round(b.d0*7)%2===0?1:-1)*Math.max(2.6,w/2-2.8)
    add('street_planter',dc+off,side,Math.max(6.6,(b.front||9.6)-1.4),0.98,0,'canary')
  }

  // 4b) Mayfair edge: formal kerbside planters in front of the cream
  // mansion/stucco rows, sized clear of the black kerb railing line.
  for(const b of kb){
    if(!b||b.district!=='city'||!/^(mansion_block|stucco_bay)/.test(b.asset||''))continue
    if(!Number.isFinite(b.d0)||!Number.isFinite(b.d1))continue
    const side=b.side||1,w=b.d1-b.d0
    if(w<8)continue
    const n=Math.max(1,Math.round(w/9.5))
    for(let k=0;k<n;k++){
      const st=b.d0+(k+0.5)*w/n
      add('street_planter',st,side,5.86,0.94,0,'mayfair')
    }
  }

  // 5) Iconic red K6 phone booths: North, South Bank story stop, Camden only.
  {
    const st=chunk===18?start+36:start+24+(chunk%3)*12
    const k=streetDistrictAt(st)
    if(STREETLIFE_PROFILES[k]?.phoneChunks?.includes(chunk)){
      const side=k==='south-bank'?1:(chunk%4===0?1:-1)
      add('phone_booth',st,side,7.35,1.02,0,k)
    }
  }

  // 6) Victorian red pillar post boxes, district-by-district (City one only).
  {
    const st=start+48
    const k=streetDistrictAt(st)
    if(STREETLIFE_PROFILES[k]?.postChunks?.includes(chunk)){
      const side=k==='westminster'&&chunk===13?1:(chunk%2===0?1:-1)
      add('post_box',st,side,6.15,1.02,0,k)
    }
  }

  // 7) Bus stops: Westminster transit, South Bank, City, docks, Canary, Camden.
  {
    const st=start+54
    const k=streetDistrictAt(st)
    if(start+56<end&&STREETLIFE_PROFILES[k]?.busChunks?.includes(chunk)){
      const side=(k==='south-bank'||(k==='westminster'&&chunk===13))?1:(chunk%2===0?1:-1)
      add('bus_stop',st,side,7.95,1.0,0,k)
    }
  }

  // 8) Cast-iron bollards with brass collars: spacing follows the district
  //    (tight City kerb, open Westminster, sparse working docks, clean Canary).
  for(const side of [-1,1]){
    let d=start+10
    while(d<end-6){
      const k=streetDistrictAt(d)
      add('london_bollard',d,side,5.28,1.0,0,k)
      d+=STREETLIFE_PROFILES[k]?.bollardSpacing||14
    }
  }

  return out
}

export function planStreetlifeChunk(blocks,chunk,kit=active?.kit){
  if(!kit?.pieces)return []
  return planChunk(blocks||[],chunk,kit)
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
