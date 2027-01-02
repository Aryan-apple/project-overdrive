// London building architecture detail, original PROJECT OVERDRIVE work.
// Procedural, code-generated street architecture for the v001 terraces
// (chunks 0-14) and the v007 kit blocks (chunks 15-41): projecting stone
// window surrounds and reveals, sills, lintels, cornices, string courses,
// quoins, iron balconettes, balustraded parapets, roof stacks and dormers,
// drainpipes, hanging signs, and infill fronts for the empty v007 bays.
//
// Everything merges into the existing four LDN1 families (masonry, trim,
// glass, glow) with the existing materials and texture pages: no new
// draw calls, no new textures, no new shaders. Geometry coordinates use the
// block front frame: X along the wall (left to right seen from the road), Y
// up from the block base, Z out toward the road. All output is deterministic.
import * as T from 'three'
import {heading,roadPoint,altitude} from './route.js'

const TAU=Math.PI*2
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const fract=v=>v-Math.floor(v)

// GLSL london-surface.js hash21 (must match exactly for the lit-pane test).
function hash21(px,py){
  let qx=fract(px*0.1031),qy=fract(py*0.1031),qz=fract(px*0.1031)
  const d=qx*(qy+33.33)+qy*(qz+33.33)+qz*(qx+33.33)
  qx+=d;qy+=d;qz+=d
  return fract((qx+qy)*qz)
}
// Same test as tests/london-details.test.js litPass, checked at a u,v.
function litAt(u,v,tone){
  const bay=u/1.45,storey=(v+0.05)/3.0
  const h=hash21(Math.floor(bay+tone*0.37)+tone*7.3,Math.floor(storey)+tone*7.3)
  return {h,storey:Math.floor(storey),lit:h<(Math.floor(storey)<1?0.58:0.37)}
}

export function rngFor(key){
  let h=2166136261>>>0
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619)
  return ()=>{
    h=(h+0x6D2B79F5)>>>0
    let t=h
    t=Math.imul(t^(t>>>15),t|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

// Materials mirror the v009 detail-kit values: masonry/glass sample the v008
// pages through tileCell, trim uses the v001 trim atlas cells, glow is the
// existing M_GlassLit family (trim cell 8, warm-room shader hash).
const M={
  stone:      {fam:'masonry',cell:2,tileCell:2,spec:0.07,col:[0.776,0.745,0.667]},
  stucco:     {fam:'masonry',cell:3,tileCell:3,spec:0.07,col:[0.800,0.769,0.706]},
  brickDark:  {fam:'masonry',cell:0,tileCell:0,spec:0.07,col:[0.345,0.243,0.212]},
  brickStock: {fam:'masonry',cell:1,tileCell:1,spec:0.07,col:[0.518,0.400,0.298]},
  painted:    {fam:'masonry',cell:5,tileCell:5,spec:0.07,col:[0.596,0.580,0.533]},
  glass:      {fam:'glass',  cell:7,tileCell:4,spec:0.90,col:[0.133,0.165,0.204]},
  trimCream:  {fam:'trim',cell:1,tileCell:-1,spec:0.12,col:[0.839,0.800,0.690]},
  trimStone:  {fam:'trim',cell:0,tileCell:-1,spec:0.12,col:[0.588,0.565,0.518]},
  wood:       {fam:'trim',cell:2,tileCell:-1,spec:0.10,col:[0.204,0.180,0.165]},
  slate:      {fam:'trim',cell:3,tileCell:-1,spec:0.16,col:[0.243,0.243,0.251]},
  oxblood:    {fam:'trim',cell:4,tileCell:-1,spec:0.18,col:[0.369,0.102,0.126]},
  redDark:    {fam:'trim',cell:17,tileCell:-1,spec:0.20,col:[0.478,0.094,0.110]},
  terracotta: {fam:'trim',cell:5,tileCell:-1,spec:0.07,col:[0.588,0.329,0.243]},
  iron:       {fam:'trim',cell:6,tileCell:-1,spec:0.35,col:[0.188,0.196,0.212]},
  ironBlk:    {fam:'trim',cell:12,tileCell:-1,spec:0.30,col:[0.102,0.102,0.110]},
  steel:      {fam:'trim',cell:13,tileCell:-1,spec:0.50,col:[0.471,0.486,0.502]},
  cream:      {fam:'trim',cell:15,tileCell:-1,spec:0.12,col:[0.839,0.800,0.690]},
  dark:       {fam:'trim',cell:18,tileCell:-1,spec:0.10,col:[0.071,0.071,0.078]},
  board:      {fam:'trim',cell:19,tileCell:-1,spec:0.20,col:[0.910,0.910,0.878]},
  white:      {fam:'trim',cell:22,tileCell:-1,spec:0.55,col:[0.922,0.910,0.878]},
  yellow:     {fam:'trim',cell:23,tileCell:-1,spec:0.50,col:[0.839,0.659,0.165]},
  green:      {fam:'trim',cell:25,tileCell:-1,spec:0.60,col:[0.071,0.243,0.157]},
  gold:       {fam:'trim',cell:35,tileCell:-1,spec:0.50,col:[0.690,0.573,0.345]},
  glow:       {fam:'glow', cell:8,tileCell:-1,spec:0.00,col:[1.000,0.839,0.667]},
}
const SHOP_PAINTS=[M.green,M.oxblood,M.slate,M.redDark,M.white,M.wood,M.green,M.oxblood,M.slate,M.redDark]
const AWNING_COLS=[[M.redDark,M.cream],[M.green,M.cream],[M.slate,M.cream],[M.yellow,M.oxblood],[M.oxblood,M.cream],[M.green,M.cream],[M.slate,M.cream],[M.redDark,M.cream]]
const AWNING_SOLIDS=[M.green,M.oxblood,M.slate,M.wood,M.redDark,M.terracotta]
// Sign-face kit: blank pale boards, pale boards with painted lettering,
// dark gold-lettered boards and coloured or patterned boards. All reuse the
// existing trim atlas cells; nothing new is generated.
const BOARD_SPECS=[
  {bg:M.board,ink:M.dark,kind:0},
  {bg:M.cream,ink:M.oxblood,kind:1},
  {bg:M.dark,ink:M.gold,kind:1},
  {bg:M.green,ink:M.cream,kind:2},
  {bg:M.oxblood,ink:M.gold,kind:2},
  {bg:M.board,ink:M.green,kind:3},
  {bg:M.slate,ink:M.cream,kind:1},
  {bg:M.cream,ink:M.dark,kind:0},
  {bg:M.board,ink:M.oxblood,kind:2},
  {bg:M.white,ink:M.dark,kind:3},
]
const BOARD_COLS=[M.board,M.cream,M.dark,M.slate,M.green,M.oxblood]

// District sign and awning tone (2027-01 rollout). Every list reuses the
// existing trim materials, BOARD_SPECS and awning routines; no new material,
// geometry family or sign name is added. 'north' keeps the original arrays
// and order so the Half Light benchmark street does not move.
const TONE_PALETTES={
  north:{paints:SHOP_PAINTS,boards:BOARD_SPECS,awnings:AWNING_COLS,solids:AWNING_SOLIDS,boardCols:BOARD_COLS},
  westminster:{
    paints:[M.green,M.green,M.white,M.white,M.wood,M.slate,M.green,M.white],
    boards:[BOARD_SPECS[0],BOARD_SPECS[2],BOARD_SPECS[3],BOARD_SPECS[6],BOARD_SPECS[7],BOARD_SPECS[9]],
    awnings:[AWNING_COLS[1],AWNING_COLS[2],AWNING_COLS[5],AWNING_COLS[6]],
    solids:[M.green,M.slate,M.wood],
    boardCols:[M.cream,M.board,M.white,M.green,M.slate],
  },
  'south-bank':{
    paints:[M.white,M.green,M.slate,M.green,M.white,M.redDark,M.wood,M.slate,M.white,M.green],
    boards:[BOARD_SPECS[1],BOARD_SPECS[2],BOARD_SPECS[3],BOARD_SPECS[5],BOARD_SPECS[6],BOARD_SPECS[7],BOARD_SPECS[9]],
    awnings:[AWNING_COLS[0],AWNING_COLS[1],AWNING_COLS[2],AWNING_COLS[5],AWNING_COLS[6],AWNING_COLS[7]],
    solids:[M.redDark,M.green,M.slate,M.terracotta,M.wood],
    boardCols:[M.board,M.cream,M.white,M.green,M.slate,M.redDark],
  },
  mayfair:{
    paints:[M.dark,M.dark,M.green,M.green,M.white,M.slate,M.slate,M.dark,M.green,M.white],
    boards:[BOARD_SPECS[2],BOARD_SPECS[7],BOARD_SPECS[0],BOARD_SPECS[3],BOARD_SPECS[6],BOARD_SPECS[9]],
    awnings:[AWNING_COLS[1],AWNING_COLS[2],AWNING_COLS[5],AWNING_COLS[6]],
    solids:[M.green,M.green,M.slate],
    boardCols:[M.dark,M.cream,M.board,M.green,M.slate],
  },
  city:{
    paints:[M.slate,M.slate,M.dark,M.dark,M.green,M.green,M.white,M.slate,M.dark,M.green],
    boards:[BOARD_SPECS[6],BOARD_SPECS[0],BOARD_SPECS[9],BOARD_SPECS[2],BOARD_SPECS[5],BOARD_SPECS[3]],
    awnings:[AWNING_COLS[2],AWNING_COLS[6],AWNING_COLS[1],AWNING_COLS[5]],
    solids:[M.slate,M.green],
    boardCols:[M.slate,M.dark,M.green,M.white,M.board],
  },
  docks:{
    paints:[M.slate,M.dark,M.green,M.slate,M.dark,M.green],
    boards:[BOARD_SPECS[0],BOARD_SPECS[6],BOARD_SPECS[3],BOARD_SPECS[5]],
    awnings:[AWNING_COLS[2],AWNING_COLS[6]],
    solids:[M.slate],
    boardCols:[M.slate,M.dark,M.board],
  },
  canary:{
    paints:[M.slate,M.dark,M.green,M.white,M.slate],
    boards:[BOARD_SPECS[6],BOARD_SPECS[9],BOARD_SPECS[0]],
    awnings:[AWNING_COLS[2],AWNING_COLS[6]],
    solids:[M.slate],
    boardCols:[M.slate,M.dark,M.board],
  },
  camden:{
    paints:[M.oxblood,M.green,M.redDark,M.wood,M.white,M.green,M.oxblood,M.slate,M.redDark,M.wood],
    boards:[BOARD_SPECS[0],BOARD_SPECS[1],BOARD_SPECS[4],BOARD_SPECS[5],BOARD_SPECS[7],BOARD_SPECS[8],BOARD_SPECS[9],BOARD_SPECS[3]],
    awnings:AWNING_COLS,
    solids:AWNING_SOLIDS,
    boardCols:[M.board,M.cream,M.oxblood,M.dark,M.green,M.slate],
  },
}

export function districtArchitectureTone(chunk,block){
  const dist=block?.district||''
  const a=block?.asset||''
  if(dist==='south-bank')return 'south-bank'
  if(dist==='city')return /^(mansion_block|stucco_bay)/.test(a)?'mayfair':'city'
  if(dist==='canary')return 'canary'
  if(/^docklands/.test(dist))return 'docks'
  if(dist==='camden-return')return 'camden'
  const c=Number(chunk)
  if(c<=6)return 'north'
  if(c<=13)return 'westminster'
  if(c<=20)return 'south-bank'
  if(c<=26)return 'city'
  if(c<=32)return 'docks'
  if(c<=34)return 'canary'
  if(c===35)return 'docks'
  return 'camden'
}

function tonePalette(tone){return TONE_PALETTES[tone]||TONE_PALETTES.north}
// Same district code rule as london-buildings.js districtSurfaceCode; kept
// local because london-buildings imports this module.
export function surfaceCodeForBlock(chunk,block){
  const dist=block?.district||'',a=block?.asset||''
  if(dist==='city')return /^(mansion_block|stucco_bay)/.test(a)?1:2
  if(dist==='canary'||/^canary_wharf/.test(a))return 3
  return 0
}

export function districtToneMaterials(tone){
  return tonePalette(tone)
}

class Bucket{
  constructor(){this.pos=[];this.nor=[];this.uv=[];this.tone=[];this.cell=[];this.data=[];this.fUV=[];this.tile=[];this.idx=[];this.count=0}
  geometry(){
    if(!this.count)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,3))
    g.setAttribute('atlasCell',new T.Float32BufferAttribute(this.cell,1))
    g.setAttribute('dataCell',new T.Float32BufferAttribute(this.data,1))
    g.setAttribute('facadeUV',new T.Float32BufferAttribute(this.fUV,2))
    g.setAttribute('tileCell',new T.Float32BufferAttribute(this.tile,1))
    g.setIndex(this.count>65535?new T.Uint32BufferAttribute(this.idx,1):new T.Uint16BufferAttribute(this.idx,1))
    g.computeBoundingBox();g.computeBoundingSphere()
    return g
  }
}

