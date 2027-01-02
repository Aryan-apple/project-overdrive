// London shopfront glow kit (assets/london/v005, original work) at runtime.
// Pieces from the existing v005 GLBs are merged per chunk into two draws:
//   opaque (interiors + signs atlases and flat vertex-colour frames, selected
//   by a per-vertex page id) and spill (additive pavement card).
// Placement is deterministic and reads the real block list (terrace bays) so
// it lines up with the LDN1 facades. Nothing is invented here: every mesh and
// texture is a v005 piece. London path only; Passo Sera never loads this.
import * as T from 'three'
import {common} from './light.js'
import {heading,roadPoint,altitude,random} from './route.js'
import {activeBuildings} from './london-buildings.js'
import {districtFixtures} from './london-districts.js'

let active=null
export function activeShops(){return active}

export async function loadLondonShops(base){
  const res=await fetch(base+'shop-kit.json')
  if(!res.ok)throw new Error('shop kit HTTP '+res.status)
  const kit=await res.json()
  const loader=new T.TextureLoader()
  const textures={}
  for(const [k,p] of Object.entries(kit.textures)){
    const t=await loader.loadAsync(base+p)
    // glTF UV origin is top-left; the shaders sample raw display-referred
    // values like the v001 atlases (no colour-space conversion).
    t.flipY=false
    t.wrapS=t.wrapT=T.ClampToEdgeWrapping
    t.colorSpace=T.NoColorSpace
    t.anisotropy=4
    textures[k]=t
  }
  for(const p of Object.values(kit.pieces)){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
    for(const lod of Object.values(p.lods))for(const m of lod.meshes)for(let i=0;i<m.pos.length;i+=3)for(let k=0;k<3;k++){
      const v=m.pos[i+k];if(v<min[k])min[k]=v;if(v>max[k])max[k]=v
    }
    p.bounds={min,max}
  }
  active={kit,textures}
  return active
}

const shopVertex=`
attribute vec3 color;
attribute float aEmit;
attribute float aPage;
varying vec3 P,N,vCol;
varying vec2 vUv;
varying float vEmit,vPage;
void main(){
  P=position;N=normal;vCol=color;vEmit=aEmit;vPage=aPage;vUv=uv;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`

const shopFragment=`
uniform sampler2D shopInteriors,shopSigns;
uniform float lampsOn,shopGain;
varying vec3 P,N,vCol;
varying vec2 vUv;
varying float vEmit,vPage;
void main(){
  vec3 n=normalize(N),view=normalize(eyePos-P);
  if(dot(n,view)<0.)n=-n;
  // Page 0 = interiors atlas, 1 = signs atlas, 3 = flat vertex colour.
  vec3 base=vCol;
  if(vPage<.5)base=texture2D(shopInteriors,vUv).rgb*vCol;
  else if(vPage<1.5)base=texture2D(shopSigns,vUv).rgb*vCol;
  float dayK=smoothstep(1.5,1.9,londonMode);
  // Midday: interior art becomes an unlit room behind glass, not a glowing shop.
  if(vPage<.5)base*=mix(1.,.26,dayK);
  vec3 c=base*(ambientLight(n,P)*1.15+.15+.10*max(0.,dot(n,sun))*surfaceLight(P,n));
  float dayEm=1.-.985*dayK;
  c+=base*vEmit*shopGain*(.86+.14*lampsOn)*dayEm;
  gl_FragColor=vec4(aerial(c,P),1.);
}`

const spillVertex=`
attribute vec3 color;
varying vec2 vUv;
varying vec3 vCol;
void main(){
  vUv=uv;vCol=color;
  vec3 eyeRelative=mat3(viewMatrix)*(position-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`
const spillFragment=`
uniform sampler2D shopMap;
uniform float lampsOn,shopGain,londonMode;
varying vec2 vUv;
varying vec3 vCol;
void main(){
  vec4 t=texture2D(shopMap,vUv);
  float l=max(t.r,max(t.g,t.b));
  float side=smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x);
  float reach=1.-smoothstep(.15,1.,vUv.y);
  float d=length((vUv-.5)*vec2(1.7,1.2));
  float pool=exp(-d*d*3.1);
  float dayCut=1.-.985*smoothstep(1.5,1.9,londonMode);
  // The original spill map is warm orange; district cool cards (City/Canary)
  // take its pool shape and tint it cool white instead of re-tinting orange.
  vec3 tint=vCol.b>vCol.r*1.25?vec3(l)*vCol:t.rgb*vCol;
  vec3 c=tint*l*side*pool*reach*.8*shopGain*(.55+.45*lampsOn)*dayCut;
  gl_FragColor=vec4(c,1.);
}`

