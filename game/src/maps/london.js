// London map pack (grey-box). Self-contained route survey + city ground
// profile. Read by the active-map switch in src/maps/index.js and delegated
// through src/route.js when ?map=london is set. Design data comes from
// docs/pipeline/OVERDRIVE_LONDON_TRACK.md (closed loop, 3,300 m, 6 sectors of
// 550 m, 42 chunks of 80 m) and docs/pipeline/OVERDRIVE_LONDON_RENDERING.md
// (city ground, 10 cuts, building districts).
import {Vector3, MathUtils} from 'three'
export const {clamp,lerp}=MathUtils
export const mix=lerp
export const TAU=Math.PI*2
export const name='London'
export const city=true
export const LENGTH=3300, STAGE=550, CHUNK=80, PAVE=4.25, RAIL=4.68
export const finishName='The Half Light'
export const chunks=Math.ceil(LENGTH/CHUNK) // 42 (chunk 41 is 20 m)

// Six sectors of 550 m from the track design (section 2.2).
export const sections=[
  {name:'Half Light',label:'Old north street',start:0},
  {name:'Westminster',label:'Westminster',start:550},
  {name:'South Bank',label:'Riverside',start:1100},
  {name:'Tower Bridge and the City',label:'Bridge and City',start:1650},
  {name:'Docklands',label:'Docklands',start:2200},
  {name:'Camden return',label:'Return',start:2750},
]
// Valley systems off: no tunnels, bridges, towns, creeks or forests.
export const tunnels=[], bridges=[], towns=[], creeks=[], forests=[]

export const wrap=d=>((d%LENGTH)+LENGTH)%LENGTH
export const chunkIndex=d=>Math.floor(wrap(d)/CHUNK)
export const chunkStart=i=>wrap(i*CHUNK)
export const chunkEnd=i=>i===chunks-1?LENGTH:(i+1)*CHUNK
export const chunkLength=i=>chunkEnd(i)-chunkStart(i)
export const chunkDelta=(from,to)=>{
  let d=wrap(to)-wrap(from)
  if(d>LENGTH/2)d-=LENGTH
  if(d< -LENGTH/2)d+=LENGTH
  return d
}

