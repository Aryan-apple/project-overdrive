// London district night lighting for the v007 blocks (chunks 15-41), built
// from existing kit geometry only (no new art): deterministic wall-mounted
// lamp fixtures (fed to the lamp pool collect + halo billboards), warm wall
// washes, lit ground-floor glazing on the Docklands / Canary Wharf fronts,
// a few lit vertical slits, and thin pavement spill (v005 spill cards merged
// in london-shops.js). Masked additive glow per chunk in one draw; shader
// fades with distance and rain. London path only; Passo Sera never loads this.
import * as T from 'three'
import {heading,roadPoint,altitude,random} from './route.js'
import {activeBuildings} from './london-buildings.js'

function facadeFrame(st,side,front,zoff){
  const a=heading(st)
  const ex=[-side*Math.sin(a),0,side*Math.cos(a)]
  const ez=[-side*Math.cos(a),0,-side*Math.sin(a)]
  const o=roadPoint(st,side*(front-zoff),0)
  return {o,ex,ez}
}

// Front-plane window panes of a v007 LOD0 asset (glass + glow families):
// triangles on the facade plane above `lim` metres, merged per row into
// [x0,x1] panes. Cached per asset + limit.
const paneCache=new Map()
export function v7Panes(kit,name,lim=3.4){
  const key=name+'|'+lim
  if(paneCache.has(key))return paneCache.get(key)
  const L=kit?.assets?.[name]?.lods?.[0]?.families,rows=new Map(),out=[]
  if(L){
    for(const fam of ['glass','glow'])for(const m of (L[fam]?.meshes||[])){
      const idx=m.idx||m.indices
      if(!idx)continue
      for(let t=0;t<idx.length;t+=3){
        let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,front=true
        for(let k=0;k<3;k++){
          const i=idx[t+k]*3,x=m.pos[i],y=m.pos[i+1],z=m.pos[i+2]
          if(z<-.05||z>.45||y<lim){front=false;break}
          if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y
        }
        if(!front)continue
        const rk=Math.round(y0*2)
        if(!rows.has(rk))rows.set(rk,{y0,y1,ints:[]})
        rows.get(rk).ints.push([x0,x1])
      }
    }
    for(const r of rows.values()){
      if(r.y0<lim-.1)continue
      const ints=r.ints.filter(a=>a[1]-a[0]>.05).sort((a,b)=>a[0]-b[0])
      let cur=null
      const flush=()=>{if(cur)out.push({x0:cur[0],x1:cur[1],y0:r.y0,y1:r.y1})}
      for(const a of ints){
        if(cur&&a[0]<=cur[1]+.08)cur[1]=Math.max(cur[1],a[1])
        else{flush();cur=[a[0],a[1]]}
      }
      flush()
    }
  }
  paneCache.set(key,out)
  return out
}

// District lamp balance, 2027-01 rollout. Spacing and warm/cool colour drive
// the same v007 fixtures, 8 lamp pools, halos and pavement spill as before.
// South Bank stays the dense warm riverside; City and Canary Wharf use cool
// white pools; the docks are dim, sparse and amber; the City-edge stone and
// stucco blocks get the restrained cream Mayfair-edge balance.
export const DISTRICT_LAMPS={
  'south-bank':{spacing:7.4,colour:[255,204,142],radius:7.2,strength:1.04,dim:false},
  mayfair:{spacing:8.6,colour:[255,218,174],radius:7.0,strength:1.02,dim:false},
  city:{spacing:11.2,colour:[206,224,255],radius:7.4,strength:1.04,dim:false},
  docks:{spacing:13.0,colour:[255,194,124],radius:8.2,strength:1.16,dim:true},
  canary:{spacing:10.4,colour:[204,224,255],radius:7.4,strength:1.08,dim:false},
  camden:{spacing:8.0,colour:[255,194,126],radius:7.1,strength:1.06,dim:false},
}

export function districtFixtureGroup(ci,b){
  const dist=b?.district||''
  const a=b?.asset||''
  if(dist==='south-bank')return 'south-bank'
  if(dist==='city')return /^(mansion_block|stucco_bay)/.test(a)?'mayfair':'city'
  if(dist==='canary'||/^canary_wharf/.test(a))return 'canary'
  if(/^docklands/.test(dist)||/^docklands/.test(a))return 'docks'
  if(dist==='camden-return')return 'camden'
  if(ci>=15&&ci<=20)return 'south-bank'
  if(ci>=21&&ci<=25)return 'city'
  if(ci===26)return 'city'
  if(ci>=27&&ci<=32)return 'docks'
  if(ci===33||ci===34)return 'canary'
  if(ci===35)return 'docks'
  return 'camden'
}

