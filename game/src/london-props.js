// London street kit v004 (assets/london/v004, original work) at runtime:
// parked cars, trees, railings, fence modules, benches, window sills, cornice
// spans and chimney stacks. Every mesh comes from the existing v004 GLBs; the
// importer (tools/strada/import-london-v004.mjs) flattens their flat Principled
// materials into per-vertex colour. Placement is deterministic and follows
// docs/pipeline/LONDON_V004_ASSETS_PLACEMENT_PLAN.md on the real pack blocks:
//   sills / cornices / chimneys on every street terrace (chunks 0-13, d 0-1120),
//   cars 3 per chunk on chunks 0-6 (d 0-560, 2 per chunk beyond),
//   fence modules on the yard gap at d 467-492 (chunk 5),
//   trees, railings and benches on the park-facing side (chunks 8-9, 640-800).
// v012 carries the kit over the v007 blocks (chunks 15-41): sills under every
// detected upper window pane of the stucco/mansion assets, cornices on every
// block roofline, two chimneys per residential roof, and parked cars per the
// plan table (chunks 15-41, chunk 26 tunnel portal stays clear).
// One merged vertex-colour draw per chunk LOD. London path only; Passo Sera
// never loads this file and the four LDN1 family draws are untouched.
import * as T from 'three'
import {common} from './light.js'
import {lampCode} from './london-surface.js'
import {heading,roadPoint,altitude} from './route.js'
import {activeBuildings} from './london-buildings.js'
import {v7Panes} from './london-districts.js'

let active=null
export function activeProps(){return active}

export async function loadLondonProps(base){
  const res=await fetch(base+'props-kit.json')
  if(!res.ok)throw new Error('props kit HTTP '+res.status)
  const kit=await res.json()
  for(const p of Object.values(kit.pieces)){
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
    for(const lod of Object.values(p.lods))for(const m of lod.meshes)for(let i=0;i<m.pos.length;i+=3)for(let k=0;k<3;k++){
      const v=m.pos[i+k];if(v<min[k])min[k]=v;if(v>max[k])max[k]=v
    }
    p.bounds={min,max}
  }
  active={kit}
  return active
}

const propVertex=`
attribute vec3 color;
attribute float aGloss;
varying vec3 P,N,vCol;
varying float vGloss;
void main(){
  P=position;N=normal;vCol=color;vGloss=aGloss;
  vec3 eyeRelative=mat3(viewMatrix)*(P-cameraPosition);
  gl_Position=projectionMatrix*vec4(eyeRelative,1.);
}`
const propDecl=`
uniform float lampsOn;
varying vec3 P,N,vCol;
varying float vGloss;
`
const propFragment=`
void main(){
  vec3 n=normalize(N),view=normalize(eyePos-P);
  if(dot(n,view)<0.)n=-n;
  vec3 local=pools(n);
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  vec3 c=vCol*(ambientLight(n,P)+(nl+.12)*sh*keyLight+bounce*.05);
  // Glossy car paint takes less diffuse pool light and more wet sheen.
  c+=vCol*local*mix(1.35,1.02,vGloss);
  float fres=pow(1.-sat(dot(n,view)),3.);
  vec3 sunSpec=keyLight*(pow(max(0.,dot(normalize(view+sun),n)),mix(48.,140.,vGloss))*sh*mix(.3,1.5,vGloss));
  c+=local*fres*(.12+.52*vGloss)+sunSpec;
  gl_FragColor=vec4(aerial(c,P),1.);
}`

export function propMaterials(u){
  const m=new T.ShaderMaterial({
    vertexShader:common+propVertex,
    fragmentShader:common+propDecl+lampCode+propFragment,
    uniforms:{...u,londonMode:u.londonMode??{value:0}},
    side:T.DoubleSide,
  })
  m.name='London v004 street props'
  m.userData.own=false
  return m
}

class Acc{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.gloss=[];this.idx=[];this.count=0}
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('aGloss',new T.Float32BufferAttribute(this.gloss,1))
    g.setIndex(this.idx)
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