const haloVertex=`
attribute vec2 corner;
attribute float size;
attribute vec3 tint;
uniform float rainCloud;
varying vec2 vC;
varying vec3 vT;
varying float vFade;
void main(){
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 wp=position+(right*corner.x+up*corner.y)*size;
  float dist=length(position-cameraPosition);
  vFade=exp(-dist*(.00082+rainCloud*.0042));
  vC=corner;vT=tint;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const haloFragment=`
uniform float londonMode;
varying vec2 vC;
varying vec3 vT;
varying float vFade;
void main(){
  float d=length(vC);
  if(d>1.)discard;
  float edge=smoothstep(1.,.5,d);
  float core=exp(-d*d*22.);
  float halo=(exp(-d*d*4.2)*.42+.10*exp(-d*d*1.3))*edge;
  float dayCut=1.-.985*smoothstep(1.5,1.9,londonMode);
  gl_FragColor=vec4(vT*(core*1.45+halo)*vFade*dayCut,1.);
}`

export function shopMaterials(u){
  const opaque=new T.ShaderMaterial({
    vertexShader:common+shopVertex,fragmentShader:common+shopFragment,
    uniforms:{...u,londonMode:u.londonMode??{value:0},shopInteriors:{value:active.textures.interiors},shopSigns:{value:active.textures.signs},shopGain:{value:1}},
    side:T.DoubleSide,
  })
  opaque.userData.own=false
  const spill=new T.ShaderMaterial({
    vertexShader:spillVertex,fragmentShader:spillFragment,
    uniforms:{...u,londonMode:u.londonMode??{value:0},shopMap:{value:active.textures.spill},shopGain:{value:1}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  })
  spill.userData.own=false
  const halo=new T.ShaderMaterial({
    vertexShader:haloVertex,fragmentShader:haloFragment,
    uniforms:{...u,londonMode:u.londonMode??{value:0}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  })
  halo.userData.own=false
  return {opaque,spill,halo}
}

class Acc{
  constructor(){this.pos=[];this.nor=[];this.uv=[];this.col=[];this.emit=[];this.page=[];this.idx=[];this.count=0}
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('aEmit',new T.Float32BufferAttribute(this.emit,1))
    g.setAttribute('aPage',new T.Float32BufferAttribute(this.page,1))
    g.setIndex(this.idx)
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

// Placements for one chunk: {piece, st, y0, zoff, sx, sy, tint}
// st = station d, y0 = height above pavement top where the piece's lowest
// vertex sits, zoff = metres proud of the facade plane.
function planChunk(blocks,kit){
  const out=[]
  const add=(b,piece,st,y0,zoff,sx=1,sy=1)=>{
    if(kit.pieces[piece])out.push({b,piece,st,y0,zoff,sx,sy})
  }
  for(const b of blocks){
    if(!(Number.isFinite(b.d0)&&Number.isFinite(b.d1)&&Number.isFinite(b.front)&&Number.isFinite(b.depth)))continue
    const side=b.side||1,w=b.d1-b.d0,dc=(b.d0+b.d1)/2
    if(b.kind==='half_light'){
      // The Half Light pub front now carries the authored v001 hero maps, so
      // only the warm pavement spill from the v005 kit stays here.
      add(b,'spill',dc,.014,.20,1.65,1)
      continue
    }
    if(b.kind!=='terrace')continue
    const bays=Math.max(3,Math.round(w/3.486)),bayW=w/bays
    const seedBase=(Math.round(b.d0*17)*7919+Math.round(b.d1*3)*131+(side>0?7:0))>>>0
    const baseY=altitude(dc)+.12
    for(let j=0;j<bays;j++){
      const st=b.d0+(j+.5)*bayW
      const rng=random((seedBase+j*2654435761)>>>0)
      if(j%3===1){
        // Door bay: single lantern or double glazed door from v005.
        const piece=rng()<.55?'door_single':'door_double'
        const p=kit.pieces[piece],bw=p.bounds.max[0]-p.bounds.min[0]
        const sx=Math.min(1,(bayW-.28)/bw)
        add(b,piece,st,0,.10,sx,1)
        if(rng()<.62){
          const sp=kit.pieces.spill,sw=(sp.bounds.max[0]-sp.bounds.min[0])*sx
          add(b,'spill',st,.014,.16,Math.min(.9,(bayW-.35)/sw),1)
        }
        continue
      }
      const roll=rng()
      if(roll<.80){
        // Lit shop bay: interior behind glass, fascia sign, optional awning.
        const types=['bar','cafe','takeaway','newsagent']
        const type=types[Math.floor(rng()*types.length)%types.length]
        const p=kit.pieces['interior_'+type],pw=p.bounds.max[0]-p.bounds.min[0]
        const sx=Math.min(1.06,(bayW-.55)/pw)
        add(b,'interior_'+type,st,.62,.13,sx,1)
        if(rng()<.68){
          const sign=type==='bar'?'sign_copper':type==='cafe'?'sign_red':type==='newsagent'?'sign_cyan':(rng()<.55?'sign_red':'sign_copper')
          const sp=kit.pieces[sign],sw=sp.bounds.max[0]-sp.bounds.min[0]
          add(b,sign,st,2.86,.17,Math.min(.94,(bayW-.5)/sw),1)
        }
        if(rng()<.30){
          const ar=rng(),aw=rng()<.42?'awning_oxblood':ar<.8?'awning_green':'awning_slate'
          add(b,aw,st,2.34,.32,Math.min(.95,(bayW-.25)/2.4),1)
        }
        const sp=kit.pieces.spill,sw=(sp.bounds.max[0]-sp.bounds.min[0])*sx
        add(b,'spill',st,.014,.14,Math.min(1.05,(bayW-.3)/sw),1)
      }else if(roll<.90){
        // Dark closed bay: only a dim door with spill.
        add(b,'door_single',st,0,.10,Math.min(1,(bayW-.3)/1.44),1)
      }
      // Remaining bays stay dark: the real terrace glazing shows through.
    }
  }
  return out
}

// v007 South Bank ground floors (chunks 15-20): v005 shop bays on the
// mansion and stucco frontage where retail fits; where it does not, an
// entrance bay with a v005 glazed door, a canopy porch, and a warm spill so
// the pavement has a reason to exist.
function planV007(blocks,kit,chunk){
  const out=[]
  const add=(b,piece,st,y0,zoff,sx=1,sy=1)=>{
    if(kit.pieces[piece])out.push({b,piece,st,y0,zoff,sx,sy})
  }
  for(const b of blocks){
    if(!(chunk>=15&&chunk<=20))continue
    const name=b.asset||''
    if(!/^(mansion_block|stucco_bay)/.test(name))continue
    const side=b.side||1,w=b.d1-b.d0
    const bays=/^mansion_block/.test(name)?7:4,bayW=w/bays
    const seedBase=(Math.round(b.d0*17)*7919+Math.round(b.d1*3)*131+(side>0?7:0))>>>0
    for(let j=0;j<bays;j++){
      const st=b.d0+(j+.5)*bayW
      const rng=random((seedBase+j*2654435761)>>>0)
      if(j%4===3){
        // Entrance bay: door in front of a v005 interior card, canopy porch, spill.
        const piece=rng()<.5?'door_double':'door_single'
        const p=kit.pieces[piece],bw=p.bounds.max[0]-p.bounds.min[0]
        add(b,piece,st,0,.17,Math.min(1,(bayW-.3)/bw),1)
        if(rng()<.75)add(b,'awning_oxblood',st,2.30,.30,Math.min(.9,(bayW-.2)/2.4),1)
        add(b,'spill',st,.014,.16,Math.min(.85,(bayW-.4)/3.2),1)
        const types=['bar','cafe','takeaway','newsagent']
        const type=types[Math.floor(rng()*types.length)%types.length]
        const ip=kit.pieces['interior_'+type],iw=ip.bounds.max[0]-ip.bounds.min[0]
        add(b,'interior_'+type,st,.62,.03,Math.min(1,(bayW-.5)/iw),1)
        continue
      }
      const roll=rng()
      if(roll<.58){
        const types=['bar','cafe','takeaway','newsagent']
        const type=types[Math.floor(rng()*types.length)%types.length]
        const p=kit.pieces['interior_'+type],pw=p.bounds.max[0]-p.bounds.min[0]
        add(b,'interior_'+type,st,.62,.13,Math.min(1.02,(bayW-.5)/pw),1)
        if(rng()<.66){
          const sign=type==='bar'?'sign_copper':type==='cafe'?'sign_red':type==='newsagent'?'sign_cyan':(rng()<.55?'sign_red':'sign_copper')
          const sp=kit.pieces[sign],sw=sp.bounds.max[0]-sp.bounds.min[0]
          add(b,sign,st,2.80,.17,Math.min(.92,(bayW-.45)/sw),1)
        }
        if(rng()<.28){
          const ar=rng(),aw=rng()<.42?'awning_oxblood':ar<.8?'awning_green':'awning_slate'
          add(b,aw,st,2.30,.32,Math.min(.92,(bayW-.25)/2.4),1)
        }
        add(b,'spill',st,.014,.14,Math.min(1.0,(bayW-.3)/3.2),1)
      }else if(roll<.80){
        // Lit doorway without retail: door in front of a v005 interior card.
        const piece=rng()<.45?'door_double':'door_single'
        const p=kit.pieces[piece],bw=p.bounds.max[0]-p.bounds.min[0]
        add(b,piece,st,0,.17,Math.min(1,(bayW-.3)/bw),1)
        if(rng()<.7)add(b,'spill',st,.014,.16,Math.min(.8,(bayW-.4)/3.2),1)
        const types=['bar','cafe','takeaway','newsagent']
        const type=types[Math.floor(rng()*types.length)%types.length]
        const ip=kit.pieces['interior_'+type],iw=ip.bounds.max[0]-ip.bounds.min[0]
        add(b,'interior_'+type,st,.62,.03,Math.min(1,(bayW-.5)/iw),1)
      }
      // Remaining bays stay dark: the real kit glazing shows through.
    }
  }
  return out
}

export function buildChunkShops(blocks,chunk){
  const kit=active.kit
  const plan=planChunk(blocks,kit)
  const kb=activeBuildings()?.byChunk?.[chunk]
  if(kb?.length)plan.push(...planV007(kb,kit,chunk))
  const lods=[0,1].map(()=>({opaque:new Acc(),spill:new Acc()}))
  for(const pl of plan){
    const piece=kit.pieces[pl.piece],b=pl.b
    const bside=b.side||1,a=heading(pl.st),dc=(b.d0+b.d1)/2
    const baseY=altitude(dc)+.12
    // Local +X reads left-to-right from the road, local +Z points at the road.
    const ex=[-bside*Math.sin(a),0,bside*Math.cos(a)]
    const ez=[-bside*Math.cos(a),0,-bside*Math.sin(a)]
    const o=roadPoint(pl.st,bside*(b.front-pl.zoff),0)
    const oy=baseY+pl.y0-piece.bounds.min[1]*pl.sy
    for(let lod=0;lod<2;lod++){
      const L=piece.lods[lod]||piece.lods[Math.min(...Object.keys(piece.lods).map(Number))]
      for(const m of L.meshes){
        const mat=kit.materials[m.mat]
        const page=mat.page==='interiors'?0:mat.page==='signs'?1:mat.page==='spill'?2:3
        const acc=lods[lod][page===2?'spill':'opaque']
        const base=acc.count
        const r=mat.base[0],g=mat.base[1],bl=mat.base[2]
        // Glazed door panes are small bright accents, not white lightboxes.
        const emit=mat.page?mat.strength:(mat.emissive?(/Door(Warm|Cream)Glass/.test(m.mat)?1.0:mat.strength):0)
        for(let i=0;i<m.pos.length;i+=3){
          const px=m.pos[i]*pl.sx,py=(m.pos[i+1]-piece.bounds.min[1])*pl.sy,pz=m.pos[i+2]
          acc.pos.push(o.x+ex[0]*px+ez[0]*pz,oy+py,o.z+ex[2]*px+ez[2]*pz)
          const nx=m.nrm[i]*pl.sx/(pl.sx||1),ny=m.nrm[i+1],nz=m.nrm[i+2]*pl.sx
          const l=Math.hypot(nx,ny,nz)||1
          const wx=(ex[0]*nx+ez[0]*nz)/l,wy=ny/l,wz=(ex[2]*nx+ez[2]*nz)/l
          acc.nor.push(wx,wy,wz)
          acc.uv.push(m.uv[(i/3)*2],m.uv[(i/3)*2+1])
          acc.col.push(page===2?1.25:r,page===2?1.:g,page===2?.82:bl)
          acc.emit.push(emit)
          acc.page.push(page)
        }
        for(const id of m.idx)acc.idx.push(base+id)
        acc.count+=m.pos.length/3
      }
    }
  }
  // Thin warm pavement spill under each v007 district wall lamp, merged into
  // the same v005 spill card draw (no extra material or texture).
  if(chunk>=15){
    const fx=districtFixtures().filter(f=>f.chunk===chunk)
    for(let lod=0;lod<2;lod++){
      const acc=lods[lod].spill
      for(const f of fx){
        const side=f.side||1,a=heading(f.st),lat=side*(f.front-.25)
        const ex=[-side*Math.sin(a),0,side*Math.cos(a)]
        const ez=[-side*Math.cos(a),0,-side*Math.sin(a)]
        const o=roadPoint(f.st,lat,0)
        const y=f.baseY+.016
        const w=Math.min(3.0,f.w-.8),dep=Math.min(4.4,Math.max(2.0,f.front-4.55))
        const b=acc.count
        const corner=[[-w/2,0,0,0],[w/2,0,1,0],[w/2,dep,1,1],[-w/2,dep,0,1]]
        // District lamp spill colour: cool white for City/Canary, quiet cream
        // for Mayfair, existing warm tint everywhere else (no new texture).
        const tint=f.group==='city'?[.78,1.0,1.24]:f.group==='canary'?[.84,1.02,1.18]:f.group==='mayfair'?[1.22,1.02,.86]:[1.25,1.,.82]
        for(const [lx,lz,u,v] of corner){
          acc.pos.push(o.x+ex[0]*lx+ez[0]*lz,y,o.z+ex[2]*lx+ez[2]*lz)
          acc.nor.push(0,1,0)
          acc.uv.push(u,v)
          acc.col.push(tint[0],tint[1],tint[2])
          acc.emit.push(0)
          acc.page.push(2)
        }
        acc.idx.push(b,b+1,b+2,b,b+2,b+3)
        acc.count+=4
      }
    }
  }
  return lods.map(L=>{
    const o={}
    for(const [k,acc] of Object.entries(L)){const g=acc.geometry();if(g)o[k]=g}
    return o
  })
}

// Bright lamp heads: one additive billboard mesh for every manifest lamp and
// Half Light fixture (real light sources only, no invented positions).
export function buildLondonHalos(manifest,extras){
  const pos=[],corner=[],size=[],tint=[],idx=[]
  const push=(p,s,c,power)=>{
    const i=pos.length/3
    pos.push(p[0],p[1],p[2],p[0],p[1],p[2],p[0],p[1],p[2],p[0],p[1],p[2])
    corner.push(-1,-1, 1,-1, 1,1, -1,1)
    for(let k=0;k<4;k++){size.push(s);tint.push(c[0]/255*power,c[1]/255*power,c[2]/255*power)}
    idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  for(const lamp of manifest?.lampPools?.lamps||[]){
    const p=lamp.worldPoint||lamp.pos
    if(!p)continue
    push(p,lamp.kind==='modern'?.95:1.05,lamp.poolColour||[255,196,120],lamp.kind==='modern'?1.0:1.2)
  }
  for(const f of manifest?.fixtures||[]){
    if(!f.pos)continue
    const r=(f.strength||1)
    push(f.pos,f.kind==='warm wall'?.52+f.radius*.045:.5,f.colour||[255,214,170],.3+.1*r)
  }
  // v007 district wall lamps: small warm wall halos (no new art, same mesh).
  for(const f of extras||[]){
    if(!f.pos)continue
    const r=(f.strength||1)
    push(f.pos,.34+f.radius*.024,f.colour||[255,200,136],.24+.09*r)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('corner',new T.Float32BufferAttribute(corner,2))
  g.setAttribute('size',new T.Float32BufferAttribute(size,1))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}