let fixCache=null,fixKey=null
// Deterministic wall lamps on every v007 block front (chunks 15-41). Shape
// matches the manifest fixture records the renderer already consumes
// ({label,pos,colour,radius,strength,d}) plus the block frame fields.
export function districtFixtures(){
  const ab=activeBuildings()
  if(!ab)return []
  if(fixCache&&fixKey===ab)return fixCache
  fixKey=ab
  const out=[]
  for(const [ck,blocks] of Object.entries(ab.byChunk||{})){
    const ci=Number(ck)
    if(!(ci>=15))continue
    for(const b of blocks){
      if(!(Number.isFinite(b.d0)&&Number.isFinite(b.d1)&&Number.isFinite(b.front)))continue
      const side=b.side||1,w=b.d1-b.d0,dc=(b.d0+b.d1)/2,a=b.asset||''
      const group=districtFixtureGroup(ci,b)
      const prof=DISTRICT_LAMPS[group]||DISTRICT_LAMPS.camden
      const spacing=prof.spacing
      const n=Math.max(1,Math.round(w/spacing))
      const seed=(Math.round(b.d0*13)*2654435761+Math.round(b.front*7)*97+ci*31)>>>0
      const rng=random(seed)
      const baseY=altitude(dc)+.12
      for(let k=0;k<n;k++){
        const st=b.d0+(k+.5)*w/n
        const y0=prof.dim?3.15+rng()*.45:2.95+rng()*.35
        const f=facadeFrame(st,side,b.front,.24)
        out.push({
          label:'dl:'+ci+':'+out.length,chunk:ci,d:st,pos:[f.o.x,baseY+y0,f.o.z],
          colour:prof.colour.slice(),radius:prof.radius,strength:prof.strength,
          group,side,front:b.front,st,dc,w,H:b.H||10,y0,baseY,
        })
      }
    }
  }
  fixCache=out
  return out
}

const vertex=`
attribute vec3 tint;
attribute float mode;
varying vec2 vUv;
varying vec3 vTint,vP;
varying float vMode;
void main(){
  vUv=uv;vTint=tint;vMode=mode;
  vP=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fragment=`