class Arch{
  constructor(F,useV008=true){
    this.F=F;this.useV008=useV008
    this.b={masonry:new Bucket(),trim:new Bucket(),glass:new Bucket(),glow:new Bucket()}
    this.litCount=0;this.tris=0;this.code=0;this.tone=0
  }
  vert(mat,bx,by,bz,nx,ny,nz,fuv,data){
    const F=this.F,b=this.b[mat.fam]
    let wx=F.T[0]+F.X[0]*bx+F.Z[0]*bz,wy=F.T[1]+by,wz=F.T[2]+F.X[2]*bx+F.Z[2]*bz
    let wnx=F.X[0]*nx+F.Z[0]*nz,wny=ny,wnz=F.X[2]*nx+F.Z[2]*nz
    const l=Math.hypot(wnx,wny,wnz)||1
    b.pos.push(wx,wy,wz);b.nor.push(wnx/l,wny/l,wnz/l)
    b.uv.push(mat.spec??0,this.code)
    b.tone.push(mat.col[0],mat.col[1],mat.col[2])
    b.cell.push(mat.cell)
    b.data.push(mat.fam==='glow'?(data??0):(mat.fam==='masonry'&&this.code>0?this.tone:0))
    if(fuv)b.fUV.push(fuv[0],fuv[1]);else b.fUV.push(F.W/2+bx,by)
    b.tile.push(((mat.fam==='masonry'||mat.fam==='glass')&&this.useV008)?(mat.tileCell??-1):-1)
    return b.count++
  }
  tri(mat,a,b,c,n,fuvs,data){
    const bkt=this.b[mat.fam],base=bkt.count
    this.vert(mat,a[0],a[1],a[2],n[0],n[1],n[2],fuvs?.[0],data)
    this.vert(mat,b[0],b[1],b[2],n[0],n[1],n[2],fuvs?.[1],data)
    this.vert(mat,c[0],c[1],c[2],n[0],n[1],n[2],fuvs?.[2],data)
    bkt.idx.push(base,base+1,base+2);this.tris++
  }
  quad(mat,p,n,fuvs,data,double=false){
    const bkt=this.b[mat.fam],base=bkt.count
    for(let i=0;i<4;i++)this.vert(mat,p[i][0],p[i][1],p[i][2],n[0],n[1],n[2],fuvs?.[i],data)
    bkt.idx.push(base,base+1,base+2,base,base+2,base+3);this.tris+=2
    if(double){
      const base2=bkt.count
      for(let i=0;i<4;i++)this.vert(mat,p[i][0],p[i][1],p[i][2],-n[0],-n[1],-n[2],fuvs?.[i],data)
      bkt.idx.push(base2,base2+2,base2+1,base2,base2+3,base2+2);this.tris+=2
    }
  }
  // Axis-aligned box in block-local coords. opts: front/back/left/right/top/bottom
  // set false to drop hidden faces. back defaults to false when z0<=0 (wall side).
  box(mat,x0,x1,y0,y1,z0,z1,opts={}){
    if(x1<=x0||y1<=y0||z1<=z0)return
    const skip=opts.skip||''
    const back=opts.back??(z0>0.001)
    if(!skip.includes('f'))this.quad(mat,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1])
    if(back&&!skip.includes('b'))this.quad(mat,[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1])
    if(!skip.includes('l'))this.quad(mat,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0])
    if(!skip.includes('r'))this.quad(mat,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0])
    if(!skip.includes('t'))this.quad(mat,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0])
    if(!skip.includes('d'))this.quad(mat,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0])
  }
  prism(mat,cx,cz,r,y0,y1,sides=6,cap=true){
    for(let i=0;i<sides;i++){
      const a0=i/sides*TAU,a1=(i+1)/sides*TAU
      const x0=cx+Math.cos(a0)*r,z0=cz+Math.sin(a0)*r,x1=cx+Math.cos(a1)*r,z1=cz+Math.sin(a1)*r
      const an=(a0+a1)/2
      this.quad(mat,[[x0,y0,z0],[x0,y1,z0],[x1,y1,z1],[x1,y0,z1]],[Math.cos(an),0,Math.sin(an)])
    }
    if(cap){
      const c0=b=>this.b[mat.fam].count
      const base=this.b[mat.fam].count,ymid=y1
      const c=[cx,ymid,cz]
      for(let i=0;i<sides;i++){
        const a0=i/sides*TAU,a1=(i+1)/sides*TAU
        this.vert(mat,c[0],c[1],c[2],0,1,0)
        this.vert(mat,cx+Math.cos(a0)*r,ymid,cz+Math.sin(a0)*r,0,1,0)
        this.vert(mat,cx+Math.cos(a1)*r,ymid,cz+Math.sin(a1)*r,0,1,0)
        this.b[mat.fam].idx.push(base+i*3,base+i*3+1,base+i*3+2);this.tris++
      }
    }
  }
  pyramid(mat,cx,cz,half,y0,y1){
    const tip=[cx,y1,cz]
    const pts=[[cx-half,y0,cz+half],[cx+half,y0,cz+half],[cx+half,y0,cz-half],[cx-half,y0,cz-half]]
    for(let i=0;i<4;i++){
      const a=pts[i],b=pts[(i+1)%4]
      const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[tip[0]-a[0],tip[1]-a[1],tip[2]-a[2]]
      let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0]
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
      this.tri(mat,a,b,tip,[nx,ny,nz])
    }
  }
  // Lit pane using the existing glow family. Finds a shader bay slot + tone
  // that passes the glow hash across the whole pane, so it always reads warm.
  glowPane(x0,x1,y0,y1,z,dataHint=0){
    if(x1-x0>1.3||y1-y0>2.94)return false
    const xc=(x0+x1)/2
    for(let k=0;k<160;k++){
      const slot=(this.litCount+k+dataHint)%5
      const tone=(Math.floor((this.litCount+k)*1.7)+dataHint)%8
      const base=slot*1.45+0.725
      const u0=base+(x0-xc),u1=base+(x1-xc)
      let ok=true,st=null
      for(const [u,v] of [[u0,y0+0.005],[u1,y0+0.005],[u0,y1-0.005],[u1,y1-0.005]]){
        const r=litAt(u,v,tone)
        if(!r.lit||Math.floor(u/1.45)!==slot||(st!==null&&r.storey!==st)||(st===null&&(st=r.storey,0))){ok=false;break}
      }
      if(!ok)continue
      this.litCount+=k+1
      const uvs=[[u0,y0],[u1,y0],[u1,y1],[u0,y1]]
      this.quad(M.glow,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,1],uvs,tone)
      return true
    }
    return false
  }
  // Cool office lobby pane (City/Canary): existing glow family, real facade
  // UVs so the district shader samples the v008 GlassGrid page and draws a
  // cool lit room behind the glass, visible in daylight and stronger at night.
  coolPane(x0,x1,y0,y1,z,data=0){
    const ox=this.F.W/2
    const fuv=[[ox+x0,y0],[ox+x1,y0],[ox+x1,y1],[ox+x0,y1]]
    this.quad(M.glow,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,1],fuv,data)
  }
  geometryMap(){
    const out={}
    for(const [fam,b] of Object.entries(this.b)){const g=b.geometry();if(g)out[fam]=g}
    return out
  }
}

// ------------------------------------------------------------------ frames
function frameFor(b,baseOffset){
  const dc=(b.d0+b.d1)/2,a=heading(dc),s=b.side||1
  const D=[Math.sin(a),0,-Math.cos(a)],L=[Math.cos(a),0,Math.sin(a)]
  const X=[s>0?-D[0]:D[0],0,s>0?-D[2]:D[2]]
  const Z=[-s*L[0],0,-s*L[2]]
  const p=roadPoint(dc,s*b.front,0)
  const baseY=altitude(dc)+baseOffset
  return {T:[p.x,baseY,p.z],X,Z,W:b.w??(b.d1-b.d0),H:b.H||10,dc,side:s,baseY}
}

// ------------------------------------------------------------------ window rects
const rectCache=new Map()
export function upperWindowRects(kit,asset,minY=3.3){
  const key=asset+'|'+minY
  if(rectCache.has(key))return rectCache.get(key)
  const a=kit?.assets?.[asset],out=[]
  if(!a){
    rectCache.set(key,out);return out
  }
  const A=a.lods?.[0]?.families||{}
  for(const fam of ['glow','glass'])for(const m of (A[fam]?.meshes||[])){
    const idx=m.idx||[],pos=m.pos
    for(let t=0;t<idx.length;t+=3){
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9,bad=false
      for(let j=0;j<3;j++){
        const i=idx[t+j]*3,x=pos[i],y=pos[i+1],z=pos[i+2]
        if(y<minY||z<-0.2||z>1.0){bad=true;break}
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)
      }
      if(bad)continue
      if(x1-x0<0.08||y1-y0<0.08)continue
      let hit=null
      for(const r of out){
        if(r.fam!==fam)continue
        if(Math.abs(r.y0-y0)<0.06&&Math.abs(r.y1-y1)<0.06&&Math.abs(r.z1-z1)<0.16&&x0<=r.x1+0.14&&x1>=r.x0-0.14){hit=r;break}
      }
      if(hit){hit.x0=Math.min(hit.x0,x0);hit.x1=Math.max(hit.x1,x1);hit.z0=Math.min(hit.z0,z0);hit.z1=Math.max(hit.z1,z1)}
      else out.push({fam,x0,x1,y0,y1,z0,z1})
    }
  }
  out.sort((p,q)=>p.y0-q.y0||p.x0-q.x0)
  rectCache.set(key,out)
  return out
}

// ------------------------------------------------------------------ shared parts
function windowSurround(acc,mat,x0,x1,y0,y1,zGlass,lod,opt={}){
  const m=opt.margin??0.13,jw=opt.jamb??0.14,hh=opt.head??0.17,sh=opt.sill??0.11
  const proj=opt.proj??0.21
  const variant=opt.variant??0
  const zBack=Math.max(0,zGlass-0.14),zOut=zGlass+proj
  const ix0=x0-m,ix1=x1+m,iy0=y0-m*0.55,iy1=y1+m*0.75
  const ox0=ix0-(lod===1?0.10:jw),ox1=ix1+(lod===1?0.10:jw)
  const oy1=iy1+(lod===1?0.12:hh)
  if(lod===0&&opt.flat){
    // Upper-storey flat surround: head and sill quads only (4 tris).
    const hz=zOut+(variant===3?0.04:0.03)
    const hx0=ox0-(variant===3?0.07:0.03),hx1=ox1+(variant===3?0.07:0.03)
    acc.quad(mat,[[hx0,iy1,hz],[hx1,iy1,hz],[hx1,oy1+0.04,hz],[hx0,oy1+0.04,hz]],[0,0,1])
    const sx0=ox0-(variant===3?0.09:0.07),sx1=ox1+(variant===3?0.09:0.07)
    const sy0=iy0-sh-(variant===3?0.06:0)
    acc.quad(mat,[[sx0,sy0,hz+0.04],[sx1,sy0,hz+0.04],[sx1,iy0+0.02,hz+0.04],[sx0,iy0+0.02,hz+0.04]],[0,0,1])
    return
  }
  if(lod===0){
    // Front quads only: jambs, head, key/ears/shoulders, sill and brackets are
    // flat profile pieces. The kit window behind keeps the glass and reveal.
    acc.quad(mat,[[ox0,iy0,zOut],[ix0,iy0,zOut],[ix0,oy1+0.03,zOut],[ox0,oy1+0.03,zOut]],[0,0,1])
    acc.quad(mat,[[ix1,iy0,zOut],[ox1,iy0,zOut],[ox1,oy1+0.03,zOut],[ix1,oy1+0.03,zOut]],[0,0,1])
    const wide=x1-x0>0.9,kx=(x0+x1)/2,mi=mat
    const hx0=ox0-(variant===3?0.07:0.03),hx1=ox1+(variant===3?0.07:0.03)
    const hz=zOut+(variant===3?0.045:0.03)
    acc.quad(mi,[[hx0,iy1,hz],[hx1,iy1,hz],[hx1,oy1+0.04,hz],[hx0,oy1+0.04,hz]],[0,0,1])
    if(variant===1){
      // Ears at the lintel ends.
      acc.quad(mi,[[ox0-0.12,iy1-0.02,zOut+0.045],[ox0+0.02,iy1-0.02,zOut+0.045],[ox0+0.02,oy1+0.10,zOut+0.045],[ox0-0.12,oy1+0.10,zOut+0.045]],[0,0,1])
      acc.quad(mi,[[ox1-0.02,iy1-0.02,zOut+0.045],[ox1+0.12,iy1-0.02,zOut+0.045],[ox1+0.12,oy1+0.10,zOut+0.045],[ox1-0.02,oy1+0.10,zOut+0.045]],[0,0,1])
    }else if(variant===2&&wide){
      // Voussoir shoulders with a deeper keystone.
      acc.quad(mi,[[kx-0.10,iy1-0.02,zOut+0.075],[kx+0.10,iy1-0.02,zOut+0.075],[kx+0.10,oy1+0.17,zOut+0.075],[kx-0.10,oy1+0.17,zOut+0.075]],[0,0,1])
      acc.quad(mi,[[ox0+0.03,iy1+0.02,zOut+0.05],[ox0+0.23,iy1+0.02,zOut+0.05],[ox0+0.23,oy1+0.09,zOut+0.05],[ox0+0.03,oy1+0.09,zOut+0.05]],[0,0,1])
      acc.quad(mi,[[ox1-0.23,iy1+0.02,zOut+0.05],[ox1-0.03,iy1+0.02,zOut+0.05],[ox1-0.03,oy1+0.09,zOut+0.05],[ox1-0.23,oy1+0.09,zOut+0.05]],[0,0,1])
    }else if(variant===0&&wide){
      // Classic keystone and cap.
      acc.quad(mi,[[kx-0.10,iy1-0.02,zOut+0.065],[kx+0.10,iy1-0.02,zOut+0.065],[kx+0.10,oy1+0.16,zOut+0.065],[kx-0.10,oy1+0.16,zOut+0.065]],[0,0,1])
      acc.quad(mi,[[kx-0.16,oy1+0.10,zOut+0.08],[kx+0.16,oy1+0.10,zOut+0.08],[kx+0.16,oy1+0.19,zOut+0.08],[kx-0.16,oy1+0.19,zOut+0.08]],[0,0,1])
    }
    // Sill + soffit, plain plinth variant 3 or bracketed variants 0-2.
    const sx0=ox0-(variant===3?0.09:0.07),sx1=ox1+(variant===3?0.09:0.07)
    const sy0=iy0-sh-(variant===3?0.06:0),sy1=iy0+0.02
    const sz=zOut+(variant===3?0.09:0.07)
    acc.quad(mi,[[sx0,sy0,sz],[sx1,sy0,sz],[sx1,sy1,sz],[sx0,sy1,sz]],[0,0,1])
    acc.quad(mi,[[sx0,sy0,zBack],[sx1,sy0,zBack],[sx1,sy0,sz],[sx0,sy0,sz]],[0,-1,0])
    if(variant!==3){
      const bz=Math.max(0.02,sz-0.02),by0=iy0-sh-0.15
      acc.quad(mi,[[ox0+0.02,by0,bz],[ox0+0.16,by0,bz],[ox0+0.16,iy0-sh,bz],[ox0+0.02,iy0-sh,bz]],[0,0,1])
      acc.quad(mi,[[ox1-0.16,by0,bz],[ox1-0.02,by0,bz],[ox1-0.02,iy0-sh,bz],[ox1-0.16,iy0-sh,bz]],[0,0,1])
    }
  }else{
    // LOD1: one head quad and one sill quad per window (4 tris).
    const zq=zOut+0.01
    acc.quad(mat,[[ox0,iy1,zq],[ox1,iy1,zq],[ox1,oy1+0.03,zq],[ox0,oy1+0.03,zq]],[0,0,1])
    acc.quad(mat,[[ox0-0.07,iy0-sh,zq],[ox1+0.07,iy0-sh,zq],[ox1+0.07,iy0+0.02,zq],[ox0-0.07,iy0+0.02,zq]],[0,0,1])
  }
}