// World frame for a street-facing piece: ex = left-to-right seen from the
// road, ez = toward the road (same convention as the v005 shop kit).
function facadeFrame(st,side,front,zoff){
  const a=heading(st)
  const ex=[-side*Math.sin(a),0,side*Math.cos(a)]
  const ez=[-side*Math.cos(a),0,-side*Math.sin(a)]
  const o=roadPoint(st,side*(front-zoff),0)
  return {o,ex,ez}
}

// Placement plan entry: {piece, lod level added by caller, o, ex, ez, y0, sx, sy, sz}
function planChunk(blocks,chunk,kit){
  const out=[]
  const P=(piece,st,side,lat,ex,ez,y0,sx=1,sy=1,sz=1)=>{
    if(!kit.pieces[piece])return
    out.push({piece,o:roadPoint(st,lat,0),ex,ez,y0,sx,sy,sz})
  }
  const street=(st,side,front,zoff)=>{const f=facadeFrame(st,side,front,zoff);return [f.o,f.ex,f.ez]}
  // --- Terraces: sills, cornices, chimneys -------------------------------
  for(const b of blocks){
    if(!(Number.isFinite(b.d0)&&Number.isFinite(b.d1)&&Number.isFinite(b.front)&&Number.isFinite(b.depth)))continue
    if(b.kind!=='terrace')continue
    const side=b.side||1,w=b.d1-b.d0,dc=(b.d0+b.d1)/2
    const baseY=altitude(dc)+.12
    const bays=Math.max(3,Math.round(w/3.486)),bayW=w/bays
    // Upper storeys on the terrace front: window rows at v 4.14-5.65 and
    // 7.14-8.65; centre bays 2 and 4 carry the first-floor window only.
    const at=(f,y)=>({x:f.o.x,y,z:f.o.z})
    for(let j=0;j<bays;j++){
      const st=dc-bays*bayW/2+(j+.5)*bayW
      const f=facadeFrame(st,side,b.front,-.06)
      const sx=Math.min(1,2.34/2.4)
      out.push({piece:'sill',o:at(f,baseY),ex:f.ex,ez:f.ez,y0:3.80,sx,sy:1,sz:1})
      if(j!==2&&j!==4)out.push({piece:'sill',o:at(f,baseY),ex:f.ex,ez:f.ez,y0:6.80,sx,sy:1,sz:1})
    }
    // Cornice band under the parapet: one module per ~3.08 m of frontage.
    const H=b.H||11.92
    const nMod=Math.max(1,Math.round(w/3.08)),step=w/nMod
    for(let k=0;k<nMod;k++){
      const st=b.d0+(k+.5)*step
      const f=facadeFrame(st,side,b.front,.06)
      out.push({piece:'cornice',o:at(f,baseY),ex:f.ex,ez:f.ez,y0:H-1.05,sx:step/3.08,sy:1,sz:1})
    }
    // Two chimney stacks per terrace roof, 2.2 m behind the facade line.
    for(const du of [-w/4,w/4]){
      const st=dc+du,f=facadeFrame(st,side,b.front,-2.2)
      out.push({piece:'chimney',o:at(f,baseY),ex:f.ex,ez:f.ez,y0:H-.05,sx:1,sy:1,sz:1})
    }
  }
  // --- v007 kit blocks (chunks 15-41): sills, cornices, chimneys ----------
  // Same v004 pieces on the real kit frontage. Sills follow the detected
  // front glass panes of each residential asset (every upper bay row),
  // cornices run under the roofline of every block, chimneys sit on the
  // roofs of the stucco and mansion terraces.
  const ab=activeBuildings()
  const kb=ab?.byChunk?.[chunk]
  if(kb?.length){
    for(const b of kb){
      if(!(Number.isFinite(b.d0)&&Number.isFinite(b.d1)&&Number.isFinite(b.front)))continue
      const side=b.side||1,w=b.d1-b.d0,dc=(b.d0+b.d1)/2,a=b.asset||''
      const baseY=altitude(dc)+.12
      const H=b.H||ab.kit?.assets?.[a]?.H||10
      const res=/^(stucco_bay|mansion_block)/.test(a)
      if(res){
        for(const p of v7Panes(ab.kit,a,3.4)){
          const st=dc+(p.x0+p.x1)/2,f=facadeFrame(st,side,b.front,-.05)
          const sx=Math.min(1.25,Math.max(.42,((p.x1-p.x0)+.26)/2.4))
          out.push({piece:'sill',o:{x:f.o.x,y:baseY,z:f.o.z},ex:f.ex,ez:f.ez,y0:p.y0-.28,sx,sy:1,sz:1})
        }
      }
      const nMod=Math.max(1,Math.round(w/3.08)),step=w/nMod
      for(let k=0;k<nMod;k++){
        const st=b.d0+(k+.5)*step,f=facadeFrame(st,side,b.front,.06)
        out.push({piece:'cornice',o:{x:f.o.x,y:baseY,z:f.o.z},ex:f.ex,ez:f.ez,y0:H-1.05,sx:step/3.08,sy:1,sz:1})
      }
      if(res)for(const du of [-w/4,w/4]){
        const f=facadeFrame(dc+du,side,b.front,-1.8)
        out.push({piece:'chimney',o:{x:f.o.x,y:baseY,z:f.o.z},ex:f.ex,ez:f.ez,y0:H-.55,sx:1,sy:1,sz:1})
      }
      // Mayfair edge: black v004 iron railing run along the kerbside of the
      // mansion/stucco rows (same piece as the park edge, no new asset).
      if(b.district==='city'&&/^(mansion_block|stucco_bay)/.test(a)&&kit.pieces.railing){
        const span=w-3.2
        if(span>3.3){
          const nR=Math.floor(span/3.143),pad=(span-nR*3.143)/2
          for(let k=0;k<nR;k++){
            const st=b.d0+1.6+pad+(k+.5)*3.143
            const ah=heading(st),o=roadPoint(st,side*6.42,0)
            const ex=[-side*Math.sin(ah),0,side*Math.cos(ah)],ez=[-side*Math.cos(ah),0,-side*Math.sin(ah)]
            out.push({piece:'railing',o:{x:o.x,y:altitude(st)+.12,z:o.z},ex,ez,y0:0,sx:1,sy:1,sz:1,mayfairRail:true})
          }
        }
      }
    }
  }
  // --- Parked cars ---------------------------------------------------------
  // Per-chunk counts from the placement plan table (chunks 0-41); chunk 26
  // is the tunnel portal and stays clear. Total 105 of the planned 107 (the
  // tunnel pair is the fixed story gap).
  const carCounts=[3,3,3,3,3,3,3,2,2,2,2,2,2,2,3, 3,3,3,3,3,3,2,2,2,2,2,0,2,3,3,3,3,2,2,2,3,3,3,3,3,3,1]
  const nCars=chunk<carCounts.length?carCounts[chunk]:0
  if(nCars){
    const start=chunk*80,major=chunk%2===0?-1:1
    const offs=nCars===3?[20,42,64]:nCars===2?[26,58]:[10]
    const bays=kb?.length?kb:blocks
    const tones=['car_a','car_b','car_c']
    for(let k=0;k<nCars;k++){
      const side=k%2===0?major:-major
      let st=start+offs[k]
      // Keep the bay on a frontage: shift clear of the mews/junction gaps.
      for(const shift of [0,8,-8,16,-16,24,-24]){
        const s=st+shift
        if(bays.some(b=>Number.isFinite(b.d0)&&b.kind!=='half_light'&&(b.side||1)===side&&s>=b.d0+4&&s<=b.d1-4)){st=s;break}
      }
      const piece=tones[(chunk*3+k)%3]
      if(!kit.pieces[piece])continue
      const a=heading(st)
      // Left side faces +d, right side faces -d (two-way traffic).
      const h=side<0?a+Math.PI:a
      const ex=[Math.cos(h),0,-Math.sin(h)],ez=[Math.sin(h),0,Math.cos(h)]
      const o=roadPoint(st,side*3.2,0)
      out.push({piece,o:{x:o.x,y:o.y,z:o.z},ex,ez,y0:.03,sx:1,sy:1,sz:1})
    }
  }
  // --- Yard fence modules (chunk 5, right-hand gap d 466-492) --------------
  let fences=0
  if(chunk===5)fences=8
  else if(chunk>=28&&chunk<=31||chunk===35||chunk===36)fences=8
  if(fences){
    const side=chunk===5?1:(chunk%2===0?-1:1),a=heading(chunk*80+10)
    const ex=[-side*Math.sin(a),0,side*Math.cos(a)],ez=[-side*Math.cos(a),0,-side*Math.sin(a)]
    const d0=chunk===5?466.6:chunk*80+18
    const front=chunk===5?9.3:9.2
    for(let k=0;k<fences;k++){
      const st=d0+(k+.5)*3.14,o=roadPoint(st,side*front,0)
      out.push({piece:'fence',o:{x:o.x,y:altitude(st)+.12,z:o.z},ex,ez,y0:0,sx:1,sy:1,sz:1})
    }
  }
  // --- Park-facing side: trees, railings, benches (chunks 8-9) -------------
  if(chunk===8||chunk===9){
    const side=-1,start=chunk*80
    const a0=heading(start+40),ex=[-side*Math.sin(a0),0,side*Math.cos(a0)],ez=[-side*Math.cos(a0),0,-side*Math.sin(a0)]
    const bank=6
    for(let k=0;k<bank;k++){
      const st=start+[12,25,38,51,64,77][k],o=roadPoint(st,side*6.5,0)
      out.push({piece:k%2?'tree_b':'tree_a',o:{x:o.x,y:altitude(st)+.12,z:o.z},ex,ez,y0:0,sx:1,sy:1,sz:1})
    }
    const railStart=chunk===8?642.2:726.0
    for(let k=0;k<27;k++){
      const st=railStart+(k+.5)*3.143,o=roadPoint(st,side*4.55,0)
      out.push({piece:'railing',o:{x:o.x,y:altitude(st)+.12,z:o.z},ex,ez,y0:0,sx:1,sy:1,sz:1})
    }
    for(const off of [19.5,57.5]){
      const st=start+off,o=roadPoint(st,side*7.6,0)
      out.push({piece:'bench',o:{x:o.x,y:altitude(st)+.12,z:o.z},ex,ez,y0:0,sx:1,sy:1,sz:1})
    }
  }
  return out
}