uniform vec3 eyePos;
uniform float lampsOn,rainCloud,londonMode;
varying vec2 vUv;
varying vec3 vTint,vP;
varying float vMode;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  float d=length(vP-eyePos);
  float fade=exp(-d*(.0022+.0030*rainCloud));
  vec3 c=vec3(0.);
  if(vMode<.5){
    // Soft wall wash centred on the wall lamp: breaks the flat dark slab.
    float x=sin(3.14159265*clamp(vUv.x,0.,1.));
    float y=exp(-pow((vUv.y-.42)*2.3,2.));
    c=vTint*x*y*.075;
  }else if(vMode<1.5){
    // Lit vertical slit with slim blind bars.
    float y=smoothstep(0.,.16,vUv.y)*smoothstep(1.,.84,vUv.y);
    float bars=.8+.2*step(.42,fract(vUv.y*12.+vUv.x*.37));
    float hot=.6+.4*sin(3.14159265*clamp(vUv.y,0.,1.));
    c=vTint*bars*y*hot;
  }else if(vMode<2.5){
    // Ground-floor glazing panel: mullions, curtain noise, warm interior.
    float inx=step(.045,vUv.x)*step(vUv.x,.955);
    float inv=step(.06,vUv.y)*step(vUv.y,.94);
    float bx=step(abs(vUv.x-.5),.032),by=step(abs(vUv.y-.70),.04);
    float bar=1.-max(bx,by);
    float cur=.72+.28*smoothstep(.15,.85,h21(vec2(floor(vUv.x*5.),floor(vUv.y*3.)+floor(vTint.r*11.))));
    float side=.86+.14*sin(3.14159265*clamp(vUv.x,0.,1.));
    float grad=.66+.34*vUv.y;
    c=vTint*inx*inv*bar*cur*side*grad;
  }else{
    // Small lamp head core.
    vec2 q=abs(vUv-.5)*2.;
    float r=1.-smoothstep(.15,.95,max(q.x,q.y));
    c=vTint*r*1.6;
  }
  c*=(.8+.2*lampsOn)*fade*(1.-.985*smoothstep(1.5,1.9,londonMode));
  gl_FragColor=vec4(c,1.);
}`

export function districtLightMaterial(u){
  const m=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,
    uniforms:{eyePos:u.eyePos,lampsOn:u.lampsOn,rainCloud:u.rainCloud,londonMode:u.londonMode??{value:0}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  })
  m.userData.own=false
  return m
}

class Acc{
  constructor(){this.pos=[];this.uv=[];this.tint=[];this.mode=[];this.idx=[];this.count=0}
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('tint',new T.Float32BufferAttribute(this.tint,3))
    g.setAttribute('mode',new T.Float32BufferAttribute(this.mode,1))
    g.setIndex(this.idx)
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

// World-space quad on a facade frame (ex along the street, ez toward road).
function quad(acc,F,lx0,lx1,ly0,ly1,lz,tint,mode){
  const o=F.o,ex=F.ex,ez=F.ez,b=acc.count
  const corners=[[lx0,ly0,0,0],[lx1,ly0,1,0],[lx1,ly1,1,1],[lx0,ly1,0,1]]
  for(const [lx,ly,u,v] of corners){
    acc.pos.push(o.x+ex[0]*lx+ez[0]*lz,ly,o.z+ex[2]*lx+ez[2]*lz)
    acc.uv.push(u,v)
    acc.tint.push(tint[0],tint[1],tint[2])
    acc.mode.push(mode)
  }
  acc.idx.push(b,b+1,b+2,b,b+2,b+3)
  acc.count+=4
}

// One merged additive mesh per chunk LOD (LOD0 and LOD1 share the plan).
export function buildDistrictLightChunk(chunk){
  const ab=activeBuildings()
  if(!ab)return [null,null]
  const blocks=ab.byChunk?.[chunk]||[]
  if(!blocks.length)return [null,null]
  const kit=ab.kit
  const fx=districtFixtures().filter(f=>f.chunk===chunk)
  const lods=[new Acc(),new Acc()]
  for(let lod=0;lod<2;lod++){
    const acc=lods[lod]
    // --- Wall lamps: wash on the wall + bright core at the lamp head ------
    for(const f of fx){
      const baseY=f.baseY
      const w=Math.min(f.w-.8,7.6)
      const yb=baseY+Math.max(.15,f.y0-2.75),yt=baseY+Math.min(f.H-.35,f.y0+2.9)
      const c=f.colour||[255,200,136],cr=c[0]/255,cg=c[1]/255,cb=c[2]/255
      const fw=facadeFrame(f.st,f.side,f.front,.05)
      quad(acc,{o:{x:fw.o.x,z:fw.o.z},ex:fw.ex,ez:fw.ez},-w/2,w/2,yb,yt,.05,
        [f.strength*.96*cr,f.strength*.90*cg,f.strength*.78*cb],0)
      const fc=facadeFrame(f.st,f.side,f.front,.31)
      quad(acc,{o:{x:fc.o.x,z:fc.o.z},ex:fc.ex,ez:fc.ez},-.15,.15,baseY+f.y0-.17,baseY+f.y0+.17,0,
        [cr*1.08,cg*1.04,cb*1.0],3)
    }
    // --- Blocks: ground-floor glazing + vertical slits ---------------------
    for(const b of blocks){
      if(!(Number.isFinite(b.d0)&&Number.isFinite(b.d1)&&Number.isFinite(b.front)))continue
      const a=b.asset||'',side=b.side||1,w=b.d1-b.d0,dc=(b.d0+b.d1)/2
      const group=districtFixtureGroup(chunk,b)
      const dim=/^docklands/.test(a),can=/^canary_wharf/.test(a)
      const cityOffice=group==='city'&&/^city_office/.test(a)
      if(!dim&&!can&&!cityOffice)continue
      const baseY=altitude(dc)+.12,H=b.H||kit?.assets?.[a]?.H||10
      const frame=z=>{const f=facadeFrame(dc,side,b.front,z);return {o:{x:f.o.x,z:f.o.z},ex:f.ex,ez:f.ez}}
      const seed=(Math.round(b.d0*29)*2654435761+Math.round(b.front*11)*131+(side>0?17:3)+chunk*7)>>>0
      const panes=v7Panes(kit,a,.25)
      if(dim){
        const F=frame(-.05)
        // Warm ground-floor glazing panels on the warehouse / shed fronts.
        const bays=Math.max(2,Math.round(w/4.4)),bayW=w/bays
        for(let j=0;j<bays;j++){
          const rng=random((seed^(j*2654435761))>>>0)
          const cx=dc-w/2+(j+.5)*bayW,r=rng()
          if(r<.54){
            const pw=Math.min(2.9,bayW-1.0),ph=1.7+rng()*.45,py=.82+rng()*.08
            const k=.82+rng()*.32
            quad(acc,F,cx-dc-pw/2,cx-dc+pw/2,baseY+py,baseY+py+ph,.075,
              [1.06*k,(.72+rng()*.12)*k,(.40+rng()*.14)*k],2)
          }else if(r<.66){
            // Dim roll-door or service doorway slit on the ground floor.
            const k=.5+rng()*.18
            quad(acc,F,cx-dc-.3,cx-dc+.3,baseY+.45,baseY+3.0,.07,[1.05*k,.76*k,.46*k],1)
          }
        }
        // Small existing ground-floor panes from the kit, lit warm on some blocks.
        for(const p of panes){
          if(p.y1>3.6)continue
          const rng=random((seed^Math.round(p.x0*100))>>>0)
          if(rng()<.62){
            const k=.62+rng()*.3
            quad(acc,F,p.x0-.03,p.x1+.03,baseY+p.y0+.03,baseY+p.y1-.03,.07,[1.1*k,.8*k,.5*k],2)
          }
        }
        // A few lit vertical slits in the blank wall between the window groups.
        const slits=a.includes('warehouse')?[[-1.15,3.0,4.7],[1.15,3.0,4.7]]:a.includes('rail_shed')?[[-1.5,2.5,3.1],[1.5,2.5,3.1]]:[[-1.7,2.3,3.3]]
        for(let k=0;k<slits.length;k++){
          const [u,h,y0]=slits[k],rng=random((seed^(k*97531+11))>>>0)
          if(rng()<.22)continue
          const g=.62+rng()*.3
          quad(acc,F,u-.2,u+.2,baseY+y0,baseY+y0+h,.07,[1.12*g,.92*g,.64*g],1)
        }
      }else if(can){
        // Canary Wharf base: cool-white corporate lobby panes and tall
        // vertical slits, clearly cooler than the amber dock warehouses.
        const F=frame(-.02)
        const ground=panes.filter(p=>p.y1<=3.3)
        if(ground.length)for(const p of ground){
          const rng=random((seed^Math.round(p.x0*137))>>>0)
          const r=rng()
          const k=r<.24?.50+rng()*.16:1.0+rng()*.3
          quad(acc,F,p.x0+.04,p.x1-.04,baseY+p.y0+.04,baseY+p.y1-.03,.06,
            [.86*k,.95*k,1.10*k],2)
        }
        // No kit ground panes on this variant: one cool service-bay panel.
        if(!ground.length&&(seed&3)!==0){
          const k=1.05
          quad(acc,F,-2.1,2.1,baseY+.85,baseY+3.0,.06,[.86*k,.95*k,1.10*k],2)
        }
        const rng=random((seed^0x5f3759df)>>>0)
        const slits=[[-(w/2-.85),6.2,4.15],[w/2-.85,6.2,4.15]]
        if(rng()<.82)slits.push([-w*.27,2.6,4.7])
        if(rng()<.82)slits.push([w*.27,2.6,4.7])
        for(let k=0;k<slits.length;k++){
          const [u,h,y0]=slits[k],g=.6+rng()*.3
          quad(acc,F,u-.19,u+.19,baseY+y0,baseY+y0+h,.06,[.88*g,.96*g,1.10*g],1)
        }
      }else{
        // City of London: calm cool-white ground-floor office lobby panes
        // on the glass office kit, reusing the existing ground-floor glass
        // rows only (no upper wall glow, no new fixture or material).
        const F=frame(-.02)
        const ground=panes.filter(p=>p.y1<=3.3)
        for(const p of ground){
          const rng=random((seed^Math.round(p.x0*149))>>>0)
          if(rng()<.72){
            const k=.54+rng()*.24
            quad(acc,F,p.x0+.05,p.x1-.05,baseY+p.y0+.05,baseY+p.y1-.04,.06,
              [.78*k,.90*k,1.10*k],2)
          }
        }
      }
    }
  }
  return lods.map(a=>a.geometry())
}