// Closed loop survey. Waypoints are a clockwise condensed London loop:
// start at The Half Light (d = 0) heading south, Westminster and the river
// south (d 550-1100), South Bank east and Tower Bridge / City north-east
// (1100-2200), Docklands north (2200-2750), then back along the north edge
// to the start (2750-3300). Centripetal Catmull-Rom, resampled at 1 m and
// scaled to exactly 3,300 m.
const WAYPOINTS=[
  [0,0],[5,55],[14,140],[35,300],[70,470],[105,620],[130,790],[190,930],
  [330,1000],[520,1020],[700,995],[840,930],[920,820],[960,680],
  [1010,540],[1110,440],[1220,350],[1280,240],[1250,120],[1150,35],
  [1000,-35],[840,-75],[640,-95],[470,-100],[330,-100],[220,-100],
  [150,-98],[95,-90],[52,-74],[22,-52],[8,-30],[1,-12],
]
function catmull(p0,p1,p2,p3,t){
  const d01=Math.sqrt(Math.hypot(p1[0]-p0[0],p1[1]-p0[1]))||1e-4
  const d12=Math.sqrt(Math.hypot(p2[0]-p1[0],p2[1]-p1[1]))||1e-4
  const d23=Math.sqrt(Math.hypot(p3[0]-p2[0],p3[1]-p2[1]))||1e-4
  const t0=0,t1=d01,t2=t1+d12,t3=t2+d23,u=t1+(t2-t1)*t
  const mix2=(a,b,ta,tb)=>[((tb-u)*a[0]+(u-ta)*b[0])/(tb-ta),((tb-u)*a[1]+(u-ta)*b[1])/(tb-ta)]
  const A1=mix2(p0,p1,t0,t1),A2=mix2(p1,p2,t1,t2),A3=mix2(p2,p3,t2,t3)
  const B1=mix2(A1,A2,t0,t2),B2=mix2(A2,A3,t1,t3)
  return mix2(B1,B2,t1,t2)
}
function buildLoop(){
  const n=WAYPOINTS.length,pts=[]
  for(let i=0;i<n;i++){
    const p0=WAYPOINTS[(i-1+n)%n],p1=WAYPOINTS[i],p2=WAYPOINTS[(i+1)%n],p3=WAYPOINTS[(i+2)%n]
    for(let k=0;k<240;k++)pts.push(catmull(p0,p1,p2,p3,k/240))
  }
  const m=pts.length,cum=[0]
  for(let i=0;i<m;i++){
    const a=pts[i],b=pts[(i+1)%m]
    cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))
  }
  const total=cum[m],f=LENGTH/total
  const X=new Float64Array(LENGTH),Z=new Float64Array(LENGTH)
  let seg=0
  for(let i=0;i<LENGTH;i++){
    const target=i*total/LENGTH
    while(cum[seg+1]<target)seg++
    const t=(target-cum[seg])/((cum[seg+1]-cum[seg])||1)
    const a=pts[seg],b=pts[(seg+1)%m]
    X[i]=(a[0]+(b[0]-a[0])*t)*f
    Z[i]=(a[1]+(b[1]-a[1])*t)*f
  }
  return {X,Z,total:LENGTH,raw:total}
}
const loop=buildLoop()
const X=loop.X,Z=loop.Z
const Y=new Float64Array(LENGTH),A=new Float64Array(LENGTH),K=new Float64Array(LENGTH),S=new Float64Array(LENGTH),B=new Float64Array(LENGTH)
// Gentle periodic elevation: max grade 2.04 %, start height 20 m.
for(let i=0;i<LENGTH;i++){
  const d=i*TAU/LENGTH
  Y[i]=20+6*Math.sin(d)+2.5*Math.sin(2*d+.7)
}
const wrapIndex=i=>((i%LENGTH)+LENGTH)%LENGTH
for(let i=0;i<LENGTH;i++){
  const a=X[wrapIndex(i-1)],b=X[wrapIndex(i+1)],c=Z[wrapIndex(i-1)],e=Z[wrapIndex(i+1)]
  A[i]=Math.atan2(b-a,-(e-c))
  S[i]=(Y[wrapIndex(i+1)]-Y[wrapIndex(i-1)])*.5
}
const angleDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=TAU;while(d< -Math.PI)d+=TAU;return d}
for(let i=0;i<LENGTH;i++){
  K[i]=angleDiff(A[wrapIndex(i+2)],A[wrapIndex(i-2)])/4
  B[i]=clamp(angleDiff(A[wrapIndex(i+15)],A[wrapIndex(i-15)])*-.114,-.055,.055)
}
const get=(data,d)=>{
  const x=wrap(d),i=Math.floor(x),f=x-i,j=(i+1)%LENGTH
  return data[i]+(data[j]-data[i])*f
}
export const heading=d=>get(A,d)
export const grade=d=>get(S,d)
export const altitude=d=>get(Y,d)
export const curve=d=>get(K,d)
export const bank=d=>get(B,d)
export function roadPoint(d,l=0,h=0,target=new Vector3()){
  const a=heading(d),x=wrap(d),i=Math.floor(x),f=x-i,j=(i+1)%LENGTH
  const px=X[i]+(X[j]-X[i])*f,pz=Z[i]+(Z[j]-Z[i])*f,py=get(Y,d)
  return target.set(px+l*Math.cos(a),py+h+l*bank(d),pz+l*Math.sin(a))
}
export function direction(d,target=new Vector3()){
  const a=heading(d)
  return target.set(Math.sin(a),grade(d),-Math.cos(a)).normalize()
}
export function sidePoint(d,l,h=0,target=new Vector3()){
  // The city ground is flat and wide; there is no 32 m valley bend limit.
  return roadPoint(d,l,h,target)
}

// ---- City ground profile (rendering design section 2) ----
// Road camber, 0.2 m kerb stone, 4.2 m pavement at +0.12 m, flat yard to 60 m.
// Ten lateral survey offsets replace the 33 valley cuts.
export const PAVE_EDGE=4.585, KERB_TOP=4.785, PAVEMENT_EDGE=9.0, KERB_RISE=.12, KERB_DROP=.09
export const cuts=[4.585,4.605,4.785,6.0,7.5,9.0,12,20,40,60]
// Kerb drops: garage mews, impound gate, side-street mouth (side: -1 left, +1 right).
export const kerbDrops=[[246,254,-1],[474,482,1],[404,416,1]]
function dropAmount(d,l){
  let m=0
  for(const [a,b,side] of kerbDrops){
    if(side&&Math.sign(l)!==side)continue
    const t=Math.max(0,Math.min(Math.min(d-a,b-d)/3,1))
    if(t>m)m=t
  }
  return m
}
export function terrainHeight(d,l){
  const al=altitude(d),bk=bank(d),a=Math.abs(l)
  if(a<=PAVE_EDGE)return al+bk*l-.00117*l*l
  const edge=al+bk*Math.sign(l)*PAVE_EDGE-.00117*PAVE_EDGE*PAVE_EDGE
  const rise=KERB_RISE-KERB_DROP*dropAmount(d,l)
  if(a<=4.605)return edge+rise*((a-PAVE_EDGE)/.02)
  return edge+rise
}
export function groundPoint(d,l,h=0){
  const v=sidePoint(d,l);v.y=terrainHeight(d,l)+h
  return v
}
export const tunnelShade=()=>0
export const creekExtent=()=>0
export const creekWidth=()=>0
export const creekHead=()=>0
export const drift=()=>0