function balconette(acc,matStone,matIron,x0,x1,ySill,zGlass,lod,seed=0){
  const w=x1-x0,pad=0.20
  const xa=x0-pad,xb=x1+pad,zBack=Math.max(0,zGlass-0.12),zFront=Math.max(0.54,zGlass+0.40)
  // Slab stays a box; corbels are front quads.
  acc.box(matStone,xa,xb,ySill-0.17,ySill-0.04,zBack,zFront+0.05,{skip:'b'})
  const cz=Math.max(0.02,zFront-0.13)
  acc.quad(matStone,[[xa+0.05,ySill-0.40,cz],[xa+0.19,ySill-0.40,cz],[xa+0.19,ySill-0.17,cz],[xa+0.05,ySill-0.17,cz]],[0,0,1])
  acc.quad(matStone,[[xb-0.19,ySill-0.40,cz],[xb-0.05,ySill-0.40,cz],[xb-0.05,ySill-0.17,cz],[xb-0.19,ySill-0.17,cz]],[0,0,1])
  const railTop=ySill+0.78,railBot=ySill+0.02
  const t=0.035
  // Rails and side returns as quads (front + inner faces only).
  acc.quad(matIron,[[xa,railTop-t,zFront+0.025],[xb,railTop-t,zFront+0.025],[xb,railTop+t,zFront+0.025],[xa,railTop+t,zFront+0.025]],[0,0,1])
  acc.quad(matIron,[[xa,railBot-t,zFront+0.02],[xb,railBot-t,zFront+0.02],[xb,railBot+t,zFront+0.02],[xa,railBot+t,zFront+0.02]],[0,0,1])
  acc.quad(matIron,[[xa,railBot,zFront],[xa,railTop,zFront],[xa,railTop,zBack+0.04],[xa,railBot,zBack+0.04]],[-1,0,0])
  acc.quad(matIron,[[xb,railBot,zBack+0.04],[xb,railTop,zBack+0.04],[xb,railTop,zFront],[xb,railBot,zFront]],[1,0,0])
  if(lod===0){
    // Thin iron bars: single front quads with wider spacing (2 tris each).
    const n=Math.max(2,Math.floor((xb-xa-0.10)/0.50))
    const bz=zFront+0.012
    for(let i=1;i<n;i++){
      const xc=xa+(i/n)*(xb-xa)
      acc.quad(matIron,[[xc-0.016,railBot,bz],[xc+0.016,railBot,bz],[xc+0.016,railTop,bz],[xc-0.016,railTop,bz]],[0,0,1])
    }
  }
}

function downpipe(acc,mat,x,y0,y1,z,lod){
  const r=0.055
  if(lod===0){
    acc.prism(mat,x,z+0.08,r,y0,y1,6,false)
    const qz=z+0.20
    acc.quad(mat,[[x-0.10,y1-0.16,qz],[x+0.10,y1-0.16,qz],[x+0.10,y1+0.08,qz],[x-0.10,y1+0.08,qz]],[0,0,1])     // hopper
    acc.quad(mat,[[x-0.07,y0-0.10,qz],[x+0.07,y0-0.10,qz],[x+0.07,y0+0.04,qz],[x-0.07,y0+0.04,qz]],[0,0,1])     // shoe
    const yy=(y0+y1)/2
    acc.quad(mat,[[x-0.09,yy-0.035,qz-0.06],[x+0.09,yy-0.035,qz-0.06],[x+0.09,yy+0.035,qz-0.06],[x-0.09,yy+0.035,qz-0.06]],[0,0,1])
  }else{
    acc.box(mat,x-0.055,x+0.055,y0,y1,z+0.03,z+0.14,{skip:'b'})
  }
}

function hangingSign(acc,matBoard,matIron,x,yTop,zOut,lod){
  // Bracket arm along +Z and a board perpendicular to the wall (reads down street).
  const z0=0.16,z1=zOut
  acc.box(matIron,x-0.028,x+0.028,yTop-0.03,yTop+0.03,z0,z1,{back:true})
  acc.box(matIron,x-0.10,x+0.10,yTop-0.035,yTop+0.02,z0,z0+0.07,{skip:'b'})
  if(lod===0){
    acc.box(matIron,x-0.018,x+0.018,yTop-0.34,yTop+0.03,z1-0.12,z1-0.08,{back:true})
    acc.box(matIron,x-0.018,x+0.018,yTop-0.34,yTop+0.03,z0+0.42,z0+0.46,{back:true})
  }
  acc.box(matBoard,x-0.035,x+0.035,yTop-0.66,yTop-0.10,z0+0.34,z1-0.08,{back:true})
  if(lod===0){
    // raised rim / letter bars on both faces of the board
    acc.box(M.gold,x-0.043,x-0.035,yTop-0.58,yTop-0.18,z0+0.47,z0+0.55,{skip:'b'})
    acc.box(M.gold,x+0.035,x+0.043,yTop-0.58,yTop-0.18,z0+0.47,z0+0.55,{skip:'b'})
  }
}

function awning(acc,cols,x0,x1,yWall,zWall,yFront,zFront,valance=0.17,stripes=0){
  const w=x1-x0
  const n=stripes||Math.max(3,Math.round(w/0.52))
  const sw=w/n
  for(let i=0;i<n;i++){
    const a=x0+i*sw,b=a+sw,matA=cols[i%2],matB=cols[(i+1)%2]
    // sloped top quad, split into two colour stripes per division
    acc.quad(matA,[[a, yFront,zFront],[a+sw/2,yFront,zFront],[a+sw/2,yWall,zWall],[a,yWall,zWall]],[0,0.55,0.84])
    acc.quad(matB,[[a+sw/2,yFront,zFront],[b,yFront,zFront],[b,yWall,zWall],[a+sw/2,yWall,zWall]],[0,0.55,0.84])
    // front valance
    acc.quad(matA,[[a,yFront-valance,zFront],[a+sw/2,yFront-valance,zFront],[a+sw/2,yFront,zFront],[a,yFront,zFront]],[0,0,1])
    acc.quad(matB,[[a+sw/2,yFront-valance,zFront],[b,yFront-valance,zFront],[b,yFront,zFront],[a+sw/2,yFront,zFront]],[0,0,1])
  }
  acc.box(M.iron,x0-0.04,x1+0.04,yWall-0.06,yWall+0.03,zWall-0.04,zWall+0.05,{skip:'b'})
}

function pediment(acc,mat,xc,y0,w,h,zFront,zBack){
  const xa=xc-w/2,xb=xc+w/2,tipY=y0+h
  // front gable face
  acc.tri(mat,[xa,y0,zFront],[xb,y0,zFront],[xc,tipY,zFront],[0,0,1])
  // sloping top planes (front to back)
  const nxL=-(h)/(w/2),nxR=(h)/(w/2)
  const l1=Math.hypot(h,w/2)
  acc.quad(mat,[[xa,y0,zFront],[xc,tipY,zFront],[xc,tipY,zBack],[xa,y0,zBack]],[-h/l1, (w/2)/l1, 0])
  acc.quad(mat,[[xc,tipY,zFront],[xb,y0,zFront],[xb,y0,zBack],[xc,tipY,zBack]],[h/l1, (w/2)/l1, 0])
  // base soffit
  acc.quad(mat,[[xa,y0,zBack],[xb,y0,zBack],[xb,y0,zFront],[xa,y0,zFront]],[0,-1,0])
}

function balustrade(acc,mat,matStone,xa,xb,yBase,lod){
  // Stone parapet rail with balusters between piers (pier positions supplied by caller).
  acc.quad(mat,[[xa,yBase,0.20],[xb,yBase,0.20],[xb,yBase+0.10,0.20],[xa,yBase+0.10,0.20]],[0,0,1])
  acc.quad(mat,[[xa,yBase+0.36,0.22],[xb,yBase+0.36,0.22],[xb,yBase+0.46,0.22],[xa,yBase+0.46,0.22]],[0,0,1])
}

function roofStacks(acc,matBody,matCap,matPot,F,xs,yTop,lod){
  for(const x of xs){
    const w=0.52,h=0.95+0.25*((Math.abs(Math.round(x*10))%3)/2)
    acc.box(matBody,x-0.36,x+0.36,yTop,yTop+h,-1.9,-0.75,{back:true})
    acc.box(matCap,x-0.42,x+0.42,yTop+h,yTop+h+0.10,-1.96,-0.69,{back:true})
    if(lod===0){
      acc.prism(matPot,x-0.16,-1.32,0.09,yTop+h+0.10,yTop+h+0.42,4,false)
      acc.prism(matPot,x+0.16,-1.32,0.09,yTop+h+0.10,yTop+h+0.42,4,false)
    }
  }
}

// ------------------------------------------------------------------ v007 details
function addResidential(acc,kit,asset,b,F,ctx,lod){
  const W=F.W,top=b.H||kit.assets[asset]?.H||10
  const isStucco=/^stucco_bay/.test(asset)
  const mayfair=acc.code===1
  const wallMat=isStucco?M.stucco:(/brick/.test(asset)?M.brickStock:M.trimCream)
  const stone=mayfair?M.cream:M.trimCream
  const rects=upperWindowRects(kit,asset,3.3).filter(r=>r.x1-r.x0>=0.85&&r.y1-r.y0>=1.3)
  const rows=[...new Set(rects.map(r=>Math.round(r.y0*100)/100))].sort((a,c)=>a-c)
  if(!rows.length)return
  const firstY=rows[0]
  const rng=rngFor(b.id+'|res')
  // Per-building architectural style 0..3 (pedimented, bracketed, arcaded,
  // plain banded). Surround profiles vary per bay and row below.
  const style=Math.floor(rngFor(b.id+'|archstyle')()*4)%4
  const trimStone=mayfair?((style===1||style===3)?M.trimStone:M.cream):(isStucco&&style===2)?M.cream:style===1?M.trimStone:style===3?M.stone:style===0?M.cream:M.trimCream
  const centers=[...new Set(rects.filter(r=>r.y0===rects[0].y0).map(r=>Math.round((r.x0+r.x1)/2*100)/100))].sort((a,c)=>a-c)

  // Stone string courses at ground/first-floor line and between upper storeys.
  const bandAt=[Math.max(3.40,firstY-0.52)]
  for(const y of bandAt){
    acc.box(stone,-W/2+0.12,W/2-0.12,y,y+0.14,0,0.13,{skip:'b'})
    if(lod===0)acc.quad(stone,[[-W/2+0.12,y+0.14,0.19],[W/2-0.12,y+0.14,0.19],[W/2-0.12,y+0.19,0.19],[-W/2+0.12,y+0.19,0.19]],[0,0,1])
  }
  // Corner quoin blocks on every storey; long/short rhythm varies by style.
  if(lod===0){
    const qA=style===1?0.48:style===2?0.38:0.44,qB=style===1?0.26:style===2?0.34:0.30
    for(const side of [-1,1]){
      let y=Math.max(3.58,firstY-0.45),i=0
      const zq=style===3?0.07:0.085
      while(y<top-0.75){
        const w=i%2===0?qA:qB
        const xa=side<0?-W/2+0.06:W/2-0.06-w
        acc.quad(stone,[[xa,y,zq],[xa+w,y,zq],[xa+w,y+1.40,zq],[xa,y+1.40,zq]],[0,0,1])
        y+=1.56;i++
      }
    }
  }

  // Window surrounds, first-floor hoods and iron balconettes.
  const firstRow=firstY+0.12
  for(const r of rects){
    const isFirst=r.y0<=firstRow
    const ckey=Math.round((r.x0+r.x1)/2*100)/100
    const col=Math.max(0,centers.indexOf(ckey))
    const row=Math.max(0,rows.indexOf(Math.round(r.y0*100)/100))
    const variant=style===3?(col%2===0?3:1):style===2?((col+row)%2===0?2:1):(col%2===0?0:2)
    if(lod===0&&row===0)windowSurround(acc,trimStone,r.x0,r.x1,r.y0,r.y1,r.z1,lod,{variant})
    if(lod===0&&r.x1-r.x0>=0.85&&r.y1-r.y0>=1.3&&r.z1<0.95){
      const dr=rngFor(b.id+'|dress|'+row+'|'+ckey)
      const state=dr()
      if(state<0.54){
        const bm=mayfair?(dr()<0.55?M.cream:M.trimStone):(state<0.27?(dr()<0.5?M.cream:M.trimStone):(dr()<0.5?M.trimStone:M.wood))
        const z=r.z1+0.018,ix0=r.x0+0.05,ix1=r.x1-0.05
        if(state<0.27){
          const bh=(r.y1-r.y0)*(0.26+0.24*dr())
          acc.quad(bm,[[ix0,r.y1-bh,z],[ix1,r.y1-bh,z],[ix1,r.y1,z],[ix0,r.y1,z]],[0,0,1])
        }else{
          const cw=(ix1-ix0)*(0.18+0.10*dr())
          acc.quad(bm,[[ix0,r.y0,z],[ix0+cw,r.y0,z],[ix0+cw,r.y1,z],[ix0,r.y1,z]],[0,0,1])
          acc.quad(bm,[[ix1-cw,r.y0,z],[ix1,r.y0,z],[ix1,r.y1,z],[ix1-cw,r.y1,z]],[0,0,1])
        }
      }
    }
    if(isFirst&&lod===0){
      const zBack=Math.max(0,r.z1-0.14),zOut=r.z1+0.25
      const xa=r.x0-0.28,xb=r.x1+0.28,cx=(r.x0+r.x1)/2
      const hood=style===0?(col%2===0?'pediment':'bracket'):style===1?'bracket':style===2?((col===1||col===centers.length-2)?'pediment':'segmental'):((col===Math.floor(centers.length/2))?'segmental':'plain')
      if(hood==='pediment'){
        const hy=r.y1+0.30
        acc.box(trimStone,xa-0.07,xb+0.07,hy-0.09,hy,zBack,zOut+0.10,{skip:'bt'})
        pediment(acc,trimStone,cx,hy,r.x1-r.x0+0.72,0.28,zOut+0.07,zBack)
      }else if(hood==='segmental'){
        const hy=r.y1+0.29
        acc.box(trimStone,xa-0.05,xb+0.05,hy-0.08,hy+0.02,zBack,zOut+0.07,{skip:'bt'})
        const qz=zOut+0.115
        acc.quad(trimStone,[[cx-0.42,hy,qz],[cx+0.42,hy,qz],[cx+0.42,hy+0.12,qz],[cx-0.42,hy+0.12,qz]],[0,0,1])
        acc.quad(trimStone,[[cx-0.86,hy,qz-0.035],[cx-0.42,hy,qz-0.035],[cx-0.42,hy+0.06,qz-0.035],[cx-0.86,hy+0.06,qz-0.035]],[0,0,1])
        acc.quad(trimStone,[[cx+0.42,hy,qz-0.035],[cx+0.86,hy,qz-0.035],[cx+0.86,hy+0.06,qz-0.035],[cx+0.42,hy+0.06,qz-0.035]],[0,0,1])
      }else if(hood==='bracket'){
        acc.box(trimStone,xa-0.04,xb+0.04,r.y1+0.22,r.y1+0.32,zBack,zOut+0.06,{skip:'bt'})
        const bz=zOut-0.02
        acc.quad(trimStone,[[r.x0-0.24,r.y1+0.05,bz],[r.x0-0.12,r.y1+0.05,bz],[r.x0-0.12,r.y1+0.22,bz],[r.x0-0.24,r.y1+0.22,bz]],[0,0,1])
        acc.quad(trimStone,[[r.x1+0.12,r.y1+0.05,bz],[r.x1+0.24,r.y1+0.05,bz],[r.x1+0.24,r.y1+0.22,bz],[r.x1+0.12,r.y1+0.22,bz]],[0,0,1])
      }else{
        acc.box(trimStone,xa,xb,r.y1+0.23,r.y1+0.32,zBack,zOut+0.04,{skip:'bt'})
      }
    }
    if(isFirst&&r.y0<4.35&&r.z1<0.35){
      const bayX=Math.round((r.x0+r.x1)/2/3.486)
      const centre=isStucco&&Math.abs(r.x0+r.x1)<1.0
      const want=mayfair?true:(centre||((col+style)%3!==0))
      if(lod===0&&want)balconette(acc,stone,M.iron,r.x0,r.x1,r.y0-0.12,r.z1,lod,bayX)
    }
  }
  if(lod===0&&style===3)acc.box(stone,-W/2+0.20,W/2-0.20,firstY-0.30,firstY-0.15,0,0.22,{skip:'bt'})
  if(lod===0&&style===1)acc.box(stone,-W/2+0.18,W/2-0.18,firstY+1.78,firstY+1.92,0,0.19,{skip:'bt'})

  // Downpipes between window columns.
  const pipes=[]
  for(let i=1;i<centers.length;i+=2)if(i+1<centers.length)pipes.push((centers[i]+centers[i+1])/2)
  if(pipes.length>1)pipes.splice(1,pipes.length-2)
  if(lod===0)for(const x of pipes.slice(0,2))downpipe(acc,M.iron,x,3.55,top-0.55,0.02,lod)

  // Cornice, dentils/modillions, parapet piers, balustrade and a centre
  // feature chosen per building style so blocks do not share one silhouette.
  const cTop=top-0.34
  const projC=style===1?0.34:style===3?0.26:0.30
  acc.box(stone,-W/2+0.10,W/2-0.10,top-0.62,cTop,0,projC,{skip:'b'})
  if(lod===0&&style===3){
    acc.quad(stone,[[-W/2+0.12,top-0.76,projC+0.05],[W/2-0.12,top-0.76,projC+0.05],[W/2-0.12,top-0.62,projC+0.05],[-W/2+0.12,top-0.62,projC+0.05]],[0,0,1])
  }
  const nP=Math.max(3,Math.round(W/(style===1?4.4:5.2)))
  const piers=[]
  for(let i=0;i<=nP;i++){
    const x=-W/2+0.26+(i/nP)*(W-0.52)
    piers.push(x)
    const pw=style===2?0.46:0.40,ph=style===1?0.58:0.50
    acc.quad(stone,[[x-pw/2,top-0.20,0.32],[x+pw/2,top-0.20,0.32],[x+pw/2,top+ph,0.32],[x-pw/2,top+ph,0.32]],[0,0,1])
    if(lod===0){
      acc.quad(stone,[[x-pw/2-0.07,top+ph,0.39],[x+pw/2+0.07,top+ph,0.39],[x+pw/2+0.07,top+ph+0.12,0.39],[x-pw/2-0.07,top+ph+0.12,0.39]],[0,0,1])
    }
    if(lod===0&&(i===0||i===nP)){
      if(style===2){
        acc.box(stone,x-0.12,x+0.12,top+ph+0.12,top+ph+0.44,0.06,0.28,{skip:'bt'})
        acc.box(stone,x-0.17,x+0.17,top+ph+0.44,top+ph+0.54,0.02,0.33,{skip:'bt'})
      }else{
        acc.pyramid(stone,x,0.20,style===3?0.13:0.15,top+ph+0.12,top+ph+(style===1?0.60:0.52))
        if(style!==3)acc.box(stone,x-0.05,x+0.05,top+ph+0.50,top+ph+0.64,0.15,0.25,{skip:'btd'})
      }
    }
  }
  if(lod===0)for(let i=0;i<piers.length-1;i++)balustrade(acc,stone,stone,piers[i]+0.24,piers[i+1]-0.24,top-0.04,lod)
  if(lod===0){
    if(style===0&&!isStucco){
      const xc=0,w=2.7,h=0.62,y0=top+0.60
      pediment(acc,stone,xc,y0,w,h,0.16,-0.22)
      acc.box(stone,xc-0.05,xc+0.05,y0+0.02,y0+h+0.05,0.16,0.23,{skip:'bt'})
    }else if(style===1&&!isStucco){
      // raised attic block instead of a pediment
      const xc=0,y0=top+0.50
      acc.box(stone,xc-1.0,xc+1.0,y0,top+0.86,0.04,0.28,{skip:'bt'})
      acc.box(stone,xc-1.18,xc+1.18,top+0.86,top+0.97,0.02,0.35,{skip:'bt'})
      acc.box(trimStone,xc-0.22,xc+0.22,top+0.58,top+0.74,0.28,0.32,{skip:'btd'})
    }else if(style===2&&!isStucco){
      const xc=0,y0=top+0.58
      acc.box(stone,xc-1.25,xc+1.25,y0-0.10,y0+0.02,0.04,0.30,{skip:'bt'})
      acc.box(stone,xc-0.85,xc+0.85,y0+0.02,y0+0.24,0.04,0.30,{skip:'bt'})
      acc.box(stone,xc-0.42,xc+0.42,y0+0.24,y0+0.46,0.04,0.32,{skip:'bt'})
    }else if(isStucco){
      const xc=centers.length?centers[Math.floor(centers.length/2)]:0
      if(style%2===0)pediment(acc,stone,xc,top+0.48,1.9,0.44,0.16,-0.20)
      else{
        acc.box(stone,xc-1.1,xc+1.1,top+0.46,top+0.68,0.02,0.27,{skip:'bt'})
        acc.box(stone,xc-0.55,xc+0.55,top+0.68,top+0.86,0.02,0.29,{skip:'bt'})
      }
    }else if(style===3){
      // low central parapet pier only
      const xc=0
      acc.box(stone,xc-0.30,xc+0.30,top+0.44,top+0.80,0.0,0.30,{skip:'bt'})
      acc.box(stone,xc-0.36,xc+0.36,top+0.80,top+0.92,0.0,0.36,{skip:'bt'})
    }
  }
  if(isStucco&&lod===0){
    // low iron roof railing segment on the outer bays
    for(const x of [-W/2+0.8,W/2-0.8])downpipe(acc,M.iron,x,3.6,top-0.7,0.04,0)
  }
}