// v004 cars are flat-painted boxes; runtime re-tint to dark London car paint
// (no new art) and mark paint/glass glossy so lamps give wet highlights.
const CAR_TINT={
  M_LDN_CarCharcoal:[.105,.12,.14], M_LDN_CarGrey:[.19,.205,.22], M_LDN_CarOxblood:[.225,.062,.068],
  M_LDN_Glass:[.032,.046,.06], M_LDN_Iron:[.065,.07,.08], M_LDN_IronEdge:[.075,.08,.09],
  M_LDN_Oxblood:[.40,.07,.065], M_LDN_Rubber:[.055,.06,.065],
}
const CAR_GLOSS={M_LDN_Glass:1, M_LDN_CarCharcoal:1, M_LDN_CarGrey:1, M_LDN_CarOxblood:1, M_LDN_Oxblood:.8, M_LDN_LampWarm:.35, M_LDN_Iron:.35, M_LDN_IronEdge:.35, M_LDN_Rubber:.08}
// Mayfair edge kerb railings: same v004 railing piece, re-tinted to black
// wrought iron instead of the pale default steel.
const RAIL_TINT={M_LDN_Iron:[.052,.057,.068],M_LDN_IronEdge:[.078,.084,.096]}
const RAIL_GLOSS={M_LDN_Iron:.35,M_LDN_IronEdge:.35}
// Deterministic placement plan for tests and tools (active kit required).
export function planPropsChunk(blocks,chunk,kit=active?.kit){
  if(!kit?.pieces)return []
  return planChunk(blocks,chunk,kit)
}
export function buildChunkProps(blocks,chunk){
  if(!active)return [null,null]
  const kit=active.kit,plan=planChunk(blocks,chunk,kit)
  if(!plan.length)return [null,null]
  const lods=[new Acc(),new Acc()]
  for(const pl of plan){
    const piece=kit.pieces[pl.piece]
    const car=/^car_/.test(pl.piece),rail=!!pl.mayfairRail
    for(let lod=0;lod<2;lod++){
      const L=piece.lods[lod]||piece.lods[Math.min(...Object.keys(piece.lods).map(Number))]
      const acc=lods[lod]
      for(const m of L.meshes){
        const mat=kit.materials[m.mat]||{base:[1,1,1]}
        const col=rail&&RAIL_TINT[m.mat]?RAIL_TINT[m.mat]:(car&&CAR_TINT[m.mat]?CAR_TINT[m.mat]:mat.base)
        const gloss=rail?(RAIL_GLOSS[m.mat]??.35):(car?(CAR_GLOSS[m.mat]??.35):0)
        const base=acc.count
        for(let i=0;i<m.pos.length;i+=3){
          const px=m.pos[i]*pl.sx,py=(m.pos[i+1]-piece.bounds.min[1])*pl.sy+pl.y0,pz=m.pos[i+2]*pl.sz
          acc.pos.push(pl.o.x+pl.ex[0]*px+pl.ez[0]*pz,pl.o.y+py,pl.o.z+pl.ex[2]*px+pl.ez[2]*pz)
          let nx=m.nrm[i]/(pl.sx||1),ny=m.nrm[i+1]/(pl.sy||1),nz=m.nrm[i+2]/(pl.sz||1)
          const l=Math.hypot(nx,ny,nz)||1
          nx/=l;ny/=l;nz/=l
          acc.nor.push(pl.ex[0]*nx+pl.ez[0]*nz,ny,pl.ex[2]*nx+pl.ez[2]*nz)
          acc.col.push(col[0],col[1],col[2])
          acc.gloss.push(gloss)
        }
        for(const id of m.idx)acc.idx.push(base+id)
        acc.count+=m.pos.length/3
      }
    }
  }
  return lods.map(a=>a.geometry())
}