// ---- Placeholder block data (rendering design sections 1 and 6) ----
// Each district gives storey range, house width range, depth, allowed facade
// tones (0-6) and the chance of a shopfront / tall block. The grey-box
// generator in src/city.js reads these; the real pack replaces the generator.
// Tones: v001 slice seven facade tones (dark brick, stock brick, render,
// stone, portland, concrete, slate).
export const TONES=[
  [88,62,54],[132,102,76],[204,196,180],[118,114,106],
  [198,190,170],[148,148,146],[80,78,76],
]
export const TRIM_TONES={
  roof:[62,62,64], parapet:[150,144,132], shop:[64,44,38], cream:[214,204,176],
  door:[94,26,32], glassDark:[24,32,40], glassLit:[255,214,170],
}
export const districts=[
  {from:0,to:550,minStoreys:2,maxStoreys:3,minWidth:7,maxWidth:10,depth:7.2,tones:[0,1,2,3,4,6],shop:.5},
  {from:550,to:980,minStoreys:3,maxStoreys:4,minWidth:8,maxWidth:12,depth:8.0,tones:[2,3,4,6],shop:.25},
  {from:980,to:1100,minStoreys:4,maxStoreys:5,minWidth:10,maxWidth:14,depth:9.0,tones:[3,4,5,6],shop:.2},
  {from:1100,to:1650,minStoreys:3,maxStoreys:5,minWidth:8,maxWidth:12,depth:8.0,tones:[1,2,3,4,6],shop:.35},
  {from:1650,to:2040,minStoreys:5,maxStoreys:6,minWidth:10,maxWidth:14,depth:9.0,tones:[3,4,5,6,1],shop:.4},
  {from:2150,to:2380,minStoreys:2,maxStoreys:3,minWidth:14,maxWidth:20,depth:10.0,tones:[0,1,3,6],shop:.15},
  {from:2380,to:2750,minStoreys:5,maxStoreys:6,minWidth:12,maxWidth:18,depth:10.0,tones:[4,5,6,3],shop:.25,tall:.35},
  {from:2750,to:2900,minStoreys:2,maxStoreys:3,minWidth:10,maxWidth:16,depth:9.0,tones:[0,1,5,6],shop:.1},
  {from:2900,to:3300,minStoreys:2,maxStoreys:3,minWidth:7,maxWidth:10,depth:7.2,tones:[0,1,2,3,4,6],shop:.45},
]
// Gaps where the placeholder generator places no street block (side 0 = both).
export const gaps=[
  [244,262,-1],   // Daniel's garage mews
  [404,416,1],    // side-street mouth
  [470,492,1],    // police impound gate
  [640,770,-1],   // park strip
  [985,1100,-1],  // Parliament Square
  [1115,1170,1],  // Elizabeth Tower forecourt (right side)
  [1120,1480,-1], // South Bank riverside (river on the left)
  [2040,2150,0],  // City tunnel
  [2520,2610,-1], // dock basin
  [2750,2820,-1], // yards on the return
  [2780,2860,1],
]
// River patches (v015 Tower Bridge fit). Data drives the v007 gap and the
// water/quay meshes built in src/london-river.js; no map rebuild.
// gap: v007 blocks whose centre lies inside are dropped at load (both sides),
//   so the terrace rows stop where the 244 m bridge abutments run into them.
//   The effective cleared span is 1556.652-1636.902 (the two blocks living at
//   the gap edges). Districts and landmark distances are unchanged.
// water: flat river plane at world y = level between d0..d1, |l| <= lateral,
//   following the road bend in road-frame strips. level 18.8 is about 3.0 m
//   below the road at d 1594 and 1.0 m below the bridge deck underside.
// quay: stone wall ring: causeway wall at |l| edge..edge+width across the
//   river with a low parapet (parapet above the pavement), bank walls at d0
//   and d1 with a low quay top (bank above ground), lateral walls at |l| = lateral.
//   bed is the wall footing below the water plane.
export const riverPatches=[{
  id:'tower-bridge',
  gap:{d0:1552,d1:1635},
  water:{d0:1558,d1:1636,level:18.8,bed:16.4,lateral:60},
  quay:{edge:9.0,width:0.5,parapet:0.35,bank:0.3},
}]
// Slice landmark (placeholder) and skyline cluster positions (d, l, w, depth, h).
export const landmarks=[
  // Placeholder Elizabeth Tower on the right at the Westminster / South Bank
  // join: about 440 m from the S5a camera (d 700) and 140 m from S5b (d 1000).
  {id:'elizabeth-tower',d:1140,l:16,w:9,depth:9,h:46,spire:15},
]
export const skyline=[
  // City cluster
  {d:1720,l:70,w:22,depth:22,h:42},{d:1790,l:96,w:24,depth:24,h:56},{d:1870,l:64,w:20,depth:20,h:38},
  {d:1930,l:118,w:26,depth:26,h:64},{d:2000,l:76,w:22,depth:22,h:50},{d:1900,l:-78,w:24,depth:24,h:46},
  {d:1750,l:-96,w:22,depth:22,h:34},
  // Docklands cluster (Canary Wharf)
  {d:2440,l:74,w:26,depth:26,h:68},{d:2500,l:108,w:28,depth:28,h:80},{d:2570,l:66,w:24,depth:24,h:58},
  {d:2640,l:112,w:26,depth:26,h:72},{d:2700,l:78,w:24,depth:24,h:60},{d:2520,l:-84,w:26,depth:26,h:62},
  {d:2650,l:-92,w:24,depth:24,h:54},
  // Distant skyline ring
  {d:320,l:96,w:26,depth:24,h:34},{d:1280,l:104,w:28,depth:28,h:48},
  {d:1600,l:-92,w:26,depth:26,h:44},{d:3040,l:92,w:28,depth:28,h:40},{d:2260,l:-110,w:28,depth:28,h:36},
]
// Lamp fixtures (placeholder list from the v002 street lamp spacing rules).
export const lamps=[
  // d, side, kind: 'victorian' outside The Half Light, 'modern' along the streets
  {d:18,l:5.3,side:1,kind:'victorian',colour:[255,196,120]},
  {d:40,l:-5.3,side:-1,kind:'victorian',colour:[255,196,120]},
  {d:62,l:5.3,side:1,kind:'victorian',colour:[255,196,120]},
  {d:456,l:5.3,side:1,kind:'modern',colour:[235,240,255]},
  {d:540,l:-5.3,side:-1,kind:'modern',colour:[235,240,255]},
]