function addOffice(acc,kit,asset,b,F,ctx,lod){
  const W=F.W,H=b.H||kit.assets[asset]?.H||20
  const glassTower=/glass/.test(asset), canary=/^canary_wharf/.test(asset)
  const frameMat=glassTower||canary?M.iron:(/^city_office/.test(asset)?M.trimStone:M.trimCream)
  const bandMat=glassTower||canary?M.iron:(/^city_office/.test(asset)?M.trimStone:M.trimCream)
  const rects=upperWindowRects(kit,asset,3.3).filter(r=>r.x1-r.x0>=1.0&&r.y1-r.y0>=1.0)
  const rows=[...new Set(rects.map(r=>Math.round(r.y0*100)/100))].sort((a,c)=>a-c)
  const xs=[...new Set(rects.flatMap(r=>[Math.round(r.x0*100)/100,Math.round(r.x1*100)/100]))].sort((a,c)=>a-c)
  // Ground-floor cornice / string course above the shopfronts.
  acc.box(bandMat,-W/2+0.08,W/2-0.08,3.42,3.60,0,0.22,{skip:'b'})
  if(lod===0)acc.box(bandMat,-W/2+0.08,W/2-0.08,3.33,3.42,0,0.14,{skip:'b'})
  for(const y of rows){
    // spandrel / floor slab ledge above and below each ribbon window row
    const yb=y-0.26,yt=y+0.19
    if(yb>3.7)acc.box(bandMat,-W/2+0.10,W/2-0.10,yb,yb+(lod===0?0.16:0.13),0,0.17,{skip:'b'})
    acc.box(bandMat,-W/2+0.10,W/2-0.10,ctop(rects,y),ctop(rects,y)+0.14,0,0.16,{skip:'b'})
  }
  // Vertical piers at every pane boundary; taller corner piers.
  for(const x of xs){
    if(Math.abs(x)>W/2-0.15)continue
    const pw=lod===0?0.13:0.17
    acc.box(frameMat,x-pw/2,x+pw/2,3.60,H-0.62,0,0.15,{skip:'b'})
    if(lod===0&&!glassTower)acc.box(bandMat,x-pw/2-0.04,x+pw/2+0.04,Math.max(3.62,H-1.4),H-0.62,0,0.22,{skip:'b'})
  }
  for(const s of [-1,1]){
    const xa=s<0?-W/2+0.10:W/2-0.46
    acc.box(frameMat,xa,xa+0.36,3.45,H-0.45,0,0.24,{skip:'b'})
    acc.box(bandMat,xa-0.06,xa+0.42,3.45,3.72,0,0.32,{skip:'b'})
  }
  // Top cornice and roof crown / plant silhouette.
  acc.box(bandMat,-W/2+0.08,W/2-0.08,H-0.44,H-0.26,0,0.26,{skip:'b'})
  acc.box(bandMat,-W/2+0.14,W/2-0.14,H-0.62,H-0.44,0,0.18,{skip:'b'})
  if(lod===0){
    const n=Math.max(6,Math.round(W/0.8))
    for(let i=1;i<n;i++){
      const x=-W/2+0.3+(i/n)*(W-0.6)
      acc.quad(bandMat,[[x-0.08,H-0.72,0.20],[x+0.08,H-0.72,0.20],[x+0.08,H-0.62,0.20],[x-0.08,H-0.62,0.20]],[0,0,1])
    }
  }
  const nP=Math.max(4,Math.round(W/3.6))
  for(let i=0;i<=nP;i++){
    const x=-W/2+0.24+(i/nP)*(W-0.48)
    acc.box(bandMat,x-0.20,x+0.20,H-0.20,H+0.42,0,0.30,{skip:'b'})
    acc.box(bandMat,x-0.26,x+0.26,H+0.42,H+0.52,0,0.36,{skip:'b'})
  }
  // Set-back roof plant / stepped crown reads as skyline from the road.
  const cx=0,cw=glassTower?4.6:canary?3.6:3.8,ch=glassTower?1.35:canary?1.15:1.05
  acc.box(frameMat,cx-cw/2,cx+cw/2,H+0.10,H+ch,-2.2,-0.9,{back:true})
  acc.box(bandMat,cx-cw/2-0.12,cx+cw/2+0.12,H+ch,H+ch+0.14,-2.28,-0.82,{back:true})
  if(!canary){
    acc.box(bandMat,cx-cw/2-0.45,cx-cw/2+0.9,H+0.08,H+0.55,-2.0,-0.95,{back:true})
    acc.box(M.iron,cx+cw/2-0.9,cx+cw/2+0.35,H+ch+0.14,H+ch+0.95,-1.55,-1.30,{back:true})
  }
  // Drainpipes on the masonry office front.
  if(!glassTower&&lod===0){
    for(const x of [-W/2+0.42,W/2-0.42])downpipe(acc,M.iron,x,3.6,H-0.6,0.04,0)
  }
}
// City stone office ground floor: stone piers, steel frame and cool lobby
// panes with real facade UVs (glow family, v008 GlassGrid reflection in the
// district shader). Built for every City stone office block; it covers the
// full front so the replaced v009 shopfront rows never show through.
function addCityLobby(acc,kit,asset,b,F,ctx,lod){
  const W=F.W
  const n=Math.max(3,Math.round(W/4.4)),bayW=W/n,pier=0.52
  const yBase=0.10,ySill=0.58,yHead=3.06,yTop=3.42,zGlass=0.56,zFront=0.68
  acc.box(M.stone,-W/2,W/2,yBase,ySill,0,zFront,{skip:'b'})
  acc.box(M.stone,-W/2,W/2,yHead,yTop,0,zFront,{skip:'b'})
  if(lod===0){
    acc.box(M.trimStone,-W/2+0.04,W/2-0.04,yTop,yTop+0.15,0,zFront+0.10,{skip:'b'})
    acc.box(M.slate,-W/2+0.04,W/2-0.04,ySill-0.07,ySill+0.02,zFront,zFront+0.05,{skip:'bltr'})
  }
  for(const s of [-1,1]){
    const xa=s<0?-W/2:W/2-pier,xb=s<0?-W/2+pier:W/2
    acc.box(M.stone,xa,xb,ySill,yHead,0,zFront,{skip:'bt'})
  }
  for(let i=0;i<n;i++){
    const xc=-W/2+i*bayW
    if(i>0)acc.box(M.stone,xc-pier/2,xc+pier/2,ySill,yHead,0,zFront,{skip:'btd'})
    const xa=-W/2+i*bayW+pier/2,xb=-W/2+(i+1)*bayW-pier/2
    const gx0=xa+0.06,gx1=xb-0.06,mx=(gx0+gx1)/2
    acc.box(M.iron,gx0-0.06,gx0,ySill,yHead,zGlass,zGlass+0.07,{skip:'btd'})
    acc.box(M.iron,gx1,gx1+0.06,ySill,yHead,zGlass,zGlass+0.07,{skip:'btd'})
    acc.box(M.iron,gx0,gx1,yHead-0.09,yHead,zGlass,zGlass+0.07,{skip:'btd'})
    acc.box(M.iron,mx-0.035,mx+0.035,ySill,yHead,zGlass,zGlass+0.06,{skip:'btd'})
    if(lod===0)acc.box(M.iron,gx0,gx1,2.34,2.40,zGlass,zGlass+0.055,{skip:'bt'})
    const data=(Math.round(b.d0*3)+i*2+(b.tone||0))%8
    acc.coolPane(gx0+0.01,gx1-0.01,ySill+0.02,yHead-0.09,zGlass-0.01,data)
  }
  if(lod===0){
    const ci=Math.floor(n/2),mx=-W/2+(ci+0.5)*bayW,cw=Math.min(W/2-0.3,bayW*1.85)
    acc.box(M.iron,mx-cw/2,mx+cw/2,3.08,3.18,zFront,zFront+0.42,{skip:'b'})
    acc.box(M.steel,mx-cw/2+0.04,mx+cw/2-0.04,3.05,3.08,zFront,zFront+0.40,{skip:'b'})
    for(const dx of [-0.16,0.16])acc.box(M.gold,mx+dx-0.028,mx+dx+0.028,0.95,1.58,zGlass+0.075,zGlass+0.105,{skip:'btd'})
  }
}
function ctop(rects,y){
  // top of the window row that starts at y
  let m=y
  for(const r of rects)if(Math.abs(r.y0-y)<0.06)m=Math.max(m,r.y1)
  return m+0.10
}