// Half Light hero front: original v001 kit meshes owned by half_light_front
// placed with the importer frame, nudged 8 mm toward the road with polygon
// offset so the flat pack hero behind it never z-fights.
export function buildHalfLightHero(kit,block,heroIdx){
  const meshes=kit?.meshes
  if(!meshes||!block||!(heroIdx>=0))return null
  const pick=(family,lod=0)=>meshes.filter(m=>m.owner===heroIdx&&m.lod===lod&&m.family===family)
  const dc=(block.d0+block.d1)/2,a=heading(dc),side=block.side||-1
  const dStart=side>0?block.d1:block.d0
  const D=[Math.sin(a),0,-Math.cos(a)],L=[Math.cos(a),0,Math.sin(a)]
  const X=side>0?[-D[0],0,-D[2]]:[D[0],0,D[2]]
  const Z=[-side*L[0],0,-side*L[2]]
  const p=roadPoint(dStart,side*block.front)
  const baseY=altitude(dc)+.14-.30
  const nudge=.008
  const out={}
  for(const family of ['masonry','glow']){
    const src=pick(family).flatMap(m=>m.positions?[{positions:m.positions,normals:m.normals,uvs:m.uvs,tones:m.tones,indices:m.indices}]:[])
    if(!src.length)return null
    const pos=[],nor=[],uv=[],tone=[],idx=[]
    let base=0
    for(const m of src){
      for(let i=0;i<m.positions.length;i+=3){
        const lx=m.positions[i],ly=m.positions[i+1],lz=m.positions[i+2]+nudge
        pos.push(p.x+X[0]*lx+Z[0]*lz,baseY+ly,p.z+X[2]*lx+Z[2]*lz)
        const nx=m.normals[i]/127,ny=m.normals[i+1]/127,nz=m.normals[i+2]/127
        nor.push(X[0]*nx+Z[0]*nz,ny,X[2]*nx+Z[2]*nz)
        if(family==='masonry')uv.push(m.uvs?m.uvs[(i/3)*2]:0,m.uvs?m.uvs[(i/3)*2+1]:0)
        else tone.push(m.tones?m.tones[i]:255,m.tones?m.tones[i+1]:220,m.tones?m.tones[i+2]:180)
      }
      for(const id of m.indices)idx.push(base+id)
      base+=m.positions.length/3
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    if(family==='masonry')g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    else g.setAttribute('tone',new T.Float32BufferAttribute(tone,3,true))
    g.setIndex(idx)
    g.computeBoundingBox();g.computeBoundingSphere()
    out[family]=g
  }
  return out.masonry&&out.glow?out:null
}