// Raised-surface material code and the real Mayfair edge row intervals
// (mansion/stucco rows inside the City district, same rule as
// london-streetlife.js streetlifeRowDistrict). Ground codes: 0 default,
// 1 Mayfair stone flags, 2 City granite, 3 Canary plaza; +10 for the kerb.
export const MAYFAIR_EDGE_ROWS=[
  [1649.2,1673.6,-1],[1680.0,1704.4,-1],[1798.8,1823.2,-1],
  [1937.7,1962.1,-1],[1777.7,1802.1,1],[1920.0,1944.4,1],
]
export function groundSurfaceCode(d,l){
  const ad=((d%3300)+3300)%3300, a=Math.abs(l), side=l<0?-1:1
  if(a>9.0)return 0
  for(const [a0,a1,s] of MAYFAIR_EDGE_ROWS){
    if(s===side&&ad>=a0&&ad<=a1)return a>=4.585?11:1
  }
  if(ad>=1650&&ad<2150)return a>=4.585?12:2
  if((ad>=2630&&ad<2830)||(side===-1&&ad>=2820&&ad<=2841))return a>=4.585?13:3
  return 0
}

// Survey report used by tests and tools: closure, length, radius, grade.
export function survey(){
  const at=d=>{const a=roadPoint(d),b=roadPoint(d+1);return [a,b]}
  let minRadius=Infinity,minAt=0
  for(let d=0;d<LENGTH;d++){
    const k=Math.abs(curve(d))
    if(k>1e-6){const r=1/k;if(r<minRadius){minRadius=r;minAt=d}}
  }
  const a=roadPoint(0),b=roadPoint(LENGTH)
  const ha=heading(0),hb=heading(LENGTH)
  let maxGrade=0
  for(let d=0;d<LENGTH;d+=2)maxGrade=Math.max(maxGrade,Math.abs(grade(d)))
  return {
    length:LENGTH, raw:loop.total, chunks,
    closureMeters:Math.hypot(a.x-b.x,a.z-b.z),
    closureHeading:Math.abs(angleDiff(ha,hb)),
    minRadius, minRadiusAt:minAt, maxGrade,
    sectors:sections.length, stage:STAGE,
  }
}