function addWarehouse(acc,kit,asset,b,F,ctx,lod){
  const W=F.W,H=b.H||kit.assets[asset]?.H||10
  const wallMat=/painted/.test(asset)?M.painted:(/brick/.test(asset)?M.brickStock:M.painted)
  const stone=M.trimCream
  const rects=upperWindowRects(kit,asset,3.3).filter(r=>r.x1-r.x0>=0.45&&r.y1-r.y0>=0.75)
  // Brick/stone string courses and pier strips break the big wall slabs.
  const yBand=Math.min(H-1.0,Math.max(5.0,4.95))
  if(H>5.6)acc.box(stone,-W/2+0.06,W/2-0.06,yBand,yBand+0.16,0,0.14,{skip:'b'})
  const nBay=Math.max(3,Math.round(W/4.6))
  for(let i=1;i<nBay;i++){
    const x=-W/2+(i/nBay)*W
    acc.box(wallMat,x-0.24,x+0.24,yBand+0.16,H-0.42,0,0.08,{skip:'b'})
    acc.box(stone,x-0.30,x+0.30,H-0.58,H-0.42,0,0.16,{skip:'b'})
  }
  for(const r of rects){
    windowSurround(acc,stone,r.x0,r.x1,r.y0,r.y1,r.z1,lod,{margin:0.12,jamb:0.15,head:0.18,sill:0.12,proj:0.18})
    if(lod===0){
      // brick/stone lintel beam over the industrial opening: front + soffit
      const z=Math.max(0,r.z1-0.12),zf=z+0.23,ya=r.y1+0.18,yb=r.y1+0.34
      acc.quad(stone,[[r.x0-0.28,ya,zf],[r.x1+0.28,ya,zf],[r.x1+0.28,yb,zf],[r.x0-0.28,yb,zf]],[0,0,1])
      acc.quad(stone,[[r.x0-0.28,ya,z],[r.x1+0.28,ya,z],[r.x1+0.28,ya,zf],[r.x0-0.28,ya,zf]],[0,-1,0])
    }
  }
  // Top cornice + roof vents/stacks; a big painted hoarding band on the rail shed.
  acc.box(stone,-W/2+0.05,W/2-0.05,H-0.36,H-0.18,0,0.24,{skip:'b'})
  acc.box(wallMat,-W/2+0.10,W/2-0.10,H-0.62,H-0.36,0,0.12,{skip:'b'})
  if(lod===0){
    const n=Math.max(6,Math.round(W/0.85))
    for(let i=1;i<n;i++){
      const x=-W/2+0.3+(i/n)*(W-0.6)
      acc.quad(stone,[[x-0.08,H-0.72,0.16],[x+0.08,H-0.72,0.16],[x+0.08,H-0.62,0.16],[x-0.08,H-0.62,0.16]],[0,0,1])
    }
  }
  const stacks=nBay>=5?[-W*0.28,W*0.05,W*0.30]:[-W*0.22,W*0.24]
  roofStacks(acc,wallMat,stone,M.terracotta,F,stacks,H,lod)
  if(/rail_shed/.test(asset)&&H>8){
    // long low roof monitor (clerestory silhouette) behind the parapet
    acc.box(wallMat,-W*0.30,W*0.30,H+0.15,H+0.85,-4.6,-2.8,{back:true})
    acc.box(stone,-W*0.32,W*0.32,H+0.85,H+1.0,-4.68,-2.72,{back:true})
  }
}

function addResidentialSigns(acc,ctx,rows,blocksById,lod){
  if(lod!==0||!rows?.length)return
  for(const row of rows){
    if(row.kind!=='W'&&row.kind!=='N')continue
    const b=blocksById.get(row.blockId)
    if(!b)continue
    const asset=b.asset||''
    if(/^docklands|^canary_wharf/.test(asset))continue
    const sc=surfaceCodeForBlock(ctx.chunk,b)
    if(sc===2||sc===3)continue
    const rng=rngFor('sign|'+row.blockId+'|'+row.bayIndex)
    if(rng()>0.18)continue
    const pal=tonePalette(districtArchitectureTone(ctx.chunk,b))
    const mat=pal.paints[Math.floor(rng()*pal.paints.length)%pal.paints.length]
    const x=row.bayCentreX-row.width/2+0.08
    hangingSign(acc,mat,M.iron,x,3.74,1.04,lod)
  }
}

// ------------------------------------------------------------------ infill bays
function infillShop(acc,F,row,opts,lod){
  const rng=rngFor('infill|'+row.blockId+'|'+row.bayIndex)
  const W=row.width,xc=row.bayCentreX,x0=xc-W/2,x1=xc+W/2
  const city=/city_office/.test(opts.asset||'')
  const pal=tonePalette(opts.tone||'north')
  const paint=pal.paints[Math.floor(rng()*pal.paints.length)%pal.paints.length]
  const boardCol=pal.boardCols[Math.floor(rng()*pal.boardCols.length)%pal.boardCols.length]
  rng()
  const lit=rng()<0.62
  rng()
  // Door side, pane count and frame rhythm vary per bay.
  const doorLeft=rng()<0.5
  const pil=0.16,doorW=W>3?0.86:0.78
  const doorX0=doorLeft?x0+pil+0.05:x1-pil-0.05-doorW,doorX1=doorX0+doorW
  const winX0=doorLeft?doorX1+0.10:x0+pil+0.05
  const winX1=doorLeft?x1-pil-0.05:doorX0-0.10
  const gw=winX1-winX0
  const panes=gw>1.85&&rng()<0.55?3:gw>1.30?2:1
  if(lod===1){
    // Far LOD: flat pilasters, stall riser, panes, door, fascia, board.
    acc.quad(paint,[[x0,0.10,0.48],[x0+pil,0.10,0.48],[x0+pil,3.34,0.48],[x0,3.34,0.48]],[0,0,1])
    acc.quad(paint,[[x1-pil,0.10,0.48],[x1,0.10,0.48],[x1,3.34,0.48],[x1-pil,3.34,0.48]],[0,0,1])
    acc.quad(M.wood,[[winX0,0.10,0.50],[winX1,0.10,0.50],[winX1,0.70,0.50],[winX0,0.70,0.50]],[0,0,1])
    const px0=winX0+0.06,px1=winX1-0.06,gapM=0.075,paneW=(px1-px0-gapM*(panes-1))/panes
    for(let i=0;i<panes;i++){
      const a=px0+i*(paneW+gapM),b=a+paneW
      if(lit&&acc.glowPane(a,b,0.76,2.49,0.36,Math.floor(rng()*8))){/* lit */}
      else acc.quad(M.glass,[[a,0.76,0.36],[b,0.76,0.36],[b,2.49,0.36],[a,2.49,0.36]],[0,0,1])
    }
    acc.quad(paint,[[doorX0,0.10,0.30],[doorX1,0.10,0.30],[doorX1,2.50,0.30],[doorX0,2.50,0.30]],[0,0,1])
    acc.quad(paint,[[x0,2.80,0.52],[x1,2.80,0.52],[x1,3.36,0.52],[x0,3.36,0.52]],[0,0,1])
    const sw1=Math.min(W-0.8,W>3?1.9:1.35)
    acc.quad(boardCol,[[xc-sw1/2,2.91,0.56],[xc+sw1/2,2.91,0.56],[xc+sw1/2,3.25,0.56],[xc-sw1/2,3.25,0.56]],[0,0,1])
    return
  }
  // threshold step: front + top
  acc.quad(M.trimCream,[[x0+0.04,0.0,0.56],[x1-0.04,0.0,0.56],[x1-0.04,0.10,0.56],[x0+0.04,0.10,0.56]],[0,0,1])
  // pilasters and plinths: flat painted/stone faces instead of boxes
  const pz=0.48
  acc.quad(paint,[[x0,0.10,pz],[x0+pil,0.10,pz],[x0+pil,3.34,pz],[x0,3.34,pz]],[0,0,1])
  acc.quad(paint,[[x1-pil,0.10,pz],[x1,0.10,pz],[x1,3.34,pz],[x1-pil,3.34,pz]],[0,0,1])
  // stall riser and sill front (stall riser stays a raised solid panel)
  acc.quad(M.wood,[[winX0,0.10,0.50],[winX1,0.10,0.50],[winX1,0.62,0.50],[winX0,0.62,0.50]],[0,0,1])
  const sillMat=city?M.trimCream:M.cream
  acc.quad(sillMat,[[winX0-0.04,0.58,0.55],[winX1+0.04,0.58,0.55],[winX1+0.04,0.70,0.55],[winX0-0.04,0.70,0.55]],[0,0,1])
  // display glass at z=.36 behind frame at z=.52: deep reveal, 2-3 panes
  const gy0=0.70,gy1=2.55,gz=0.36
  const px0=winX0+0.06,px1=winX1-0.06,gapM=0.075
  const paneW=(px1-px0-gapM*(panes-1))/panes
  for(let i=0;i<panes;i++){
    const a=px0+i*(paneW+gapM),b=a+paneW
    if(lit&&acc.glowPane(a,b,gy0+0.06,gy1-0.06,gz,Math.floor(rng()*8))){/* lit */}
    else acc.quad(M.glass,[[a,gy0+0.04,gz],[b,gy0+0.04,gz],[b,gy1-0.04,gz],[a,gy1-0.04,gz]],[0,0,1])
  }
  // flat frame quads and glazing bars over the recessed glass
  const fz1=0.52
  acc.quad(paint,[[winX0,gy0,fz1],[winX0+0.08,gy0,fz1],[winX0+0.08,gy1,fz1],[winX0,gy1,fz1]],[0,0,1])
  acc.quad(paint,[[winX1-0.08,gy0,fz1],[winX1,gy0,fz1],[winX1,gy1,fz1],[winX1-0.08,gy1,fz1]],[0,0,1])
  acc.quad(paint,[[winX0,gy1,fz1],[winX1,gy1,fz1],[winX1,gy1+0.10,fz1],[winX0,gy1+0.10,fz1]],[0,0,1])
  for(let i=1;i<panes;i++){
    const mx=px0+i*(paneW+gapM)-gapM/2
    acc.quad(paint,[[mx-0.035,gy0,0.50],[mx+0.035,gy0,0.50],[mx+0.035,gy1,0.50],[mx-0.035,gy1,0.50]],[0,0,1])
  }
  acc.quad(paint,[[winX0,1.92,0.50],[winX1,1.92,0.50],[winX1,1.99,0.50],[winX0,1.99,0.50]],[0,0,1])
  // recessed door leaf sits at z=.22 behind the frame plane
  acc.quad(paint,[[doorX0,0.10,0.22],[doorX1,0.10,0.22],[doorX1,2.50,0.22],[doorX0,2.50,0.22]],[0,0,1])
  if(lit&&acc.glowPane(doorX0+0.12,doorX1-0.12,2.50,2.64,0.34,Math.floor(rng()*8))){/* lit */}
  else acc.quad(M.glass,[[doorX0+0.12,2.50,0.34],[doorX1-0.12,2.50,0.34],[doorX1-0.12,2.64,0.34],[doorX0+0.12,2.64,0.34]],[0,0,1])
  // fascia, sign board, lettering, cornice
  acc.quad(paint,[[x0,2.80,0.52],[x1,2.80,0.52],[x1,3.36,0.52],[x0,3.36,0.52]],[0,0,1])
  const sw=Math.min(W-0.8,W>3?1.9:1.35)
  acc.quad(boardCol,[[xc-sw/2,2.91,0.56],[xc+sw/2,2.91,0.56],[xc+sw/2,3.25,0.56],[xc-sw/2,3.25,0.56]],[0,0,1])
  if(lod===0){
    const n=Math.min(2,W>3?3+Math.floor(rng()*3):2+Math.floor(rng()*2))
    const lw=W>3?0.20:0.17,lz=0.565
    const letterMat=rng()<0.7?M.gold:M.cream
    for(let i=0;i<n;i++){
      const lx=xc-sw/2+0.18+i*((sw-0.36-lw)/(n-1||1))
      acc.quad(letterMat,[[lx,3.01,lz],[lx+lw,3.01,lz],[lx+lw,3.12,lz],[lx,3.12,lz]],[0,0,1])
    }
  }
  const cornMat=city?M.trimCream:M.cream
  acc.quad(cornMat,[[x0-0.03,3.34,0.62],[x1+0.03,3.34,0.62],[x1+0.03,3.46,0.62],[x0-0.03,3.46,0.62]],[0,0,1])
}
function infillEntrance(acc,F,row,opts,lod){
  const rng=rngFor('ent|'+row.blockId+'|'+row.bayIndex)
  const W=row.width,xc=row.bayCentreX
  const wall=/stucco_bay/.test(opts.asset||'')
  const sur=wall?M.cream:M.trimCream
  const doorMat=rng()<0.5?M.oxblood:(rng()<0.5?M.green:M.wood)
  // step + flat stone cheeks and plinths
  acc.quad(M.trimCream,[[xc-W/2+0.06,0.0,0.58],[xc+W/2-0.06,0.0,0.58],[xc+W/2-0.06,0.12,0.58],[xc-W/2+0.06,0.12,0.58]],[0,0,1])
  for(const s of [-1,1]){
    const c0=s<0?xc-W/2+0.10:xc+W/2-0.52,c1=c0+0.42
    acc.quad(sur,[[c0,0.12,0.42],[c1,0.12,0.42],[c1,2.78,0.42],[c0,2.78,0.42]],[0,0,1])
    const p0=s<0?xc-W/2+0.06:xc+W/2-0.56,p1=p0+0.50
    acc.quad(M.trimCream,[[p0,0.12,0.48],[p1,0.12,0.48],[p1,0.55,0.48],[p0,0.55,0.48]],[0,0,1])
  }
  // entablature + cornice
  acc.quad(sur,[[xc-W/2+0.06,2.72,0.46],[xc+W/2-0.06,2.72,0.46],[xc+W/2-0.06,3.02,0.46],[xc-W/2+0.06,3.02,0.46]],[0,0,1])
  acc.quad(sur,[[xc-W/2+0.02,3.02,0.56],[xc+W/2-0.02,3.02,0.56],[xc+W/2-0.02,3.16,0.56],[xc-W/2+0.02,3.16,0.56]],[0,0,1])
  // door opening: frame quads + recessed leaf
  const dw=0.98,xa=xc-dw/2,xb=xc+dw/2
  acc.quad(sur,[[xa-0.09,0.12,0.48],[xa,0.12,0.48],[xa,2.48,0.48],[xa-0.09,2.48,0.48]],[0,0,1])
  acc.quad(sur,[[xb,0.12,0.48],[xb+0.09,0.12,0.48],[xb+0.09,2.48,0.48],[xb,2.48,0.48]],[0,0,1])
  acc.quad(sur,[[xa-0.09,2.48,0.48],[xb+0.09,2.48,0.48],[xb+0.09,2.66,0.48],[xa-0.09,2.66,0.48]],[0,0,1])
  acc.quad(doorMat,[[xa+0.06,0.12,0.20],[xb-0.06,0.12,0.20],[xb-0.06,2.30,0.20],[xa+0.06,2.30,0.20]],[0,0,1])
  // fanlight (some lit)
  if(rng()<0.72)acc.glowPane(xa+0.07,xb-0.07,2.32,2.46,0.26,Math.floor(rng()*8))
  else acc.quad(M.glass,[[xa+0.07,2.32,0.26],[xb-0.07,2.32,0.26],[xb-0.07,2.46,0.26],[xa+0.07,2.46,0.26]],[0,0,1])
  // wall lantern on one cheek (flat quads)
  const lx=xc+(W/2-0.30),ly=2.02
  acc.quad(M.iron,[[lx-0.08,ly+0.14,0.60],[lx+0.08,ly+0.14,0.60],[lx+0.08,ly+0.38,0.60],[lx-0.08,ly+0.38,0.60]],[0,0,1])
  acc.quad(M.gold,[[lx-0.11,ly-0.06,0.60],[lx+0.11,ly-0.06,0.60],[lx+0.11,ly+0.16,0.60],[lx-0.11,ly+0.16,0.60]],[0,0,1])
  acc.glowPane(lx-0.08,lx+0.08,ly-0.02,ly+0.12,0.61,Math.floor(rng()*8))
}

function infillWarehouse(acc,F,row,opts,lod){
  const rng=rngFor('infill|'+row.blockId+'|'+row.bayIndex)
  const W=row.width,xc=row.bayCentreX,x0=xc-W/2,x1=xc+W/2
  const variant=row.suggestedVariant||'warehouse_roller_shutter_v009'
  acc.quad(M.trimCream,[[x0+0.04,0.0,0.58],[x1-0.04,0.0,0.58],[x1-0.04,0.10,0.58],[x0+0.04,0.10,0.58]],[0,0,1])
  // piers as flat faces with stone plinth panels
  for(const s of [-1,1]){
    const xa=s<0?x0+0.04:x1-0.20
    acc.quad(M.brickDark,[[xa,0.10,0.48],[xa+0.16,0.10,0.48],[xa+0.16,3.34,0.48],[xa,3.34,0.48]],[0,0,1])
    acc.quad(M.trimCream,[[xa-0.02,0.02,0.54],[xa+0.18,0.02,0.54],[xa+0.18,0.55,0.54],[xa-0.02,0.55,0.54]],[0,0,1])
  }
  acc.quad(M.trimCream,[[x0+0.02,3.20,0.56],[x1-0.02,3.20,0.56],[x1-0.02,3.36,0.56],[x0+0.02,3.36,0.56]],[0,0,1])
  acc.quad(M.trimCream,[[x0+0.02,3.36,0.62],[x1-0.02,3.36,0.62],[x1-0.02,3.46,0.62],[x0+0.02,3.46,0.62]],[0,0,1])
  const ox0=x0+0.26,ox1=x1-0.26
  if(/pier_band/.test(variant)){
    acc.quad(M.slate,[[x0+0.20,0.10,0.22],[x1-0.20,0.10,0.22],[x1-0.20,3.20,0.22],[x0+0.20,3.20,0.22]],[0,0,1])
    acc.quad(M.trimCream,[[x0+0.44,0.60,0.28],[x1-0.44,0.60,0.28],[x1-0.44,2.90,0.28],[x0+0.44,2.90,0.28]],[0,0,1])
    const cx=(x0+x1)/2
    acc.quad(M.iron,[[cx-0.44,0.60,0.34],[cx+0.44,0.60,0.34],[cx+0.44,0.70,0.34],[cx-0.44,0.70,0.34]],[0,0,1])
    acc.quad(M.iron,[[cx-0.44,2.06,0.34],[cx+0.44,2.06,0.34],[cx+0.44,2.16,0.34],[cx-0.44,2.16,0.34]],[0,0,1])
    acc.quad(M.iron,[[cx-0.05,0.70,0.34],[cx+0.05,0.70,0.34],[cx+0.05,2.06,0.34],[cx-0.05,2.06,0.34]],[0,0,1])
    acc.quad(M.glass,[[cx-0.38,2.35,0.30],[cx+0.38,2.35,0.30],[cx+0.38,2.95,0.30],[cx-0.38,2.95,0.30]],[0,0,1])
    return
  }
  if(/loading_bay/.test(variant)){
    // lit loading bay with half-raised shutter and dock platform
    acc.quad(M.trimCream,[[x0+0.14,0.10,0.62],[x1-0.14,0.10,0.62],[x1-0.14,0.26,0.62],[x0+0.14,0.26,0.62]],[0,0,1])
    const mid=(x0+x1)/2
    acc.glowPane(ox0+0.04,mid-0.06,0.28,1.95,0.14,Math.floor(rng()*8))
    acc.glowPane(mid+0.06,ox1-0.04,0.28,1.95,0.14,Math.floor(rng()*8))
    acc.quad(M.iron,[[mid-0.06,0.26,0.30],[mid+0.06,0.26,0.30],[mid+0.06,1.95,0.30],[mid-0.06,1.95,0.30]],[0,0,1])
    for(const zz of [1.95,2.22,2.48,2.72]){
      acc.quad(M.steel,[[ox0,zz,0.40],[ox1,zz,0.40],[ox1,zz+0.16,0.40],[ox0,zz+0.16,0.40]],[0,0,1])
    }
    acc.quad(M.iron,[[x0+0.18,2.86,0.46],[x1-0.18,2.86,0.46],[x1-0.18,3.08,0.46],[x0+0.18,3.08,0.46]],[0,0,1])
    return
  }
  if(/goods_door/.test(variant)){
    acc.quad(M.wood,[[ox0,0.10,0.34],[ox1,0.10,0.34],[ox1,2.90,0.34],[ox0,2.90,0.34]],[0,0,1])
    const mid=(ox0+ox1)/2
    acc.quad(M.iron,[[mid-0.04,0.10,0.40],[mid+0.04,0.10,0.40],[mid+0.04,2.90,0.40],[mid-0.04,2.90,0.40]],[0,0,1])
    for(const yy of [0.55,1.45,2.35]){
      acc.quad(M.iron,[[ox0+0.05,yy,0.42],[mid-0.10,yy,0.42],[mid-0.10,yy+0.11,0.42],[ox0+0.05,yy+0.11,0.42]],[0,0,1])
      acc.quad(M.iron,[[mid+0.10,yy,0.42],[ox1-0.05,yy,0.42],[ox1-0.05,yy+0.11,0.42],[mid+0.10,yy+0.11,0.42]],[0,0,1])
    }
    acc.quad(M.wood,[[ox0-0.10,2.90,0.48],[ox1+0.10,2.90,0.48],[ox1+0.10,3.06,0.48],[ox0-0.10,3.06,0.48]],[0,0,1])
    return
  }
  // roller shutter: flat curtain + thin lath bars, guides, header and hazard strip
  acc.quad(M.slate,[[ox0,0.10,0.34],[ox1,0.10,0.34],[ox1,2.92,0.34],[ox0,2.92,0.34]],[0,0,1])
  for(let y=0.30;y<2.86;y+=0.42){
    acc.quad(M.steel,[[ox0+0.02,y,0.38],[ox1-0.02,y,0.38],[ox1-0.02,y+0.08,0.38],[ox0+0.02,y+0.08,0.38]],[0,0,1])
  }
  acc.quad(M.iron,[[ox0-0.07,0.10,0.44],[ox0+0.02,0.10,0.44],[ox0+0.02,2.96,0.44],[ox0-0.07,2.96,0.44]],[0,0,1])
  acc.quad(M.iron,[[ox1-0.02,0.10,0.44],[ox1+0.07,0.10,0.44],[ox1+0.07,2.96,0.44],[ox1-0.02,2.96,0.44]],[0,0,1])
  acc.quad(M.steel,[[ox0-0.05,2.84,0.50],[ox1+0.05,2.84,0.50],[ox1+0.05,3.04,0.50],[ox0-0.05,3.04,0.50]],[0,0,1])
  acc.quad(M.yellow,[[x0+0.26,0.10,0.58],[x1-0.26,0.10,0.58],[x1-0.26,0.22,0.58],[x0+0.26,0.22,0.58]],[0,0,1])
}

function addV007Infill(acc,ctx,lod){
  const {unplaced,blocksById,kit}=ctx
  for(const row of unplaced||[]){
    const b=blocksById.get(row.blockId)
    if(!b)continue
    const asset=b.asset||row.blockAsset||''
    const F=frameFor(b,0.06)
    const sc=surfaceCodeForBlock(ctx.chunk,b)
    if(sc===2||sc===3)continue
    if(/^docklands|^canary_wharf/.test(asset))infillWarehouse(acc,F,row,{asset},lod)
    else if(row.kind==='E'||/^entrance_/.test(row.suggestedVariant||''))infillEntrance(acc,F,row,{asset},lod)
    else infillShop(acc,F,row,{asset,tone:districtArchitectureTone(ctx.chunk,b)},lod)
  }
}

// Build the architecture overlay for one v007 chunk. Returns {lod0,lod1,tris}.
export function buildV007Architecture({chunk,blocks,kit,v009,useV008=true}){
  const out=[{},{}]
  let tris0=0,tris1=0,infill=0
  const blocksById=new Map(blocks.map(b=>[b.id,b]))
  for(const lod of [0,1]){
    // Use one accumulator per LOD across all blocks in the chunk.
    const arch=new Arch(frameFor({d0:0,d1:1,side:1,front:9},0.06),useV008)
      for(const b of blocks){
      const asset=b.asset||''
      const F=frameFor(b,0.06)
      // Point the accumulator at this block's frame (single-threaded builder).
      arch.F=F
      const code=surfaceCodeForBlock(chunk,b)
      arch.code=code
      arch.tone=code>0&&Number.isFinite(b.tone)?b.tone:0
      if(/^(mansion_block|stucco_bay)/.test(asset))addResidential(arch,kit,asset,b,F,{chunk},lod)
      else if(/^city_office|^canary_wharf/.test(asset)){
        addOffice(arch,kit,asset,b,F,{chunk},lod)
        if(code===2&&/^city_office_stone/.test(asset))addCityLobby(arch,kit,asset,b,F,{chunk},lod)
      }
      else if(/^docklands/.test(asset))addWarehouse(arch,kit,asset,b,F,{chunk},lod)
    }
    if(lod===0&&v009?.placed?.length){
      // Mayfair edge: small brass entrance plaques on the new cream/green fronts.
      for(const row of v009.placed){
        const b=blocksById.get(row.blockId)
        if(!b||surfaceCodeForBlock(chunk,b)!==1)continue
        if(rngFor('plaque|'+row.blockId+'|'+row.bayIndex)()>0.58)continue
        arch.F=frameFor(b,0.06)
        arch.code=1;arch.tone=Number.isFinite(b.tone)?b.tone:0
        const x=row.bayCentreX-row.width/2+0.21
        arch.quad(M.gold,[[x-0.085,1.545,0.545],[x+0.085,1.545,0.545],[x+0.085,1.695,0.545],[x-0.085,1.695,0.545]],[0,0,1])
        arch.quad(M.dark,[[x-0.085,1.695,0.547],[x+0.085,1.695,0.547],[x+0.085,1.715,0.547],[x-0.085,1.715,0.547]],[0,0,1])
      }
    }
    if(lod===0)addResidentialSigns(arch,{chunk},v009?.placed||[],blocksById,lod)
    addResidentialSigns(arch,{chunk},v009?.unplaced||[],blocksById,lod)
    if(lod===0&&v009?.unplaced?.length){
      const before=arch.tris
      addV007Infill(arch,{chunk,unplaced:v009.unplaced,blocksById,kit},lod)
      if(lod===0)infill+=arch.tris-before
    }
    out[lod]=arch.geometryMap()
    if(lod===0)tris0=arch.tris;else tris1=arch.tris
  }
  return {lods:out,tris:{lod0:tris0,lod1:tris1},infillTris:infill}
}

// ------------------------------------------------------------------ v001 terrace details
const V1_HOUSES=[[3.6,3],[3.4,3],[3.6,2],[3.2,3],[3.6,2],[3.4,3],[3.6,3]]

// Ground-floor shopfront row for the v001 terraces. Real geometry: stone
// piers, stall riser with raised panels, recessed display window with deep
// reveal and glazing bars, recessed panelled door with fanlight, fascia with
// sign board and cornice, some awnings. Layout and profile vary per bay.
// Painted sash details per house: pale frames dominate with muted wood,
// dark green and slate accents. Blinds and curtains reuse trim atlas cells.
const V1_FRAME_MATS=[M.white,M.cream,M.wood,M.green,M.slate,M.white,M.cream,M.dark]
const V1_STONE_MATS=[M.trimCream,M.trimCream,M.cream,M.trimStone]
const V1_BLIND_MATS=[M.cream,M.trimStone,M.board,M.wood]
const V1_STYLE_SETS=[[0,1,2,3,1,2,0],[2,3,0,1,2,3,1],[1,0,3,2,0,3,2]]

function upperWindowDressing(acc,o){
  const {x0,x1,y0,y1,z,frame,blind,lit,data,curtain,r1,r2,style}=o
  const ix0=x0+0.065,ix1=x1-0.065,iy0=y0+0.065,iy1=y1-0.06
  if(ix1-ix0<0.25||iy1-iy0<0.35)return
  if(lit)acc.glowPane(ix0,ix1,iy0,iy1,z,data)
  else acc.quad(M.glass,[[ix0,iy0,z],[ix1,iy0,z],[ix1,iy1,z],[ix0,iy1,z]],[0,0,1])
  // curtain / blind layer just in front of the glass
  const zc=z+0.005,cw=ix1-ix0,ch=iy1-iy0
  if(curtain===1){
    const bh=ch*(0.28+0.26*r1)
    acc.quad(blind,[[ix0,iy1-bh,zc],[ix1,iy1-bh,zc],[ix1,iy1,zc],[ix0,iy1,zc]],[0,0,1])
  }else if(curtain===2){
    const side=cw*(0.18+0.11*r1)
    acc.quad(blind,[[ix0,iy0,zc],[ix0+side,iy0,zc],[ix0+side,iy1,zc],[ix0,iy1,zc]],[0,0,1])
    acc.quad(blind,[[ix1-side,iy0,zc],[ix1,iy0,zc],[ix1,iy1,zc],[ix1-side,iy1,zc]],[0,0,1])
  }else if(curtain===3){
    const gap=cw*0.07
    acc.quad(blind,[[ix0+gap,iy0,zc],[ix1-gap,iy0,zc],[ix1-gap,iy1,zc],[ix0+gap,iy1,zc]],[0,0,1])
  }
  // sash frame and glazing bars in front of glass and fabric
  const zf=z+0.015,cx=(ix0+ix1)/2,my=iy0+ch*(style===2?0.50:0.52)
  const bar=(xa,ya,xb,yb)=>acc.quad(frame,[[xa,ya,zf],[xb,ya,zf],[xb,yb,zf],[xa,yb,zf]],[0,0,1])
  bar(ix0,iy0,ix0+0.045,iy1);bar(ix1-0.045,iy0,ix1,iy1)
  bar(ix0,iy1-0.045,ix1,iy1);bar(ix0,iy0,ix1,iy0+0.045)
  bar(cx-0.026,iy0+0.045,cx+0.026,iy1-0.045)
  bar(ix0+0.045,my-0.026,ix1-0.045,my+0.026)
  if(style===1||style===3){
    const dx=(ix1-ix0)/3
    for(const x of [ix0+dx,ix1-dx])bar(x-0.018,iy0+0.045,x+0.018,my-0.026)
  }
}

// Per-bay shop plan shared by LOD0 and LOD1 so both agree on style, paint,
// board, door side and pane count.
function v001BayPlan(seedKey,j,W,bays,bayW,pierHalf,tone='north'){
  const rng=rngFor(seedKey+'|v1shop|'+j)
  const pal=tonePalette(tone)
  const xb=-W/2+(j+0.5)*bayW
  const x0=-W/2+j*bayW+pierHalf,x1=-W/2+(j+1)*bayW-pierHalf
  const w=x1-x0
  const style=Math.floor(rng()*4)
  const paint=pal.paints[Math.floor(rng()*pal.paints.length)]
  const board=pal.boards[Math.floor(rng()*pal.boards.length)]
  const lit=rng()<(style===2||style===3?0.52:0.68)
  const frameMat=style===3?M.cream:paint
  const doorMat=[M.oxblood,M.green,M.wood,M.dark][style]
  const doorLeft=rngFor(seedKey+'|door|'+j)()<0.5
  const doorW=0.82+rngFor(seedKey+'|doorw|'+j)()*0.10
  const doorX0=doorLeft?x0+0.05:x1-0.05-doorW,doorX1=doorX0+doorW
  const winX0=doorLeft?doorX1+0.10:x0+0.06,winX1=doorLeft?x1-0.06:doorX0-0.10
  const gw=winX1-winX0
  const prng=rngFor(seedKey+'|panes|'+j)
  const panes=gw>1.6?(style===1||style===3||prng()<0.55?3:2):gw>1.25?2:1
  return {style,paint,board,lit,frameMat,doorMat,doorLeft,doorW,doorX0,doorX1,winX0,winX1,gw,panes,x0,x1,w,xb}
}

function shopSignBoard(acc,board,x0,x1,xb,w,style,seedKey){
  const rng=rngFor(seedKey)
  const sw=Math.min(Math.max(0.9,w-0.42),1.56+style*0.08+rng()*0.34)
  const room=Math.max(0,(w-sw)/2-0.05)
  const sx0=xb-sw/2+(rng()*2-1)*Math.min(0.14,room)
  const sx1=sx0+sw
  const sy0=2.85+rng()*0.025,sy1=3.19+rng()*0.02
  acc.box(board.bg,sx0,sx1,sy0,sy1,0.58,0.62,{skip:'b'})
  const z=0.626,ink=board.ink
  if(board.kind===0){
    // Blank board with a thin painted edge beading.
    for(const yy of [sy0+0.055,sy1-0.08]){
      acc.quad(ink,[[sx0+0.07,yy,z],[sx1-0.07,yy,z],[sx1-0.07,yy+0.025,z],[sx0+0.07,yy+0.025,z]],[0,0,1])
    }
    return
  }
  if(board.kind===3){
    // Patterned board: border, square emblem and two rows of small letter blocks.
    for(const yy of [sy0+0.04,sy1-0.075]){
      acc.quad(ink,[[sx0+0.05,yy,z],[sx1-0.05,yy,z],[sx1-0.05,yy+0.035,z],[sx0+0.05,yy+0.035,z]],[0,0,1])
    }
    const eh=(sy1-sy0)-0.18,ey=(sy0+sy1)/2-eh/2,ex=sx0+0.15
    acc.quad(ink,[[ex,ey,z],[ex+eh,ey,z],[ex+eh,ey+eh,z],[ex,ey+eh,z]],[0,0,1])
    const tx0=ex+eh+0.12,tx1=sx1-0.13
    if(tx1-tx0>0.28){
      for(let row=0;row<2;row++){
        const yy=ey+(row===0?eh*0.58:0),bh=eh*0.28
        let xx=tx0
        const blocks=2+Math.floor(rng()*3)
        for(let bi=0;bi<blocks&&xx<tx1-0.06;bi++){
          const bw=Math.min(tx1-xx,(tx1-tx0)/(blocks+0.7))
          acc.quad(ink,[[xx,yy,z],[xx+bw,yy,z],[xx+bw,yy+bh,z],[xx,yy+bh,z]],[0,0,1])
          xx+=bw*1.42
        }
      }
    }
    return
  }
  const n=board.kind===2?3+Math.floor(rng()*3):2+Math.floor(rng()*4)
  const lw=Math.min(0.16,Math.max(0.085,(sw-0.46)/(n*1.62)))
  const lh=0.072+rng()*0.032
  const ly=(sy0+sy1)/2-lh/2+(rng()*2-1)*0.012
  const gap=0.06+rng()*0.03
  const wordGap=board.kind===2?0.10+rng()*0.10:0
  const gapAt=board.kind===2?Math.floor(n/2):-1
  const total=n*lw+(n-1)*gap+wordGap
  let x=Math.max(sx0+0.14,Math.min(sx1-0.14-total,sx0+(sw-total)/2+(rng()*2-1)*0.08))
  for(let i=0;i<n;i++){
    if(i===gapAt)x+=wordGap
    acc.quad(ink,[[x,ly,z],[x+lw,ly,z],[x+lw,ly+lh,z],[x,ly+lh,z]],[0,0,1])
    x+=lw+gap
  }
}

function v001ShopRow(acc,W,lod,seedKey,matStone,tone='north'){
  const bays=Math.max(3,Math.round(W/3.486)),bayW=W/bays
  const pierHalf=0.155
  const pal=tonePalette(tone)
  if(lod===1){
    for(let j=0;j<=bays;j++){
      const xb=-W/2+j*bayW
      const x0=Math.max(-W/2,xb-pierHalf),x1=Math.min(W/2,xb+pierHalf)
      acc.box(matStone,x0,x1,0.12,3.34,0,0.56,{skip:'btd'})
    }
    for(let j=0;j<bays;j++){
      const p=v001BayPlan(seedKey,j,W,bays,bayW,pierHalf,tone)
      acc.quad(p.frameMat,[[p.winX0,0.10,0.50],[p.winX1,0.10,0.50],[p.winX1,0.62,0.50],[p.winX0,0.62,0.50]],[0,0,1])
      const px0=p.winX0+0.03,px1=p.winX1-0.03,gapM=0.06,pw=(px1-px0-gapM*(p.panes-1))/p.panes
      for(let i=0;i<p.panes;i++){
        const a=px0+i*(pw+gapM),b=a+pw
        if(p.lit&&acc.glowPane(a,b,0.72,2.46,0.40,(j*3+i)&7)){/* lit */}
        else acc.quad(M.glass,[[a,0.72,0.40],[b,0.72,0.40],[b,2.46,0.40],[a,2.46,0.40]],[0,0,1])
      }
      acc.quad(p.doorMat,[[p.doorX0,0.10,0.32],[p.doorX1,0.10,0.32],[p.doorX1,2.50,0.32],[p.doorX0,2.50,0.32]],[0,0,1])
      acc.quad(p.frameMat,[[p.x0,2.56,0.60],[p.x1,2.56,0.60],[p.x1,3.34,0.60],[p.x0,3.34,0.60]],[0,0,1])
      const sw=Math.min(p.w-0.5,2.1+p.style*0.07),sx0=p.xb-sw/2
      acc.quad(p.board.bg,[[sx0,2.86,0.62],[sx0+sw,2.86,0.62],[sx0+sw,3.20,0.62],[sx0,3.20,0.62]],[0,0,1])
      acc.box(matStone,p.x0-0.06,p.x1+0.06,3.34,3.46,0,0.66,{skip:'bt'})
    }
    return
  }
  for(let j=0;j<=bays;j++){
    const xb=-W/2+j*bayW
    const x0=Math.max(-W/2,xb-pierHalf),x1=Math.min(W/2,xb+pierHalf)
    acc.box(matStone,x0,x1,0.12,3.16,0,0.58,{skip:'btd'})
    acc.box(matStone,x0-0.025,x1+0.025,0.02,0.58,0,0.64,{skip:'bt'})
    acc.box(matStone,x0-0.035,x1+0.035,3.16,3.36,0,0.65,{skip:'bt'})
  }
  for(let j=0;j<bays;j++){
    const p=v001BayPlan(seedKey,j,W,bays,bayW,pierHalf,tone)
    const {style,paint,board,lit,frameMat,doorMat,doorX0,doorX1,winX0,winX1,gw,panes,x0,x1,xb}=p
    // threshold step
    acc.box(M.trimCream,x0-0.02,x1+0.02,0.0,0.10,0,0.68,{skip:'b'})
    // stall riser with raised fielded panels
    acc.box(frameMat,winX0,winX1,0.10,0.62,0,0.50,{skip:'bt'})
    {
      const nPan=style%2===0?2:1
      const pxa=winX0+0.13,pxb=winX1-0.13,pgap=0.08
      const pw=(pxb-pxa-pgap*(nPan-1))/nPan
      if(pw>0.12)for(let pi=0;pi<nPan;pi++){
        const a=pxa+pi*(pw+pgap)
        acc.box(frameMat,a,a+pw,0.17,0.55,0.50,0.53,{skip:'btd'})
      }
    }
    acc.box(M.cream,winX0-0.05,winX1+0.05,0.58,0.72,0,0.62,{skip:'bt'})
    // display glass at z=.34 behind a frame at z=.58: 0.24 m deep reveal
    const gy0=0.72,gy1=2.46,gz=0.34,fz0=0.34,fz1=0.58
    const px0=winX0+0.07,px1=winX1-0.07,gapM=0.06
    const paneW=Math.max(0.1,(px1-px0-gapM*(panes-1))/panes)
    const lrng=rngFor(seedKey+'|v1lit|'+j)
    for(let i=0;i<panes;i++){
      const a=px0+i*(paneW+gapM),b=a+paneW
      const paneLit=lit&&(i===0||lrng()<0.62)
      if(paneLit&&acc.glowPane(a,b,gy0+0.05,gy1-0.05,gz,Math.floor(rngFor(seedKey+'|v1litd|'+j+'|'+i)()*8))){/* lit */}
      else acc.quad(M.glass,[[a,gy0+0.05,gz],[b,gy0+0.05,gz],[b,gy1-0.05,gz],[a,gy1-0.05,gz]],[0,0,1])
    }
    // glazing frame: jambs, head, bottom rail, mullions, transom
    acc.box(frameMat,winX0,winX0+0.07,gy0,gy1,fz0,fz1,{skip:'btd'})
    acc.box(frameMat,winX1-0.07,winX1,gy0,gy1,fz0,fz1,{skip:'btd'})
    acc.box(frameMat,winX0,winX1,gy1,gy1+0.10,0,0.60,{skip:'bt'})
    acc.box(frameMat,winX0+0.07,winX1-0.07,gy0-0.02,gy0+0.07,fz0,fz1-0.015,{skip:'bt'})
    for(let i=1;i<panes;i++){
      const mx=px0+i*(paneW+gapM)-gapM/2
      acc.box(frameMat,mx-0.028,mx+0.028,gy0+0.07,gy1,fz0,fz1-0.03,{skip:'btd'})
    }
    const ty=style===2?1.78:1.98
    acc.box(frameMat,winX0+0.07,winX1-0.07,ty,ty+0.065,fz0,fz1-0.015,{skip:'bt'})
    if(style===1||style===2){
      const mid=(px0+px1)/2
      acc.box(frameMat,mid-0.022,mid+0.022,ty+0.065,gy1,fz0,fz1-0.03,{skip:'btd'})
    }
    // recessed entry: frame at the wall face, panelled leaf at z=.22
    acc.box(frameMat,doorX0-0.08,doorX0,0.10,2.56,0,0.60,{skip:'btd'})
    acc.box(frameMat,doorX1,doorX1+0.08,0.10,2.56,0,0.60,{skip:'btd'})
    const dz0=0.22,dz1=0.30
    acc.box(doorMat,doorX0,doorX1,0.10,2.46,dz0,dz1,{skip:'bt'})
    acc.box(frameMat,doorX0,doorX1,2.46,2.49,dz0,0.58,{skip:'bt'})
    {
      if(style===2){acc.box(doorMat,doorX0+0.11,doorX1-0.11,0.30,0.68,dz1,dz1+0.03,{skip:'btd'});acc.box(doorMat,doorX0+0.11,doorX1-0.11,0.76,1.30,dz1,dz1+0.03,{skip:'btd'})}
      else{acc.box(doorMat,doorX0+0.11,doorX1-0.11,0.30,1.02,dz1,dz1+0.03,{skip:'btd'});if(style===3)acc.box(doorMat,doorX0+0.11,doorX1-0.11,1.16,1.62,dz1,dz1+0.03,{skip:'btd'})}
      acc.box(M.gold,doorX1-0.20,doorX1-0.14,1.05,1.30,dz1,dz1+0.05,{skip:'btd'})
      acc.box(M.gold,doorX0+0.20,doorX1-0.20,0.66,0.73,dz1,dz1+0.035,{skip:'btd'})
    }
    // glazed upper leaf on some styles, plus fanlight
    if(style===0||style===1||(style===3&&lit)){
      const ux0=doorX0+0.12,ux1=doorX1-0.12,uy0=1.22,uy1=2.32,uz=dz1+0.015
      if(lit&&acc.glowPane(ux0,ux1,uy0,uy1,uz,Math.floor(rngFor(seedKey+'|v1dx|'+j)()*8))){/* lit */}
      else acc.quad(M.glass,[[ux0,uy0,uz],[ux1,uy0,uz],[ux1,uy1,uz],[ux0,uy1,uz]],[0,0,1])
      acc.box(doorMat,(ux0+ux1)/2-0.02,(ux0+ux1)/2+0.02,uy0,uy1,uz,uz+0.035,{skip:'btd'})
      acc.box(doorMat,ux0,ux1,1.74,1.79,uz,uz+0.035,{skip:'bt'})
    }
    if(lit&&acc.glowPane(doorX0+0.07,doorX1-0.07,2.49,2.56,0.36,Math.floor(rngFor(seedKey+'|v1fan|'+j)()*8))){/* lit */}
    else acc.quad(M.glass,[[doorX0+0.07,2.49,0.36],[doorX1-0.07,2.49,0.36],[doorX1-0.07,2.56,0.36],[doorX0+0.07,2.56,0.36]],[0,0,1])
    // fascia, sign board and cornice
    acc.box(frameMat,x0,x1,2.56,3.34,0,0.60,{skip:'bt'})
    shopSignBoard(acc,board,x0,x1,xb,p.w,style,seedKey+'|sign|'+j)
    acc.box(matStone,x0-0.06,x1+0.06,3.34,3.46,0,0.68,{skip:'bt'})
    acc.box(matStone,x0-0.02,x1+0.02,3.46,3.51,0,0.62,{skip:'btd'})
    if(style<2)for(const bx of [x0+0.16,x1-0.16])acc.box(matStone,bx-0.07,bx+0.07,3.20,3.34,0.48,0.66,{skip:'btd'})
    // Awnings: irregular on/off, striped or muted solid, varied drop and reach.
    const arng=rngFor(seedKey+'|awn|'+j)
    if(style!==3&&arng()<0.58){
      const solid=arng()<0.36
      const awnPal=pal.awnings[Math.floor(arng()*pal.awnings.length)]
      const single=pal.solids[Math.floor(arng()*pal.solids.length)]
      const cols=solid?[single,single]:awnPal
      const val=0.13+arng()*0.06
      const zF=1.03+arng()*0.13,yF=2.27+arng()*0.10
      const ax0=Math.max(x0+0.10,winX0-0.04)
      const ax1=Math.min(x1-0.10,winX1+(style===1?0.18:0.05))
      awning(acc,cols,ax0,ax1,2.66,0.58,yF,zF,val,0)
    }
  }
}

export function buildV001Architecture({chunk,blocks,useV008=true}){
  const out=[{},{}];let tris0=0,tris1=0
  // One accumulator per lod; F is set per block.
  for(const lod of [0,1]){
    const arch=new Arch(frameFor(blocks[0]||{d0:0,d1:1,side:1,front:9},-0.16),useV008)
    for(const b of blocks){
      if(b.kind!=='terrace')continue
      const F=frameFor(b,-0.16);arch.F=F
      const W=F.W||24.4
      const rng=rngFor((b.side||1)+'|'+Math.round(b.d0*100)+'|'+chunk)
      const seedKey=chunk+'|'+(b.side||1)+'|'+Math.round(b.d0*100)
      // House grid of the v001 terrace GLB: front-left origin, 7 houses.
      let x=-W/2
      const houses=[]
      const styleSet=V1_STYLE_SETS[Math.floor(rngFor(seedKey+'|upper-variant')()*V1_STYLE_SETS.length)%V1_STYLE_SETS.length]
      const styleRot=Math.floor(rngFor(seedKey+'|upper-rot')()*V1_STYLE_SETS[0].length)
      for(let i=0;i<V1_HOUSES.length;i++){
        const [hw,ns]=V1_HOUSES[i]
        const h=3.5+3.0*(ns-1)+0.85
        const hr=rngFor(seedKey+'|house|'+i)
        const trim=V1_STONE_MATS[Math.floor(hr()*V1_STONE_MATS.length)]
        const frameMat=V1_FRAME_MATS[Math.floor(hr()*V1_FRAME_MATS.length)]
        const blindMat=V1_BLIND_MATS[Math.floor(hr()*V1_BLIND_MATS.length)]
        const litRate=0.16+hr()*0.20
        houses.push({i,x0:x,x1:x+hw,w:hw,ns,h,style:styleSet[(i+styleRot)%V1_STYLE_SETS[0].length],trim,frameMat,blindMat,litRate})
        x+=hw
      }
      const matStone=M.trimCream
      // Ground floor: real shopfront row (replaces the old v005 cards).
      v001ShopRow(arch,W,lod,seedKey,matStone,districtArchitectureTone(chunk,b))
      // LOD1 only carries the shopfront row; upper detail is LOD0 only.
      if(lod===1)continue
      // Per-house upper storeys with varied profiles.
      for(const hs of houses){
        const x0=hs.x0,x1=hs.x1,w=hs.w,hstyle=hs.style,matHouse=hs.trim
        if(hs.i<6){
          const xp=x1
          accBox(arch,matStone,xp-0.11,xp+0.11,3.52,hs.h-0.36,0,0.12,lod,{})
          if(lod===0)accBox(arch,matStone,xp-0.15,xp+0.15,hs.h-0.44,hs.h-0.30,0,0.18,lod,{})
        }
        for(let s=1;s<hs.ns;s++){
          const zb=3.5+3.0*(s-1)+0.85
          const ww=w>3.3?1.0:0.92,wh=1.65
          for(const [k,fx] of [[0,0.29],[1,0.71]]){
            const xc=x0+w*fx
            const wx0=xc-ww/2,wx1=xc+ww/2
            const variant=(hstyle+s+k)%4
            windowSurround(arch,matHouse,wx0,wx1,zb,zb+wh,0.03,lod,{margin:0.12,jamb:0.13,head:0.16,sill:0.11,proj:0.22,variant})
            if(lod===0){
              const wr=rngFor(seedKey+'|upwin|'+hs.i+'|'+s+'|'+k)
              const wr1=wr(),wr2=wr()
              const lit=wr1<hs.litRate*(s===1?1.12:0.86)
              const curtain=wr2<0.34?0:wr2<0.62?1:wr2<0.84?2:3
              upperWindowDressing(arch,{x0:wx0,x1:wx1,y0:zb,y1:zb+wh,z:0.062,frame:hs.frameMat,blind:hs.blindMat,lit,data:(hs.i*2+k+s)&7,curtain,r1:wr(),r2:wr(),style:hstyle})
            }
            if(s===1){
              if(lod===0){
                const zOut=0.26,zBack=0
                if(hs.ns>2&&hstyle===0){
                  accBox(arch,matHouse,wx0-0.36,wx1+0.36,zb+wh+0.29,zb+wh+0.37,zBack,zOut+0.07,lod,{})
                  pediment(arch,matHouse,xc,zb+wh+0.36,ww+0.74,0.24,zOut+0.04,zBack-0.02)
                }else if(hs.ns>2&&hstyle===2){
                  accBox(arch,matHouse,wx0-0.32,wx1+0.32,zb+wh+0.28,zb+wh+0.36,zBack,zOut+0.06,lod,{})
                  accBox(arch,matHouse,xc-0.36,xc+0.36,zb+wh+0.35,zb+wh+0.47,zBack,zOut+0.10,lod,{})
                  accBox(arch,matHouse,wx0-0.22,wx0+0.10,zb+wh+0.34,zb+wh+0.42,zBack,zOut+0.08,lod,{})
                  accBox(arch,matHouse,wx1-0.10,wx1+0.22,zb+wh+0.34,zb+wh+0.42,zBack,zOut+0.08,lod,{})
                }else if(hs.ns>2&&hstyle===1){
                  accBox(arch,matHouse,wx0-0.30,wx1+0.30,zb+wh+0.20,zb+wh+0.32,zBack,zOut+0.06,lod,{})
                  accBox(arch,matHouse,wx0-0.27,wx0-0.13,zb+wh+0.04,zb+wh+0.21,zBack,zOut-0.03,lod,{})
                  accBox(arch,matHouse,wx1+0.13,wx1+0.27,zb+wh+0.04,zb+wh+0.21,zBack,zOut-0.03,lod,{})
                }else if(hs.ns>2){
                  accBox(arch,matHouse,wx0-0.32,wx1+0.32,zb+wh+0.21,zb+wh+0.31,zBack,zOut+0.04,lod,{})
                }else{
                  accBox(arch,matHouse,wx0-0.28,wx1+0.28,zb+wh+0.17,zb+wh+0.28,0,zOut+0.06,lod,{})
                  accBox(arch,matHouse,wx0-0.25,wx0-0.13,zb+wh+0.04,zb+wh+0.17,0,zOut-0.04,lod,{})
                  accBox(arch,matHouse,wx1+0.13,wx1+0.25,zb+wh+0.04,zb+wh+0.17,0,zOut-0.04,lod,{})
                }
              }
              const wantBalc=hstyle===1||(hstyle===2&&k===1)||(hstyle===0&&k===0)||(hstyle===3&&k===1&&hs.i%2===0)
              if(wantBalc)balconette(arch,matHouse,M.iron,wx0,wx1,zb-0.12,0.03,lod,hs.i*2+k)
            }
          }
        }
        // Storey band only where the hood style leaves headroom.
        if(hs.ns>2&&(hstyle===1||hstyle===3))accBox(arch,matHouse,x0+0.06,x1-0.06,6.32,6.47,0,0.17,lod,{})
        const cproj=hstyle===1?0.38:hstyle===3?0.30:0.34
        accBox(arch,matStone,x0+0.02,x1-0.02,hs.h-0.42,hs.h-0.18,0,cproj,lod,{})
        if(lod===0){
          if(hstyle===2){
            const nb=Math.max(2,Math.round(w/0.9))
            for(let d=1;d<nb;d++){const xd=x0+(d/nb)*w;accBox(arch,matStone,xd-0.10,xd+0.10,hs.h-0.58,hs.h-0.42,0,cproj-0.05,lod,{})}
          }else{
            const nd=Math.max(4,Math.round(w/(hstyle===1?0.60:0.46)))
            for(let d=1;d<nd;d++){const xd=x0+(d/nd)*w;accBox(arch,matStone,xd-0.07,xd+0.07,hs.h-0.56,hs.h-0.42,0,cproj-0.12,lod,{})}
          }
        }
        // Parapet pier at party lines; outer caps vary by house style.
        for(const s of [-1,1]){
          const xp=s<0?x0+0.16:x1-0.16
          if(hs.i===0&&s<0||hs.i===6&&s>0){
            accBox(arch,matStone,xp-0.21,xp+0.21,hs.h-0.30,hs.h+0.52,0,0.26,lod,{})
            accBox(arch,matStone,xp-0.27,xp+0.27,hs.h+0.52,hs.h+0.64,0,0.32,lod,{})
            if(lod===0){
              if(hstyle===1)arch.pyramid(matStone,xp,0.16,0.14,hs.h+0.64,hs.h+1.12)
              else if(hstyle===2){accBox(arch,matStone,xp-0.15,xp+0.15,hs.h+0.64,hs.h+0.92,0.06,0.28,lod,{});accBox(arch,matStone,xp-0.20,xp+0.20,hs.h+0.92,hs.h+1.02,0.02,0.34,lod,{})}
              else arch.pyramid(matStone,xp,0.16,0.14,hs.h+0.64,hs.h+0.96)
            }
          }
        }
        // Dormers: not every house has one, and side/size/lighting vary.
        if(hs.ns>2&&lod===0){
          const dr=rngFor(seedKey+'|dormer|'+hs.i)
          if(dr()<0.80){
            const fx=[0.30,0.50,0.70][Math.floor(dr()*3)]
            const dx=x0+w*fx,dy=hs.h+0.14+dr()*0.06,dw=0.84+dr()*0.20,dh=0.68+dr()*0.18,dz=-0.72
            const wallM=dr()<0.45?M.slate:matHouse
            accBox(arch,wallM,dx-dw/2,dx+dw/2,dy,dy+dh,dz,dz+0.18,lod,{back:false})
            accBox(arch,M.slate,dx-dw/2-0.08,dx+dw/2+0.08,dy+dh,dy+dh+0.07,dz-0.55,dz+0.28,lod,{})
            if(dr()<0.62)pediment(arch,M.slate,dx,dy+dh+0.07,dw+0.16,0.34,dz+0.25,dz-0.50)
            else accBox(arch,M.slate,dx-dw/2-0.10,dx+dw/2+0.10,dy+dh+0.07,dy+dh+0.17,dz-0.55,dz+0.26,lod,{back:false})
            const fw=0.44,fh=0.52
            accBox(arch,hs.frameMat,dx-fw/2-0.06,dx+fw/2+0.06,dy+0.08,dy+0.08+fh+0.10,dz+0.18,dz+0.26,lod,{back:false})
            const dl=dr()<0.42
            if(dl&&arch.glowPane(dx-fw/2,dx+fw/2,dy+0.15,dy+0.15+fh,dz+0.21,Math.floor(dr()*8))){/* lit */}
            else arch.quad(M.glass,[[dx-fw/2,dy+0.15,dz+0.21],[dx+fw/2,dy+0.15,dz+0.21],[dx+fw/2,dy+0.15+fh,dz+0.21],[dx-fw/2,dy+0.15+fh,dz+0.21]],[0,0,1])
          }
        }
      }
      downpipe(arch,M.iron,-5.2,3.55,9.95,0.04,lod)
      downpipe(arch,M.iron,5.2,3.55,9.95,0.04,lod)
      if(lod===0){
        hangingSign(arch,M.oxblood,M.iron,-W/2+1.1,3.78,1.05,0)
        if(rng()<0.6)hangingSign(arch,M.green,M.iron,2.2,3.78,1.05,0)
      }
    }
    out[lod]=arch.geometryMap()
    if(lod===0)tris0=arch.tris;else tris1=arch.tris
  }
  return {lods:out,tris:{lod0:tris0,lod1:tris1}}
}

// small wrapper for the v001 builder: skips tuned low, override via opts.skip
function accBox(acc,mat,x0,x1,y0,y1,z0,z1,lod,opts){
  if(x1<=x0||y1<=y0||z1<=z0)return
  acc.box(mat,x0,x1,y0,y1,z0,z1,{skip:opts?.skip??(opts?.base?'btd':'b'),back:opts?.back})
}

// ------------------------------------------------------------------ geometry merge
const ATTRS=['position','normal','uv','tone','atlasCell','dataCell','facadeUV','tileCell']
function encodeInto(kind,normalized,v){
  if(kind===Float32Array||!kind)return v
  if(kind===Int8Array)return Math.round(clamp(v,-1,1)*(normalized?127:127))
  if(kind===Uint8Array)return Math.round(clamp(v,0,1)*255)
  if(kind===Int16Array)return Math.round(clamp(v,-1,1)*32767)
  if(kind===Uint16Array)return Math.round(clamp(v,0,1)*65535)
  return v
}
// Merge extra arch geometry into an existing geometry, preserving the existing
// attribute storage (packed v001 arrays or float v007 arrays) and adding
// tileCell=-1 on legacy vertices when the extra carries tileCell.
export function mergeArchGeometry(existing,extra){
  if(!extra)return existing
  if(!existing)return extra
  const names=new Set([...Object.keys(existing.attributes),...Object.keys(extra.attributes)])
  const ge=new T.BufferGeometry()
  let totalV=0
  for(const name of names){
    const ea=existing.getAttribute(name),xa=extra.getAttribute(name)
    const size=ea?ea.itemSize:xa.itemSize
    const kind=ea?ea.array.constructor:Float32Array
    const normalized=ea?!!ea.normalized:false
    const nE=existing.getAttribute('position').count,nX=extra.getAttribute('position').count
    const out=kind===Float32Array?new Float32Array((nE+nX)*size):new kind((nE+nX)*size)
    if(ea)out.set(ea.array,0)
    if(!ea){
      const fill=name==='tileCell'?-1:0
      for(let i=0;i<nE*size;i++)out[i]=kind===Float32Array?fill:encodeInto(kind,normalized,fill)
    }
    if(xa){
      let off=0
      if(ea)off=ea.array.length
      else off=nE*size
      for(let i=0;i<xa.array.length;i++)out[off+i]=kind===Float32Array?xa.array[i]:encodeInto(kind,normalized,xa.array[i])
    }else if(ea){
      // keep existing only (pad extra with default)
      const fill=name==='tileCell'?-1:0
      for(let i=0;i<nX*size;i++)out[nE*size+i]=kind===Float32Array?fill:encodeInto(kind,normalized,fill)
    }
    ge.setAttribute(name,new T.BufferAttribute(out,size,normalized))
    totalV=nE+nX
  }
  const ie=existing.index?.array||new Uint32Array(0),ix=extra.index?.array||new Uint32Array(0)
  const nE=existing.getAttribute('position').count
  const idx=totalV>65535?new Uint32Array(ie.length+ix.length):new Uint16Array(ie.length+ix.length)
  idx.set(ie,0)
  for(let i=0;i<ix.length;i++)idx[i+ie.length]=ix[i]+nE
  ge.setIndex(new T.BufferAttribute(idx,1))
  ge.computeBoundingBox();ge.computeBoundingSphere()
  return ge
}

export function archTriangles(geo){
  if(!geo)return 0
  return geo.index?geo.index.count/3:0
}
